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
