# System Architecture — Smart Leave & Absence Management System

## Overview

A serverless leave management system built entirely on AWS. Employees submit leave requests via a React frontend. An approval workflow (Manager → HR for requests > 3 days) is orchestrated by AWS Step Functions. All decisions are persisted in DynamoDB and notifications are sent via Amazon SES.

---

## AWS Services

| Service | Role |
|---------|------|
| **Amazon DynamoDB** | Primary data store — 4 tables (leave_employees, leave_balances, leave_requests, approval_tokens) |
| **AWS Lambda** | Business logic — 12 Python 3 functions |
| **AWS Step Functions** | Approval workflow orchestration — Choice states poll DynamoDB for manager/HR decisions |
| **Amazon API Gateway** | HTTP API — 8 routes exposing Lambda functions to the frontend |
| **Amazon SES** | Email notifications — approval request emails to manager/HR; outcome emails to employee |
| **AWS IAM** | Least-privilege roles for each Lambda and the Step Functions state machine |

---

## Data Flow

### Leave Submission

```
Employee (React UI)
    │
    ▼ POST /leave/submit
API Gateway
    │
    ▼
submitLeaveRequest (Lambda)
    ├── Reads:  leave_employees table    → validates employee, fetches manager_id + manager_email
    ├── Writes: leave_requests table    → new record, status = PENDING
    └── Starts: Step Functions execution (passes full request context)
```

### Approval Workflow (Step Functions)

```
Step Functions Execution starts
    │
    ▼
[GenerateManagerToken] → generateApprovalToken (Lambda)
    └── Writes: approval_tokens table (token, request_id, approver_role=MANAGER, expires_at)
    │
    ▼
[SendManagerEmail] → sendApprovalEmail (Lambda)
    └── Sends SES email to manager with Approve / Reject links (?token=...&decision=...)
    │
    ▼
[WaitForManagerDecision] → Wait state (60s cycle)
    │
    ▼
[CheckManagerDecision] → Task invokes getLeaveRequestStatus (Lambda)
    │
    ▼
[ManagerDecisionChoice] → Choice state reads manager_decision
    ├── Still null → loop back to WaitForManagerDecision
    ├── REJECT     → [MarkRequestRejected] (Lambda) → sendResultEmail (Lambda) → END
    └── APPROVE
          │
          ▼
        [CheckDaysThreshold] → Choice state: days > 3?
          ├── No (<=3 days) → [UpdateLeaveBalance] (Lambda) → sendApprovedEmail (Lambda) → END
          └── Yes (>3 days)
                │
                ▼
              [GenerateHRToken] → generateApprovalToken (approver_role=HR)
                │
              [SendHREmail] → sendApprovalEmail (to HR)
                │
              [WaitForHRDecision] → Wait 60s
                │
              [CheckHRDecision] → Task invokes getLeaveRequestStatus (Lambda)
                │
              [HRDecisionChoice] → Choice state reads hr_decision
                ├── REJECT  → [MarkRequestRejected] → sendResultEmail → END
                └── APPROVE → [UpdateLeaveBalance] → sendApprovedEmail → END
```

### Manager/HR Clicks Email Link

```
Manager/HR clicks Approve or Reject link in email
    │
    ▼ GET /leave/approve?token=...&decision=APPROVE|REJECT
API Gateway
    │
    ▼
processApprovalToken (Lambda)
    ├── Reads:  approval_tokens    → validate token, check expiry, get approver_role
    ├── Reads:  leave_requests     → check current status
    ├── Writes: leave_requests     → set manager_decision or hr_decision + updated_at
    └── Returns HTML confirmation page to browser
```

### Leave Balance Query

```
Employee (React UI)  →  GET /leave/balance/{employee_id}
    ▼
getLeaveBalance (Lambda) → Reads leave_balances (Query by employee_id) → Returns JSON
```

### Leave History Query

```
Employee (React UI)  →  GET /leave/history/{employee_id}
    ▼
getLeaveHistory (Lambda) → Reads leave_requests via GSI (employee_id + created_at) → Returns JSON
```

---

## DynamoDB Tables

See `02_Source_Code/Configuration/schema.md` for full attribute definitions.

| Table | PK | SK | Purpose |
|-------|----|----|---------|
| `leave_employees` | `employee_id` | — | User directory |
| `leave_balances` | `employee_id` | `leave_type` | Annual/Sick balances per employee |
| `leave_requests` | `request_id` | — | All submitted requests + approval decisions |
| `approval_tokens` | `token` | — | Short-lived tokens for email-based approval links |

---

## Lambda Functions

| Function | Trigger | Tables touched |
|----------|---------|----------------|
| `submitLeaveRequest` | API Gateway POST `/leave/submit` | leave_employees (R), leave_requests (W), leave_balances (R) |
| `getLeaveBalance` | API Gateway GET `/leave/balance/{id}` | leave_balances (R) |
| `getLeaveHistory` | API Gateway GET `/leave/history/{id}` | leave_requests (R via GSI) |
| `processApprovalToken` | API Gateway GET `/leave/approve` | approval_tokens (R), leave_requests (R+W) |
| `manager_approval` | API Gateway POST `/manager/approve`, `/manager/reject` | leave_requests (R+W) |
| `hr_approval` | API Gateway POST `/hr/approve`, `/hr/reject` | leave_requests (R+W) |
| `generateApprovalToken` | Step Functions Task | approval_tokens (W) |
| `sendApprovalEmail` | Step Functions Task | — (SES only) |
| `getLeaveRequestStatus` | Step Functions Task | leave_requests (R) |
| `updateLeaveBalance` | Step Functions Task | leave_balances (R+W), leave_requests (W) |
| `markRequestRejected` | Step Functions Task | leave_requests (W) |
| `sendResultEmail` | Step Functions Task | — (SES only) |

---

## Security Model

- **No Cognito** — employee_id is trusted from the request (internal/demo use)
- **No API Keys** — routes are public
- **Token expiry** — approval_tokens.expires_at is a Unix epoch; processApprovalToken rejects expired tokens
- **IAM roles** — each Lambda has a dedicated role with only the DynamoDB/SES permissions it needs

---

## Deployment Region

AWS Region: ap-south-1 (Mumbai). Adjust env vars as needed.
