# PAM Analytics – Glue catalog and API mapping

The dashboard uses **one database** and **only** the tables and views listed below. The analytics API (Lambda/Athena) must query this catalog.

## Catalog

- **Data source:** AwsDataCatalog  
- **Database:** `pam_analytics_db`

## Tables (2)

| Table               | Notes        |
|---------------------|-------------|
| `pam_agent_events`  | Partitioned  |
| `pam_ct_records`   | Partitioned  |

## Views (5)

| View                      | Notes  |
|---------------------------|--------|
| `pam_ae_flattened`        |        |
| `pam_agent_summary`       |        |
| `pam_call_summary_metrics`|        |
| `pam_ctr_flattened`       |        |
| `pam_intraday_intervals`  |        |

## API action → Glue object (for backend)

The frontend sends `action` query params. The backend should resolve them using **only** this database and these views/tables:

| API action           | Suggested Glue object (view/table) |
|----------------------|------------------------------------|
| `get_callsummary_kpi`| `pam_analytics_db.pam_call_summary_metrics` |
| `get_agent_kpi`      | `pam_analytics_db.pam_agent_summary`        |
| `get_intraday_kpi`   | `pam_analytics_db.pam_intraday_intervals`  |
| `get_agent_events`   | `pam_analytics_db.pam_ae_flattened` or `pam_analytics_db.pam_agent_summary` |
| `get_ctr_records`    | `pam_analytics_db.pam_ctr_flattened`       |

All Athena queries must use **database** `pam_analytics_db` and the views/tables above. Do not reference other databases or old paths (e.g. `agent-events/` with `.json.gz`).

---

## Getting "On Call" data from the agent summary table

**Yes.** You can get "on a call" data from `pam_agent_summary` (or `pam_ae_flattened`) as long as the query **SELECT**s and the API **returns** the following.

### Required for Agent Status Summary (including On Call count)

| Purpose | Column(s) needed | Example values for "On Call" |
|--------|------------------|------------------------------|
| Agent identity | `agent_username` and/or `agent_name` (or `agent_id`) | Any non-empty string |
| Latest event | `event_timestamp` or `event_time` or `timestamp` | So the frontend can pick the most recent row per agent |
| Status (preferred) | `current_status_name` or `agent_status_name` or `status` | `"Customer"`, `"Contact"`, `"Connected"`, `"Ringing"`, `"On call"`, `"Incoming"`, `"Dialing"` |
| Status (fallback) | `event_type` or `type` | `"CONNECTED"`, `"RINGING"`, `"INCOMING"`, `"DIALING"`, `"CUSTOMER"`, `"CONTACT"` |

The frontend already maps these to the "On Call" bucket. If the agent summary table has a column that holds the agent's **current/latest status** (or the last `event_type`), ensure the backend includes it in the response for `get_agent_events`. If the view only has aggregates (e.g. totals) and no current status or event_type, add a column or use `pam_ae_flattened` (event-level) so the latest status per agent is available.
