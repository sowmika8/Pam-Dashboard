# Send Report – Setup Guide

To get **📧 Send Report** working from the Manager Reports page:

---

## 1. Run the backend locally (for testing)

The Send Report endpoint lives in this FastAPI app. You need it running so the frontend can call it.

**Prerequisites:** Python 3, MongoDB running (the app connects to it on startup).

```bash
cd backend
pip install -r requirements.txt
```

Ensure `backend/.env` has at least:

```env
MONGO_URL=mongodb://localhost:27017
DB_NAME=test_database
CORS_ORIGINS=*
```

Then start the server:

```bash
uvicorn server:app --reload --port 8000
```

You should see something like: `Uvicorn running on http://127.0.0.1:8000`.

---

## 2. Point the frontend at this backend

In **frontend/.env** set the URL of the backend that has the send-report API:

```env
REACT_APP_SEND_REPORT_API_URL=http://localhost:8000
```

If the backend runs on another host/port, use that (e.g. `http://192.168.1.10:8000` or your deployed API URL).

Restart the React dev server after changing `.env`:

```bash
cd frontend
npm start
```

Then open the Manager **Reports** page and click **📧 Send Report**. The 404 should be gone.

---

## 3. Configure AWS SES (so email actually sends)

The backend sends email via **AWS SES**. Without valid AWS config, the request may return 200 but the email will not be delivered (or you’ll get a 500).

**In `backend/.env` (optional overrides):**

```env
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
SES_SENDER_EMAIL=nitesh.thota@resolvetech.com
SES_RECIPIENT_EMAIL=nagasowmika.kurra@resolvetech.com
```

- If not set, the code uses the sender/recipient above and the default AWS credential chain (env vars or IAM role).
- **SES:** Sender and recipient must be **verified** in the SES console (or the account must be out of sandbox).

---

## 4. Deploying the backend (production)

Deploy `backend/` (this FastAPI app) to any host that can run Python (e.g. AWS ECS, Lambda + Mangum, Railway, Render). Ensure:

- The app is reachable at a URL (e.g. `https://api.yourcompany.com`).
- That server has **MongoDB** (or set `MONGO_URL` to your cloud DB).
- That server has **AWS credentials** (env vars or IAM role) and **SES** sender/recipient verified.

Then in the **frontend** (or in the build env of your frontend host), set:

```env
REACT_APP_SEND_REPORT_API_URL=https://api.yourcompany.com
```

(No `/api/send-daily-report` in the URL – the frontend adds that path.)

---

## Quick checklist

| Step | Action |
|------|--------|
| 1 | MongoDB running, `cd backend && uvicorn server:app --reload --port 8000` |
| 2 | In **frontend/.env**: `REACT_APP_SEND_REPORT_API_URL=http://localhost:8000` |
| 3 | Restart frontend (`npm start`) |
| 4 | (For real email) Set AWS credentials + SES sender/recipient in **backend/.env** and verify in SES |

After this, **Send Report** should stop returning 404 and, once SES is configured, send the email.
