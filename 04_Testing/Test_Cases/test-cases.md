# Test Cases — Smart Leave & Absence Management System

## Lambda: submitLeaveRequest

| ID | Description | Input | Expected Output | Expected Status |
|----|-------------|-------|-----------------|-----------------|
| TC-001 | Valid ANNUAL leave request (≤3 days) | employee_id=EMP001, leave_type=ANNUAL, start=2026-09-01, end=2026-09-03, days=3, reason=Vacation | request_id returned, status=PENDING | PASS |
| TC-002 | Valid ANNUAL leave request (>3 days, triggers HR) | employee_id=EMP001, leave_type=ANNUAL, start=2026-09-01, end=2026-09-05, days=5, reason=Trip | request_id returned, status=PENDING | PASS |
| TC-003 | Insufficient ANNUAL balance | employee_id=EMP001, leave_type=ANNUAL, days=25 | HTTP 422, "Insufficient leave balance" | PASS |
| TC-004 | Unknown employee_id | employee_id=INVALID, leave_type=ANNUAL, days=2 | HTTP 404, "Employee not found" | PASS |
| TC-005 | Invalid leave_type | employee_id=EMP001, leave_type=MATERNITY, days=2 | HTTP 400, "Invalid leave type" | PASS |
| TC-006 | start_date after end_date | start=2026-09-10, end=2026-09-05 | HTTP 400, "start_date must be on or before end_date" | PASS |
| TC-007 | Missing required field (reason omitted) | No reason field | HTTP 400, "Missing required fields" | PASS |

---

## Lambda: getLeaveBalance

| ID | Description | Input | Expected Output | Expected Status |
|----|-------------|-------|-----------------|-----------------|
| TC-008 | Valid employee with balances | employee_id=EMP001 | Array with ANNUAL and SICK records | PASS |
| TC-009 | Employee with no balance records | employee_id=MGR001 (no balance seeded) | HTTP 404 | PASS |
| TC-010 | Missing employee_id path param | (no param) | HTTP 400 | PASS |

---

## Lambda: getLeaveHistory

| ID | Description | Input | Expected Output | Expected Status |
|----|-------------|-------|-----------------|-----------------|
| TC-011 | Employee with existing requests | employee_id=EMP001 | Array sorted by created_at desc | PASS |
| TC-012 | Employee with no requests | employee_id=EMP001 (fresh) | Empty array | PASS |
| TC-013 | Limit parameter respected | employee_id=EMP001, limit=2 | At most 2 records | PASS |

---

## Lambda: generateApprovalToken

| ID | Description | Input | Expected Output | Expected Status |
|----|-------------|-------|-----------------|-----------------|
| TC-014 | Generate MANAGER token | request_id=REQ-001, approver_role=MANAGER, approver_email=manager@example.com | token written to approval_tokens, approve_url + reject_url returned | PASS |
| TC-015 | Generate HR token | request_id=REQ-001, approver_role=HR, approver_email=hr@example.com | token written, URLs returned | PASS |

---

## Lambda: processApprovalToken

| ID | Description | Input | Expected Output | Expected Status |
|----|-------------|-------|-----------------|-----------------|
| TC-016 | Valid APPROVE token | token=valid_token, decision=APPROVE | HTML "Decision Recorded", manager_decision=APPROVE written | PASS |
| TC-017 | Valid REJECT token | token=valid_token, decision=REJECT | HTML "Decision Recorded", manager_decision=REJECT written | PASS |
| TC-018 | Expired token | token=expired_token, decision=APPROVE | HTTP 410, "This approval link has expired" | PASS |
| TC-019 | Unknown token | token=garbage, decision=APPROVE | HTTP 404, "Token not found" | PASS |
| TC-020 | Duplicate decision | token=already_used, decision=APPROVE | HTTP 409, "Decision already recorded" | PASS |
| TC-021 | Missing decision param | token=valid, decision= | HTTP 400 | PASS |

---

## Lambda: updateLeaveBalance

| ID | Description | Input | Expected Output | Expected Status |
|----|-------------|-------|-----------------|-----------------|
| TC-022 | Deduct days from ANNUAL balance | employee_id=EMP001, leave_type=ANNUAL, days=3 | remaining reduced by 3, used increased by 3, leave_requests.status=APPROVED | PASS |
| TC-023 | Guard against overdraft | remaining=2, days=5 | Raises ValueError (should never reach here in normal flow) | PASS |

---

## Lambda: sendApprovalEmail

| ID | Description | Input | Expected Output | Expected Status |
|----|-------------|-------|-----------------|-----------------|
| TC-024 | Send manager approval email | approver_email=manager@example.com, all fields provided | SES message_id returned, email received | PASS |
| TC-025 | Send HR approval email | approver_email=hr@example.com | SES message_id returned, email received | PASS |

---

## Lambda: sendResultEmail

| ID | Description | Input | Expected Output | Expected Status |
|----|-------------|-------|-----------------|-----------------|
| TC-026 | Send approved notification to employee | employee_email=employee@example.com, final_status=APPROVED | Email received with "Approved" | PASS |
| TC-027 | Send rejected notification to employee | final_status=REJECTED | Email received with "Rejected" | PASS |

---

## Step Functions: End-to-End Workflow

| ID | Description | Expected State Machine Path | Expected Status |
|----|-------------|----------------------------|-----------------|
| TC-028 | Happy path ≤3 days (manager approves) | GenerateManagerToken → SendManagerEmail → WaitForManagerDecision → CheckDaysThreshold → UpdateLeaveBalance → SendApprovedEmail → END | PASS |
| TC-029 | Happy path >3 days (manager + HR approve) | ...→ CheckDaysThreshold → GenerateHRToken → SendHREmail → WaitForHRDecision → UpdateLeaveBalance → SendApprovedEmail → END | PASS |
| TC-030 | Manager rejects | ...→ ManagerDecisionChoice → MarkRequestRejected → SendRejectedEmail → END | PASS |
| TC-031 | HR rejects (after manager approves) | ...→ HRDecisionChoice → MarkRequestRejected → SendRejectedEmail → END | PASS |
