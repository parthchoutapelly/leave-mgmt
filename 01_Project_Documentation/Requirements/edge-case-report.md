# Edge Case Report

## EC-001: Insufficient Leave Balance

**Scenario:** Employee submits a request for more days than their `remaining` balance.

**Behaviour:** `submitLeaveRequest` queries `leave_balances` before writing. If `remaining < days`, it returns HTTP 422 with message `"Insufficient leave balance"`. No record is written to `leave_requests`. No Step Functions execution starts.

---

## EC-002: Expired Approval Token

**Scenario:** Manager or HR clicks the approval link more than 24 hours after it was sent.

**Behaviour:** `processApprovalToken` reads `approval_tokens.expires_at` and compares to current Unix time. If expired, returns HTTP 410 with an HTML page: `"This approval link has expired."` No update is written to `leave_requests`.

---

## EC-003: Token Already Used (Duplicate Click)

**Scenario:** Approver clicks the email link twice.

**Behaviour:** `processApprovalToken` checks whether `leave_requests.manager_decision` (or `hr_decision`) is already set. If a decision already exists, it returns HTTP 409 with `"Decision already recorded."` and does not overwrite the earlier decision.

---

## EC-004: Invalid / Unknown Token

**Scenario:** Someone accesses `/leave/approve?token=garbage&decision=APPROVE`.

**Behaviour:** `processApprovalToken` attempts a DynamoDB `GetItem` on `approval_tokens`. If the token does not exist, it returns HTTP 404 with `"Token not found."`.

---

## EC-005: Employee Not Found at Submission

**Scenario:** A request is submitted with an `employee_id` that does not exist in `leave_employees`.

**Behaviour:** `submitLeaveRequest` returns HTTP 404: `"Employee not found."`. No record is written.

---

## EC-006: Invalid Leave Type

**Scenario:** Frontend or API caller sends `leave_type = "MATERNITY"` (not in schema).

**Behaviour:** `submitLeaveRequest` validates `leave_type in ["ANNUAL", "SICK"]`. Returns HTTP 400: `"Invalid leave type."`.

---

## EC-007: Start Date After End Date

**Scenario:** `start_date = "2026-09-10"`, `end_date = "2026-09-05"`.

**Behaviour:** `submitLeaveRequest` validates `start_date <= end_date`. Returns HTTP 400: `"start_date must be on or before end_date."`.

---

## EC-008: Manager Rejects — HR Stage Never Reached

**Scenario:** Manager clicks Reject for a request > 3 days.

**Behaviour:** Step Functions `CheckManagerDecision` Choice state routes to the `REJECTED` branch. `updateLeaveBalance` is NOT called. `sendResultEmail` notifies the employee of rejection. `leave_requests.status` is set to `REJECTED`. HR is never emailed.

---

## EC-009: Step Functions Polling — Decision Never Arrives

**Scenario:** Manager never clicks the email link (lost email, out of office).

**Behaviour:** The Step Functions `WaitForManagerDecision` state loops indefinitely (or until the state machine maximum execution time). The `approval_tokens.expires_at` field prevents the old token from being used if the manager later finds the email. In practice, the system admin would need to manually cancel the execution or reissue the token. This is a known limitation.

---

## EC-010: Concurrent Submissions (Same Employee)

**Scenario:** Employee submits two leave requests for overlapping dates simultaneously.

**Behaviour:** Each request gets a unique `request_id` (UUID) and is written independently. The balance check in `submitLeaveRequest` reads `remaining` at the time of the request. If both requests are approved, the second approval's `updateLeaveBalance` call may overdraft the balance. This is a known race condition in the current design — mitigation requires DynamoDB conditional writes or a balance lock.
