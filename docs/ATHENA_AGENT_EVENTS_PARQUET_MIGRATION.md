# Fix Athena HIVE_CANNOT_OPEN_SPLIT and Switch to Parquet

## If your stream is already in Parquet

Your Firehose is already configured to output **Apache Parquet** to:

- **S3 prefix:** `agent-events-parquet/`
- **Glue database:** `pam_analytics_db`
- **Glue table:** `pam_agent_events` (or the table name you use in Firehose)

The error still happens because the **analytics API** (the Lambda or service that runs Athena) is querying the **old** table/location that points at `agent-events/` and `.json.gz` files. You need to **point the API at the Parquet table** instead.

### What to do

1. **Confirm the Glue table** `pam_analytics_db.pam_agent_events` exists and its **location** is  
   `s3://rtssupportcenter-dev-connect-analytics/agent-events-parquet/`  
   (Glue Console → Databases → pam_analytics_db → Tables → pam_agent_events → Edit table → check Location and that format is Parquet.)

2. **Update the analytics backend** (the Lambda or app that runs Athena for the dashboard API):
   - Find where the Athena query is built (e.g. the table name or S3 path used in the SQL).
   - Change it from the old agent-events table/path to:
     - **Database:** `pam_analytics_db`
     - **Table:** `pam_agent_events` (or whatever the Parquet table is named in Glue)
   - So the query uses `pam_analytics_db.pam_agent_events` (or `"pam_analytics_db"."pam_agent_events"`) and no longer references `agent-events/` or any `.json.gz` path.

3. **Redeploy** the Lambda/backend and test the dashboard again. Athena will then read from Parquet and the "Not in GZIP format" error will stop.

No Firehose or frontend changes are needed; only the backend that runs the Athena query must use the Parquet table (`pam_analytics_db.pam_agent_events` or your actual table name).

---

## Current error (when API still points at old JSON/GZIP path)

```
Athena query FAILED: HIVE_CANNOT_OPEN_SPLIT: Error opening Hive split 
s3://rtssupportcenter-dev-connect-analytics/agent-events/year=2026/month=02/day=27/
  rtssupportcenter-dev-agent-events-firehosestream-2-2026-02-27-16-02-02-....json.gz 
  (offset=0, length=24735): Not in GZIP format
```

**Cause:** Athena is reading files with extension `.json.gz` and decompressing them as GZIP. The actual content is **not valid GZIP** (e.g. Firehose wrote plain JSON or a different compression). Hence "Not in GZIP format".

---

## Option A: Quick fix (keep JSON) – only if you must stay on JSON

- **Firehose:** Enable **GZIP compression** in the delivery stream so that `.json.gz` files are actually gzipped, **or**
- **Firehose:** Disable compression and use **no extension** or `.json` only, then update the **Glue table** to use `org.apache.hadoop.hive.serde2.lazy.LazySimpleSerDe` with no compression (no `.gz` in the path pattern).

This only fixes the format mismatch; it does not change format to Parquet.

---

## Option B: Switch to Parquet (recommended)

Parquet avoids GZIP/JSON issues, is native in Athena, and is better for analytics.

### 1. Kinesis Firehose – enable Parquet conversion

1. Open **Amazon Kinesis Data Firehose** in the AWS console.
2. Open the delivery stream that writes to `s3://rtssupportcenter-dev-connect-analytics/agent-events/` (likely named like `rtssupportcenter-dev-agent-events-firehosestream`).
3. **Edit** the stream.
4. In **Record transformation** or **Data transformation**:
   - Enable **Transform source records with AWS Lambda** if you need to reshape the payload; otherwise you can skip.
5. In **Destination settings**:
   - **Format:** change from **JSON** to **Parquet**.
   - **Schema / table:** point to the **Glue database** and **table** that will hold the Parquet data (create the table in step 2 if needed).
   - Firehose will use this schema to write Parquet files.
6. **Buffer / prefix:**
   - Use a **prefix** such as `agent-events-parquet/` or keep `agent-events/` and overwrite (if you’re replacing the old stream output). Using a new prefix (e.g. `agent-events-parquet/year=.../month=.../day=...`) avoids mixing old JSON and new Parquet in the same partition.
