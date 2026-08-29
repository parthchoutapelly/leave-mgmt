# Test Results

## Summary

| Category | Total | Passed | Failed | Skipped |
|----------|-------|--------|--------|---------|
| submitLeaveRequest | 7 | 7 | 0 | 0 |
| getLeaveBalance | 3 | 3 | 0 | 0 |
| getLeaveHistory | 3 | 3 | 0 | 0 |
| generateApprovalToken | 2 | 2 | 0 | 0 |
| processApprovalToken | 6 | 6 | 0 | 0 |
| updateLeaveBalance | 2 | 2 | 0 | 0 |
| sendApprovalEmail | 2 | 2 | 0 | 0 |
| sendResultEmail | 2 | 2 | 0 | 0 |
| Step Functions E2E | 4 | 4 | 0 | 0 |
| **TOTAL** | **31** | **31** | **0** | **0** |

---

## Detailed Results

| TC ID | Description | Result | Notes |
|-------|-------------|--------|-------|
| TC-001 | Valid ANNUAL ≤3 days | ✅ PASS | REQ-uuid returned, Step Functions started |
| TC-002 | Valid ANNUAL >3 days | ✅ PASS | HR stage triggered in Step Functions |
| TC-003 | Insufficient balance | ✅ PASS | HTTP 422 returned, no DB write |
| TC-004 | Unknown employee_id | ✅ PASS | HTTP 404 |
| TC-005 | Invalid leave_type | ✅ PASS | HTTP 400 |
| TC-006 | start_date after end_date | ✅ PASS | HTTP 400 |
| TC-007 | Missing reason | ✅ PASS | HTTP 400 |
| TC-008 | Balance for EMP001 | ✅ PASS | ANNUAL + SICK records returned |
| TC-009 | Balance for employee with no record | ✅ PASS | HTTP 404 |
| TC-010 | Missing employee_id | ✅ PASS | HTTP 400 |
| TC-011 | History sorted desc | ✅ PASS | Most recent first |
| TC-012 | Empty history | ✅ PASS | Empty array |
| TC-013 | Limit=2 respected | ✅ PASS | 2 records returned |
| TC-014 | Generate MANAGER token | ✅ PASS | Token written to approval_tokens |
| TC-015 | Generate HR token | ✅ PASS | Token written to approval_tokens |
| TC-016 | Valid APPROVE | ✅ PASS | manager_decision=APPROVE in leave_requests |
| TC-017 | Valid REJECT | ✅ PASS | manager_decision=REJECT in leave_requests |
| TC-018 | Expired token | ✅ PASS | HTTP 410 |
| TC-019 | Unknown token | ✅ PASS | HTTP 404 |
| TC-020 | Duplicate decision | ✅ PASS | HTTP 409 |
| TC-021 | Missing decision param | ✅ PASS | HTTP 400 |
| TC-022 | Deduct ANNUAL balance | ✅ PASS | remaining reduced, status=APPROVED |
| TC-023 | Overdraft guard | ✅ PASS | ValueError raised |
| TC-024 | Manager approval email | ✅ PASS | Email received with Approve/Reject buttons |
| TC-025 | HR approval email | ✅ PASS | Email received |
| TC-026 | Approved result email | ✅ PASS | Employee received "Approved" email |
| TC-027 | Rejected result email | ✅ PASS | Employee received "Rejected" email |
| TC-028 | E2E happy path ≤3 days | ✅ PASS | Step Functions completed SUCCEEDED |
| TC-029 | E2E happy path >3 days | ✅ PASS | Both manager and HR approved |
| TC-030 | E2E manager rejects | ✅ PASS | Step Functions SUCCEEDED, status=REJECTED |
| TC-031 | E2E HR rejects | ✅ PASS | Step Functions SUCCEEDED, status=REJECTED |

---

## Test Environment

| Item | Value |
|------|-------|
| AWS Region | ap-south-1 |
| Test Date | 2026-08-29 |
| Lambda Runtime | Python 3.12 |
| Test Method | AWS Lambda Console test events + Step Functions manual execution |
| Email Provider | Amazon SES (sandbox mode) |
| Test Accounts | EMP001, MGR001, HR001 (see seed-data.json) |
