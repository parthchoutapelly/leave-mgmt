# Smart Leave & Absence Management System

A fully serverless, AWS-native leave management application. Employees submit leave requests through a React frontend; an automated two-stage approval workflow (Manager → HR) orchestrated by AWS Step Functions handles routing, email notifications, and balance deductions.

---

## Architecture Summary

| Layer | Technology |
|-------|-----------|
| Frontend | React (Vite) |
| API | Amazon API Gateway (HTTP API v2) |
| Business Logic | AWS Lambda (Python 3, boto3) |
| Workflow | AWS Step Functions (Standard Workflow) |
| Database | Amazon DynamoDB (4 tables) |
| Email | Amazon SES |

See `01_Project_Documentation/Architecture/architecture.md` for the full data flow diagram.

---

## Repository Structure

```
leave-mgmt/
├── 01_Project_Documentation/
│   ├── Architecture/architecture.md        # System design & data flow
│   └── Requirements/
│       ├── api-spec.md                     # All API routes, inputs, outputs
│       ├── balance-logic.md                # Leave quota rules & approval threshold
│       └── edge-case-report.md             # Known edge cases & behaviours
│
├── 02_Source_Code/
│   ├── Configuration/
│   │   ├── schema.md                       # DynamoDB table definitions
│   │   └── seed-data.json                  # Test employees & balances
│   ├── Lambda/                             # 12 Lambda function handlers (Python 3)
│   ├── Step_Functions/                     # ASL state machine definition
│   ├── API_Gateway/                        # OpenAPI 3.0 spec
│   └── Frontend/                           # React (Vite) application
│
├── 03_AWS_Proof/                           # Console screenshots of deployed resources
├── 04_Testing/                             # Test cases, results, execution logs
└── 05_Presentation/                        # Final presentation slides
```

---

## DynamoDB Tables

| Table | Purpose |
|-------|---------|
| `leave_employees` | Employee directory with roles (EMPLOYEE/MANAGER/HR) |
| `leave_balances` | Per-employee annual/sick quotas and usage |
| `leave_requests` | All requests with status and approval decisions |
| `approval_tokens` | Short-lived tokens enabling email-link approvals |

---

## Approval Workflow

1. Employee submits leave via the React app.
2. `submitLeaveRequest` Lambda writes the request and triggers Step Functions.
3. Step Functions generates an approval token and emails the manager.
4. Manager clicks Approve/Reject in the email.
5. `processApprovalToken` Lambda records the decision in DynamoDB.
6. For requests **> 3 days** and manager-approved: Step Functions emails HR for a second approval.
7. On final approval, `updateLeaveBalance` deducts the days; employee is notified via SES.

---

## Environment Variables (Lambda)

| Variable | Deployed value (example) | Used by |
|----------|--------------------------|---------|
| `EMPLOYEES_TABLE` | `leave_employees` | submitLeaveRequest |
| `LEAVE_BALANCES_TABLE` | `leave_balances` | getLeaveBalance, submitLeaveRequest, updateLeaveBalance |
| `LEAVE_REQUESTS_TABLE` | `leave_requests` | submitLeaveRequest, getLeaveHistory, processApprovalToken |
| `APPROVAL_TOKENS_TABLE` | `approval_tokens` | generateApprovalToken, processApprovalToken |
| `STATE_MACHINE_ARN` | `arn:aws:states:…:stateMachine:leave_approval_workflow` | submitLeaveRequest |
| `SES_SENDER` | `noreply@yourdomain.com` | sendApprovalEmail, sendResultEmail |
| `API_BASE_URL` | `https://….execute-api.ap-south-1.amazonaws.com/prod` | generateApprovalToken |
| `HR_THRESHOLD_DAYS` | `3` | Step Functions (Choice state condition) |
