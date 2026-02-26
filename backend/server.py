from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import base64
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.image import MIMEImage
from datetime import datetime, timezone
import boto3


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")  # Ignore MongoDB's _id field
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str

# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "Hello World"}

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)
    
    # Convert to dict and serialize datetime to ISO string for MongoDB
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    
    _ = await db.status_checks.insert_one(doc)
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    # Exclude MongoDB's _id field from the query results
    status_checks = await db.status_checks.find({}, {"_id": 0}).to_list(1000)
    
    # Convert ISO string timestamps back to datetime objects
    for check in status_checks:
        if isinstance(check['timestamp'], str):
            check['timestamp'] = datetime.fromisoformat(check['timestamp'])
    
    return status_checks


# --- PAM Daily Report Email (AWS SES) ---
class ReportSummary(BaseModel):
    rts_calls_received: int = 0
    rts_calls_handled: int = 0
    abandoned_calls: int = 0
    abandonment_rate: str = "0%"
    avg_handle_time: str = "00:00:00"
    avg_answer_time: str = "00:00:00"


class SendDailyReportRequest(BaseModel):
    summary: ReportSummary
    chart1_base64: Optional[str] = None
    chart2_base64: Optional[str] = None
    chart3_base64: Optional[str] = None
    chart4_base64: Optional[str] = None
    generated_at: Optional[str] = None
    report_type: Optional[str] = None


def _build_report_html(summary: ReportSummary, generated_at: str, *, footer: Optional[str] = None, header_title: str = "PAM Dashboard") -> str:
    footer_text = footer or "This is an automated daily report from PAM Dashboard."
    return f"""
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>PAM Dashboard Daily Report</title>
</head>
<body style="margin:0; padding:0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
  <div style="max-width: 700px; margin: 0 auto; background: #fff; padding: 0;">
    <!-- Header -->
    <div style="background-color: #1E3A5F; color: #fff; padding: 20px 24px; text-align: center;">
      <h1 style="margin: 0; font-size: 22px;">{header_title}</h1>
      <p style="margin: 8px 0 0 0; font-size: 14px; opacity: 0.95;">Report</p>
    </div>
    <div style="padding: 24px;">
      <!-- Summary Table -->
      <h2 style="margin: 0 0 16px 0; font-size: 18px; color: #1E3A5F;">Summary</h2>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 28px;">
        <thead>
          <tr style="background-color: #1E3A5F; color: #fff;">
            <th style="text-align: left; padding: 12px 14px; font-size: 13px;">Metric</th>
            <th style="text-align: right; padding: 12px 14px; font-size: 13px;">Value</th>
          </tr>
        </thead>
        <tbody>
          <tr style="background-color: #f9fafb;"><td style="padding: 10px 14px; border-bottom: 1px solid #e5e7eb;">RTS Calls Received</td><td style="text-align: right; padding: 10px 14px; border-bottom: 1px solid #e5e7eb;">{summary.rts_calls_received}</td></tr>
          <tr style="background-color: #fff;"><td style="padding: 10px 14px; border-bottom: 1px solid #e5e7eb;">RTS Calls Handled</td><td style="text-align: right; padding: 10px 14px; border-bottom: 1px solid #e5e7eb;">{summary.rts_calls_handled}</td></tr>
          <tr style="background-color: #f9fafb;"><td style="padding: 10px 14px; border-bottom: 1px solid #e5e7eb;">Abandoned Calls</td><td style="text-align: right; padding: 10px 14px; border-bottom: 1px solid #e5e7eb;">{summary.abandoned_calls}</td></tr>
          <tr style="background-color: #fff;"><td style="padding: 10px 14px; border-bottom: 1px solid #e5e7eb;">Abandonment Rate</td><td style="text-align: right; padding: 10px 14px; border-bottom: 1px solid #e5e7eb;">{summary.abandonment_rate}</td></tr>
          <tr style="background-color: #f9fafb;"><td style="padding: 10px 14px; border-bottom: 1px solid #e5e7eb;">Avg Handle Time</td><td style="text-align: right; padding: 10px 14px; border-bottom: 1px solid #e5e7eb;">{summary.avg_handle_time}</td></tr>
          <tr style="background-color: #fff;"><td style="padding: 10px 14px; border-bottom: 1px solid #e5e7eb;">Avg Answer Time</td><td style="text-align: right; padding: 10px 14px; border-bottom: 1px solid #e5e7eb;">{summary.avg_answer_time}</td></tr>
        </tbody>
      </table>
      <!-- Graph 1 -->
      <h3 style="margin: 24px 0 12px 0; font-size: 16px; color: #374151;">Daily Calls Received and Handled</h3>
      <p style="margin: 0 0 8px 0;"><img src="cid:chart1" alt="Daily Calls Received and Handled" style="width: 100%; height: auto; display: block;" /></p>
      <!-- Graph 2 -->
      <h3 style="margin: 24px 0 12px 0; font-size: 16px; color: #374151;">Daily Handle Time and Call Answer Time</h3>
      <p style="margin: 0 0 8px 0;"><img src="cid:chart2" alt="Daily Handle Time and Call Answer Time" style="width: 100%; height: auto; display: block;" /></p>
      <!-- Graph 3 -->
      <h3 style="margin: 24px 0 12px 0; font-size: 16px; color: #374151;">Daily Abandoned Rates</h3>
      <p style="margin: 0 0 8px 0;"><img src="cid:chart3" alt="Daily Abandoned Rates" style="width: 100%; height: auto; display: block;" /></p>
      <!-- Graph 4 -->
      <h3 style="margin: 24px 0 12px 0; font-size: 16px; color: #374151;">Daily Call Volume by Queue</h3>
      <p style="margin: 0 0 8px 0;"><img src="cid:chart4" alt="Daily Call Volume by Queue" style="width: 100%; height: auto; display: block;" /></p>
      <!-- Timestamp -->
      <p style="margin: 28px 0 12px 0; font-size: 12px; color: #6b7280;">Report generated: {generated_at}</p>
      <!-- Footer -->
      <p style="margin: 0; font-size: 12px; color: #9ca3af;">{footer_text}</p>
    </div>
  </div>
</body>
</html>
"""


