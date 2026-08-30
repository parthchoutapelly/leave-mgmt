# API Gateway CORS Configuration

CORS is configured at the **API Gateway level** via native HTTP API CORS configuration, ensuring automatic `OPTIONS` preflight handling across all routes.

## Settings Applied

| Header / Setting | Value |
|------------------|-------|
| `AllowOrigins` | `*` |
| `AllowHeaders` | `content-type`, `authorization` |
| `AllowMethods` | `GET, POST, OPTIONS` |
| `MaxAge` | `300` |

## How It Works

1. **API Gateway Level:** The HTTP API Gateway automatically handles browser `OPTIONS` preflight requests for all defined paths, returning `204 No Content` with the specified CORS headers.
2. **Lambda Level:** Each Lambda (AWS_PROXY integration) also includes CORS headers in its response dictionary for defense-in-depth:

```python
CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
}
```

## Routes with CORS

| Method | Path | Handled By |
|--------|------|------------|
| POST | `/leave/submit` | submitLeaveRequest |
| GET | `/leave/balance/{employee_id}` | getLeaveBalance |
| GET | `/leave/history/{employee_id}` | getLeaveHistory |
| GET | `/leave/approve` | processApprovalToken |
| POST | `/manager/approve` | manager_approval |
| POST | `/manager/reject` | manager_approval |
| POST | `/hr/approve` | hr_approval |
| POST | `/hr/reject` | hr_approval |

## Notes

- The `/leave/approve` endpoint returns HTML when opened directly in a browser and supports API-level CORS.
- If restricting to a specific frontend origin in production, replace `*` with the CloudFront or custom domain URL.
