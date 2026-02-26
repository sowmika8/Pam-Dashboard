# Verify Manager Dashboard API URLs

The manager dashboard uses these AWS API Gateway endpoints:

| Purpose        | URL |
|----------------|-----|
| Performance KPIs | `https://rxnn6dnfrj.execute-api.us-west-2.amazonaws.com/dev/agent/performance` |
| Agent status     | `https://rxnn6dnfrj.execute-api.us-west-2.amazonaws.com/dev/agent/status` |

## 1. Quick check in browser

Open each URL in a new tab:

- [Performance](https://rxnn6dnfrj.execute-api.us-west-2.amazonaws.com/dev/agent/performance)
- [Status](https://rxnn6dnfrj.execute-api.us-west-2.amazonaws.com/dev/agent/status)

- **JSON data** = URL is correct and API is responding.
- **404 / Access Denied / XML error** = URL might be wrong or API not deployed.
- **Nothing / timeout** = Network or firewall blocking, or API down.

## 2. Verify with curl (bypasses CORS)

**PowerShell:**

```powershell
# Performance endpoint
Invoke-RestMethod -Uri "https://rxnn6dnfrj.execute-api.us-west-2.amazonaws.com/dev/agent/performance" -Method Get

# Agent status endpoint
Invoke-RestMethod -Uri "https://rxnn6dnfrj.execute-api.us-west-2.amazonaws.com/dev/agent/status" -Method Get
```

**Command Prompt / Git Bash (curl):**

```bash
curl -s "https://rxnn6dnfrj.execute-api.us-west-2.amazonaws.com/dev/agent/performance"
curl -s "https://rxnn6dnfrj.execute-api.us-west-2.amazonaws.com/dev/agent/status"
```

If the URLs are correct you should see JSON. If you see `{"message":"Missing Authentication Token"}` or similar, the path might be wrong (e.g. missing `/dev` or resource name).

## 3. Check in browser DevTools (when using the app)

1. Open the manager dashboard: `http://localhost:3000/dashboard`
2. Open DevTools (F12) → **Network** tab.
3. Refresh the page.
4. Find requests to `execute-api.us-west-2.amazonaws.com`:
   - **Status 200** and Response body with JSON → URL and API are working; if the UI still fails, the issue is likely CORS or how the response is used.
   - **Status 0 / CORS error** → URL may be fine but the API must allow your origin (e.g. `http://localhost:3000`) in CORS.
   - **404 / 403 / 5xx** → URL or API configuration is wrong.

## 4. Where these URLs are set in code

- **Manager dashboard (DashboardHome):**  
  `frontend/src/pages/manager/DashboardHome.jsx` (lines ~28 and ~75)
- **Agent status hook:**  
  `frontend/src/hooks/useAgentStatusData.js`
- **Manager performance hook:**  
  `frontend/src/hooks/useManagerPerformanceData.js`

To use a different base URL (e.g. your own backend), you can introduce an env variable and replace the hardcoded URLs with it, then set that env in `.env` or your deployment config.

---

**If you see "The remote name could not be resolved" or DNS errors:**  
The hostname may be wrong, or the API might only be reachable from a specific network (e.g. VPN or corporate network). Confirm the correct API base URL with whoever manages the AWS API Gateway (e.g. `xxxxx.execute-api.us-west-2.amazonaws.com`).