@api_router.post("/send-daily-report")
async def send_daily_report(body: SendDailyReportRequest):
    """Send PAM Dashboard daily report email via AWS SES with summary table and 4 chart images."""
    sender = os.environ.get("SES_SENDER_EMAIL", "nitesh.thota@resolvetech.com")
    recipient = os.environ.get("SES_RECIPIENT_EMAIL", "nagasowmika.kurra@resolvetech.com")
    region = os.environ.get("AWS_REGION", "us-east-1")
    generated_at = body.generated_at or datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    today_str = datetime.now(timezone.utc).strftime("%B %d, %Y")
    is_admin = (body.report_type or "").strip().lower() == "admin"
    subject = f"PAM Admin Dashboard Report - {today_str}" if is_admin else f"PAM Dashboard Daily Report - {today_str}"
    footer_text = "This is an automated report from PAM Admin Dashboard." if is_admin else None
    header_title = "PAM Dashboard Report" if is_admin else "PAM Dashboard"

    msg = MIMEMultipart("related")
    msg["Subject"] = subject
    msg["From"] = sender
    msg["To"] = recipient

    html = _build_report_html(body.summary, generated_at, footer=footer_text, header_title=header_title)
    msg.attach(MIMEText(html, "html"))

    for cid, b64 in [
        ("chart1", body.chart1_base64),
        ("chart2", body.chart2_base64),
        ("chart3", body.chart3_base64),
        ("chart4", body.chart4_base64),
    ]:
        if b64:
            raw = base64.b64decode(b64.split(",")[-1] if "," in b64 else b64)
            img = MIMEImage(raw, _subtype="png")
            img.add_header("Content-ID", f"<{cid}>")
            img.add_header("Content-Disposition", "inline", filename=f"{cid}.png")
            msg.attach(img)

    try:
        ses = boto3.client("ses", region_name=region)
        ses.send_raw_email(
            Source=sender,
            Destinations=[recipient],
            RawMessage={"Data": msg.as_string()},
        )
        return {"success": True, "message": "Report sent successfully."}
    except Exception as e:
        logger.exception("SES send_daily_report failed")
        raise HTTPException(status_code=500, detail=f"Failed to send email: {str(e)}")


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()