# API Gateway CORS Configuration

CORS is configured at the **method level** on every route via mock OPTIONS integrations.

## Settings Applied

| Header | Value |
|--------|-------|
| `Access-Control-Allow-Origin` | `*` |
| `Access-Control-Allow-Headers` | `Content-Type` |
| `Access-Control-Allow-Methods` | `GET, POST, OPTIONS` |

## How It Works

Each Lambda (AWS_PROXY integration) returns CORS headers in its own response object. Every Lambda in this project includes:

```python
CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
}
```

In addition, each route has a dedicated `OPTIONS` method with a MOCK integration that returns the CORS headers directly from API Gateway — this handles browser preflight requests without invoking Lambda.

## Routes with CORS

| Method | Path | CORS Method |
|--------|------|-------------|
| POST | /leave/submit | OPTIONS |
| GET | /leave/balance/{employee_id} | OPTIONS |
| GET | /leave/history/{employee_id} | OPTIONS |
| GET | /leave/approve | OPTIONS |

## Notes

- The `/leave/approve` endpoint is opened directly in a browser (not via fetch), so CORS is less critical there, but the OPTIONS mock is included for completeness.
- If restricting to a specific frontend origin in production, replace `*` with the CloudFront or S3 static site URL.
