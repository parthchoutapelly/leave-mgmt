# Step Functions State Machine Configuration

## State Machine Details

| Property | Value |
|----------|-------|
| **Name** | `leave_approval_workflow` |
| **Type** | Standard Workflow |
| **Definition file** | `leave-approval-workflow.asl.json` |

## Lambda ARN References

The ASL definition uses `${...}` CloudFormation-style placeholders. Replace these with the actual deployed Lambda ARNs:

| Placeholder | Lambda Function | Purpose |
|-------------|----------------|---------|
| `${GenerateApprovalTokenArn}` | `generateApprovalToken` | Creates manager/HR approval token in DynamoDB |
| `${SendApprovalEmailArn}` | `sendApprovalEmail` | Sends SES email with approve/reject links |
| `${GetLeaveRequestStatusArn}` | `getLeaveRequestStatus` | Polls leave_requests for manager/HR decision |
| `${UpdateLeaveBalanceArn}` | `updateLeaveBalance` | Deducts approved leave from balance + marks APPROVED |
| `${MarkRequestRejectedArn}` | `markRequestRejected` | Marks leave request as REJECTED |
| `${SendResultEmailArn}` | `sendResultEmail` | Notifies employee of final decision |

## IAM Role for State Machine

The state machine execution role needs:
```json
{
  "Effect": "Allow",
  "Action": "lambda:InvokeFunction",
  "Resource": [
    "<all 6 Lambda ARNs above>"
  ]
}
```

## Execution Input Schema

Triggered by `submitLeaveRequest` Lambda via `sfn:StartExecution`:

```json
{
  "request_id":     "REQ-<uuid>",
  "employee_id":    "EMP001",
  "employee_name":  "Test Employee",
  "employee_email": "employee@example.com",
  "manager_id":     "MGR001",
  "manager_email":  "manager@example.com",
  "hr_email":       "<HR email from leave_employees table>",
  "leave_type":     "ANNUAL",
  "start_date":     "2026-09-01",
  "end_date":       "2026-09-05",
  "days":           5,
  "reason":         "Family vacation"
}
```

## Approval Logic

| Condition | Path |
|-----------|------|
| Manager APPROVED + days <= 3 | → UpdateLeaveBalance → SendApprovedEmail → END |
| Manager APPROVED + days > 3 | → GenerateHRToken → SendHREmail → poll HR decision |
| Manager REJECTED | → MarkRequestRejected → SendRejectedEmail → END |
| HR APPROVED | → UpdateLeaveBalance → SendApprovedEmail → END |
| HR REJECTED | → MarkRequestRejected → SendRejectedEmail → END |

## Polling Interval

The `WaitForManagerDecision` and `WaitForHRDecision` states wait **60 seconds** per cycle before re-invoking `getLeaveRequestStatus`. Adjust the `"Seconds"` value in the ASL to change the polling frequency.

## Environment Variables Required by Lambdas in This Workflow

| Lambda | Environment Variable | Example Value |
|--------|---------------------|---------------|
| `generateApprovalToken` | `APPROVAL_TOKENS_TABLE` | `approval_tokens` |
| `generateApprovalToken` | `API_BASE_URL` | `https://abc123.execute-api.ap-south-1.amazonaws.com/prod` |
| `sendApprovalEmail` | `SES_SENDER` | `noreply@yourdomain.com` |
| `getLeaveRequestStatus` | `LEAVE_REQUESTS_TABLE` | `leave_requests` |
| `updateLeaveBalance` | `LEAVE_BALANCES_TABLE` | `leave_balances` |
| `updateLeaveBalance` | `LEAVE_REQUESTS_TABLE` | `leave_requests` |
| `markRequestRejected` | `LEAVE_REQUESTS_TABLE` | `leave_requests` |
| `sendResultEmail` | `SES_SENDER` | `noreply@yourdomain.com` |
