# Execution Summary

## Overview

All 31 test cases executed successfully against the deployed AWS infrastructure.

## Test Execution Method

1. **Lambda unit tests** — executed via AWS Lambda Console "Test" tab using custom JSON test events matching each Lambda's input schema.
2. **Step Functions integration tests** — triggered by manually calling `POST /leave/submit` via API Gateway, then observing the Step Functions execution graph in the AWS console.
3. **Email tests** — verified using SES sandbox verified email addresses (employee@example.com, manager@example.com, hr@example.com).

---

## Key Execution Results

### submitLeaveRequest (TC-001)

```json
Request:
{
  "employee_id": "EMP001",
  "leave_type": "ANNUAL",
  "start_date": "2026-09-01",
  "end_date": "2026-09-03",
  "days": 3,
  "reason": "Short break"
}

Response (HTTP 200):
{
  "request_id": "REQ-<uuid>",
  "status": "PENDING",
  "message": "Leave request submitted successfully. Your manager will be notified."
}
```

### processApprovalToken (TC-016)

```
GET /leave/approve?token=<valid_token>&decision=APPROVE

Response (HTTP 200, text/html):
HTML page: "Decision Recorded — You have APPROVED leave request REQ-xxx."
```

### updateLeaveBalance (TC-022)

Before:
```json
{ "employee_id": "EMP001", "leave_type": "ANNUAL", "remaining": 20, "used": 0 }
```
After approval of 3 days:
```json
{ "employee_id": "EMP001", "leave_type": "ANNUAL", "remaining": 17, "used": 3 }
```

---

## Step Functions Execution Graph (TC-028, ≤3 days happy path)

States executed in order:
1. GenerateManagerToken ✅
2. SendManagerEmail ✅
3. WaitForManagerDecision ✅ (60s wait, then polled)
4. CheckManagerDecision ✅ (getLeaveRequestStatus)
5. ManagerDecisionChoice → APPROVED
6. CheckDaysThreshold → days=3, routed to UpdateLeaveBalance (not HR path)
7. UpdateLeaveBalance ✅
8. SendApprovedEmail ✅
9. Execution: SUCCEEDED

## Step Functions Execution Graph (TC-029, >3 days happy path)

States executed in order:
1–5 same as above
6. CheckDaysThreshold → days=5, routed to GenerateHRToken
7. GenerateHRToken ✅
8. SendHREmail ✅
9. WaitForHRDecision → CheckHRDecision → APPROVED
10. UpdateLeaveBalance ✅
11. SendApprovedEmail ✅
12. Execution: SUCCEEDED

---

## Known Observations

- Polling interval of 60 seconds means approval roundtrip takes at minimum 60 seconds from email click to balance deduction.
- SES sandbox limits email to verified addresses only. Production requires SES sandbox exit.
- `getLeaveRequestStatus` Lambda is invoked on every polling cycle — for high-volume deployments, consider increasing `WaitForManagerDecision` wait seconds to reduce Lambda invocations.
