# API Specification — Smart Leave & Absence Management System

Base URL: `API_BASE_URL` (set in frontend `.env`)

All responses are JSON. All requests are unauthenticated (employee_id trusted from payload).
CORS is enabled on all routes.

---

## 1. Submit Leave Request

**POST** `/leave/submit`

### Request Body (JSON)

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `employee_id` | string | yes | ID of the requesting employee |
| `leave_type` | string | yes | `ANNUAL` or `SICK` |
| `start_date` | string | yes | ISO date, e.g. `2026-09-01` |
| `end_date` | string | yes | ISO date, e.g. `2026-09-05` |
| `days` | number | yes | Total leave days (calculated by frontend) |
| `reason` | string | yes | Brief reason for leave |

### Success Response — 200

```json
{
  "request_id": "REQ-uuid",
  "status": "PENDING",
  "message": "Leave request submitted successfully. Your manager will be notified."
}
```

### Error Responses

| Code | Reason |
|------|--------|
| 400 | Missing required field / invalid leave_type |
| 404 | employee_id not found in leave_employees table |
| 422 | Insufficient leave balance |

### Side Effects

- Writes a new record to `leave_requests` with `status = PENDING`
- Starts a Step Functions execution for the approval workflow

---

## 2. Get Leave Balance

**GET** `/leave/balance/{employee_id}`

### Path Parameter

| Param | Description |
|-------|-------------|
| `employee_id` | Employee whose balance to fetch |

### Success Response — 200

```json
[
  {
    "leave_type": "ANNUAL",
    "total_quota": 20,
    "used": 5,
    "remaining": 15,
    "carry_forward": 0,
    "year": 2026
  },
  {
    "leave_type": "SICK",
    "total_quota": 10,
    "used": 0,
    "remaining": 10,
    "carry_forward": 0,
    "year": 2026
  }
]
```

### Error Responses

| Code | Reason |
|------|--------|
| 404 | No balance records found for employee_id |

---

## 3. Get Leave History

**GET** `/leave/history/{employee_id}`

### Path Parameter

| Param | Description |
|-------|-------------|
| `employee_id` | Employee whose history to fetch |

### Query Parameters (optional)

| Param | Default | Description |
|-------|---------|-------------|
| `limit` | 20 | Max records to return |

### Success Response — 200

```json
[
  {
    "request_id": "REQ-uuid",
    "leave_type": "ANNUAL",
    "start_date": "2026-09-01",
    "end_date": "2026-09-05",
    "days": 5,
    "reason": "Family vacation",
    "status": "APPROVED",
    "manager_decision": "APPROVED",
    "hr_decision": "APPROVED",
    "created_at": "2026-08-29T10:00:00Z",
    "updated_at": "2026-08-29T14:30:00Z"
  }
]
```

Results are sorted by `created_at` descending (most recent first).

---

## 4. Process Approval Token

**GET** `/leave/approve`

This endpoint is opened by managers and HR when they click the approval link in their email. It is not called directly by the React frontend.

### Query Parameters

| Param | Required | Description |
|-------|----------|-------------|
| `token` | yes | Approval token from email link |
| `decision` | yes | `APPROVE` or `REJECT` |

### Success Response — 200

Returns an HTML page confirming the decision (suitable for display in a browser).

```html
<html><body><h1>Decision Recorded</h1><p>You have APPROVED the leave request REQ-xxx.</p></body></html>
```

### Error Responses

| Code | Reason |
|------|--------|
| 400 | Missing token or decision parameter |
| 410 | Token expired |
| 409 | Decision already recorded for this token |
| 404 | Token not found |

### Side Effects

- Writes `manager_decision` or `hr_decision` to `leave_requests` (based on `approver_role` in `approval_tokens`)
- Updates `leave_requests.updated_at`
- Step Functions state machine reads this field on its next polling cycle

---

## 5. Manager Approval / Rejection

**POST** `/manager/approve`
**POST** `/manager/reject`

Called by the React Manager Dashboard to record an approval or rejection on a pending leave request.

### Request Body (JSON)

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `request_id` | string | yes | ID of the leave request |
| `decision` | string | yes | `APPROVED` / `APPROVE` or `REJECTED` / `REJECT` |

### Success Response — 200

```json
{
  "message": "Manager decision recorded",
  "request_id": "REQ-c0633992-bce7-4647-afdb-16d29e01e035",
  "decision": "APPROVE"
}
```

### Side Effects

- Sets `leave_requests.manager_decision` to `APPROVE` or `REJECT`
- Updates `leave_requests.updated_at`
- The running Step Functions execution detects the decision on its next polling cycle (within 60s)

---

## 6. HR Approval / Rejection

**POST** `/hr/approve`
**POST** `/hr/reject`

Called by the React HR Dashboard to record an approval or rejection on an escalated leave request (> 3 days).

### Request Body (JSON)

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `request_id` | string | yes | ID of the leave request |
| `decision` | string | yes | `APPROVED` / `APPROVE` or `REJECTED` / `REJECT` |

### Success Response — 200

```json
{
  "message": "HR decision recorded",
  "request_id": "REQ-1ce1bfa1-e11f-4e14-bf45-813af6a550bd",
  "decision": "APPROVE"
}
```

### Side Effects

- Sets `leave_requests.hr_decision` to `APPROVE` or `REJECT`
- Updates `leave_requests.updated_at`
- The running Step Functions execution proceeds to `updateLeaveBalance` (if approved) or `markRequestRejected` (if rejected)

---

## CORS

All routes respond to `OPTIONS` preflight with:

```
Access-Control-Allow-Origin: *
Access-Control-Allow-Headers: Content-Type, Authorization
Access-Control-Allow-Methods: GET, POST, OPTIONS
```
