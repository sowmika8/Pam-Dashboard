# Fixing API 500: Athena TYPE_MISMATCH (varchar = integer)

## Error from API

```json
{"error": "Athena query FAILED: TYPE_MISMATCH: line 11:22: Cannot apply operator: varchar = integer"}
```

## Cause

The analytics API runs an **Athena** SQL query. Athena is strict about types: you cannot compare a **varchar** (string) column to an **integer** value (e.g. `WHERE some_column = 500` when `some_column` is varchar).

This usually happens when:

1. Query parameters from the request (e.g. `limit`, `start_date`, `end_date`, `agent`, `queue`) are injected into the SQL **without quoting**.
2. The framework parses query params as numbers (e.g. `limit` → integer `500`), and the SQL is built like `WHERE column = ${limit}` → `WHERE column = 500`. If `column` is varchar in the Glue/Athena schema, Athena returns TYPE_MISMATCH.

So at **line 11** of the generated SQL, a varchar column is being compared to an integer (e.g. unquoted `limit` or another numeric-looking param).

## Fix (in the backend that runs the Athena query)

1. **Locate the Athena query** (e.g. in the Lambda or service that handles `/dev/analytics` or `/analytics`). Find **line 11** (or the line that uses request parameters in a `WHERE` or expression).

2. **Use parameters in a type-safe way:**
   - For **string/varchar columns**: use the parameter as a **quoted string** in SQL.
     - ✅ `WHERE report_date = DATE('${start_date}')` or `WHERE some_varchar_col = '${limit}'`
     - ❌ `WHERE some_varchar_col = ${limit}`
   - For **integer columns**: cast the param to integer and compare to a numeric column.
     - ✅ `WHERE some_int_col = CAST('${limit}' AS INTEGER)` or use a prepared statement / parameterized query if supported.

3. **Ensure all query params are treated as strings** when building the SQL (e.g. always wrap in single quotes for varchar comparisons, or use `CAST(... AS INTEGER)` for numeric columns). Do not inject raw `limit`, `agent`, or `queue` without quoting if the target column is varchar.

## Frontend (this repo)

The frontend already sends all analytics API parameters as **strings** (see `frontend/src/api/dashboardApi.js`). The fix must be applied in the **backend** that builds and runs the Athena query.

## Quick checklist for backend

- [ ] Find the SQL string that is sent to Athena (e.g. around “line 11”).
- [ ] Identify which comparison uses a request parameter (limit, start_date, end_date, agent, queue).
- [ ] If the Athena/Glue column is **varchar**: use `'${param}'` (quoted) in the SQL.
- [ ] If the column is **integer**: use `CAST('${param}' AS INTEGER)` or equivalent.
- [ ] Redeploy the Lambda/service and test the same request from the dashboard.