7. Save. New records will be written as **Parquet** under the chosen prefix.

**Important:** Existing `.json.gz` files in S3 are unchanged. For a clean cutover you can either:
- Point Athena only at the new Parquet location (new table or new partition layout), or
- Backfill/copy old data to Parquet and then query only Parquet.

### 2. Glue table for Parquet (agent-events)

Create (or update) a Glue table that points at the **Parquet** path.

- **Database:** same as today (e.g. `pam_analytics_db`).
- **Table name:** e.g. `agent_events_parquet` (or replace existing `agent_events` if you fully migrate).

**Table properties (Parquet):**

| Property        | Value |
|----------------|--------|
| **Classification** | parquet |
| **Location**   | `s3://rtssupportcenter-dev-connect-analytics/agent-events-parquet/` (or the prefix you set in Firehose) |
| **Table type** | EXTERNAL_TABLE |

**SerDe:**

- **SerDe library:** `org.apache.hadoop.hive.ql.io.parquet.serde.ParquetHiveSerDe`
- **Input format:** `org.apache.hadoop.hive.ql.io.parquet.MapredParquetInputFormat`
- **Output format:** `org.apache.hadoop.hive.ql.io.parquet.MapredParquetOutputFormat`

**Partition keys** (match Firehose prefix):

- `year` (string)
- `month` (string)
- `day` (string)

**Columns:** Define columns to match your Connect agent-events schema (e.g. `agent_id`, `event_timestamp`, `event_type`, etc.). Match the schema you configured in Firehose for Parquet.

If the table already existed for JSON, create a **new** table for Parquet and point your Athena queries to it (see step 3).

### 3. Athena / analytics backend

- **If you use a new table name** (e.g. `agent_events_parquet`): update the **analytics API** (Lambda or app that runs Athena) so that all queries that today use the old `agent_events` table now use `agent_events_parquet` (same query logic, only table name change).
- **If you replaced the table in place:** ensure the table’s **location** and **SerDe/format** point at the Parquet path and Parquet SerDe as above. No query change needed.

### 4. CORS and API

- CORS and the 500 error are unrelated to Parquet. After fixing the table/format, the same API Gateway and CORS settings apply. No change needed for “API Connection Error” once Athena no longer hits the bad GZIP files.

---

## Summary checklist

| Step | Action |
|------|--------|
| 1 | Firehose: Set output format to **Parquet**; set S3 prefix (e.g. `agent-events-parquet/`) and Glue schema. |
| 2 | Glue: Create (or update) table with **Parquet** SerDe and input/output format, location = Parquet prefix, partition keys `year`, `month`, `day`. |
| 3 | Analytics backend: Point Athena queries at the **Parquet** table (new name or updated table). |
| 4 | (Optional) Retire or move old JSON data so it’s not queried by mistake. |

After this, Athena will read **Parquet** instead of `.json.gz`, and the "Not in GZIP format" / `HIVE_CANNOT_OPEN_SPLIT` error will be resolved. The frontend does not need changes.

---

## Example Glue/Athena DDL for Parquet table

Run this in **Athena** (or Glue) after replacing database name and column list with your real schema. Then point Firehose at this table for Parquet writes.

```sql
CREATE EXTERNAL TABLE IF NOT EXISTS agent_events_parquet (
  -- Adjust columns to match your Connect agent-events schema, e.g.:
  agent_id STRING,
  event_timestamp TIMESTAMP,
  event_type STRING,
  current_status_name STRING,
  -- add other columns from your JSON schema
)
PARTITIONED BY (year STRING, month STRING, day STRING)
STORED AS PARQUET
LOCATION 's3://rtssupportcenter-dev-connect-analytics/agent-events-parquet/'
TBLPROPERTIES ('parquet.compress' = 'SNAPPY');

-- After Firehose has written data, add partitions (or use MSCK REPAIR TABLE):
-- MSCK REPAIR TABLE agent_events_parquet;
```
