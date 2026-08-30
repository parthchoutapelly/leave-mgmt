# DynamoDB Schema

## 1. leave_employees

| Attribute | Type | Description |
|---|---|---|
| employee_id | String | Primary key |
| name | String | Employee name |
| email | String | Employee email |
| role | String | EMPLOYEE / MANAGER / HR |
| manager_id | String | ID of reporting manager |
| manager_email | String | Manager email |
| department | String | Employee department |

### Primary Key
- Partition key: `employee_id`

---

## 2. leave_balances

| Attribute | Type | Description |
|---|---|---|
| employee_id | String | Employee identifier |
| leave_type | String | ANNUAL / SICK |
| total_quota | Number | Total allocated leave |
| used | Number | Leave already consumed |
| remaining | Number | Available leave |
| carry_forward | Number | Carried-forward leave |
| year | Number | Leave year |

### Primary Key
- Partition key: `employee_id`
- Sort key: `leave_type`

---

## 3. leave_requests

| Attribute | Type | Description |
|---|---|---|
| request_id | String | Unique leave request ID |
| employee_id | String | Requesting employee |
| leave_type | String | Type of leave |
| start_date | String | Leave start date |
| end_date | String | Leave end date |
| days | Number | Number of leave days |
| reason | String | Leave reason |
| status | String | PENDING / APPROVED / REJECTED |
| manager_id | String | Assigned manager |
| manager_decision | String | Manager decision |
| hr_decision | String | HR decision when required |
| created_at | String | Request creation timestamp |
| updated_at | String | Last update timestamp |

### Primary Key
- Partition key: `request_id`

### Suggested GSI
- `employee_id` as partition key
- `created_at` as sort key

This supports employee leave-history queries.

---

## 4. approval_tokens

| Attribute | Type | Description |
|---|---|---|
| token | String | Secure approval token |
| request_id | String | Associated leave request |
| approver_role | String | MANAGER / HR |
| decision | String | APPROVE / REJECT |
| expires_at | Number | Token expiration timestamp |

### Primary Key
- Partition key: `token`
