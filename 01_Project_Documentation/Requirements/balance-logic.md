# Leave Balance Logic

## Leave Types

| Type | Annual Quota | Carry Forward | Notes |
|------|-------------|---------------|-------|
| `ANNUAL` | 20 days | Allowed (stored in `carry_forward`) | General planned leave |
| `SICK` | 10 days | Not carried forward | Medical/health leave |

## Balance Attributes (per employee per leave_type)

| Attribute | Meaning |
|-----------|---------|
| `total_quota` | Starting allocation for the year (20 ANNUAL / 10 SICK) |
| `used` | Days consumed by APPROVED requests this year |
| `remaining` | `total_quota + carry_forward - used` |
| `carry_forward` | Unused ANNUAL days carried from previous year |
| `year` | Calendar year the record applies to |

## Approval Threshold

- Leave requests of **3 days or fewer** require only **Manager approval**.
- Leave requests of **more than 3 days** require **Manager approval first, then HR approval**.

```
days <= 3  →  Manager only
days >  3  →  Manager + HR
```

## Balance Deduction Rules

1. Balance is **only deducted after final approval** (APPROVED status reached in Step Functions).
2. Balance deduction is performed by the `updateLeaveBalance` Lambda.
3. `used` is incremented by `days`.
4. `remaining` is decremented by `days`.
5. If `remaining < days` at submission time, the request is **rejected immediately** by `submitLeaveRequest` with a 422 error — it never enters the approval workflow.

## Validation at Submission

The `submitLeaveRequest` Lambda performs these checks before writing to DynamoDB:

1. `employee_id` exists in `leave_employees` table.
2. `leave_type` is one of `ANNUAL` or `SICK`.
3. `start_date` <= `end_date`.
4. `days` > 0.
5. `leave_balances.remaining` >= `days` for the requested `leave_type`.

If any check fails, the request returns a 400/404/422 error and **no Step Functions execution is started**.

## Token Expiry

Approval tokens in `approval_tokens` expire after **24 hours** (`expires_at = now + 86400 seconds`).
An expired token returns HTTP 410 and the `processApprovalToken` Lambda does not record a decision.
