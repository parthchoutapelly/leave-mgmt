# Smart Leave & Absence Management System

A serverless, enterprise-grade leave and absence management platform built on AWS. Employees apply for leave through an interactive React dashboard; an automated multi-stage approval workflow orchestrated by **AWS Step Functions** routes requests to managers and HR, dispatches email notifications via **Amazon SES**, persists decisions in **Amazon DynamoDB**, and atomically updates leave quotas upon final approval.

---

## Key Features

- **Automated Multi-Stage Workflow:**
  - Leave requests $\le 3$ days require **Manager approval only**.
  - Leave requests $> 3$ days automatically escalate for **HR approval** after manager sign-off.
  - Any rejection halts the process and immediately notifies the employee without consuming leave quota.
- **Dual Approval Channels:**
  - **Email-Based Token Flow:** Secure, short-lived 24-hour tokens embedded in SES emails (`GET /leave/approve?token=...&decision=APPROVE|REJECT`).
  - **Interactive Dashboard Flow:** Dedicated Manager and HR portals for review and direct actioning.
- **Atomic Balance Accounting:** DynamoDB conditional updates ensure quotas (`total_quota`, `used`, `remaining`, `carry_forward`) are only deducted upon final approval.
- **Role-Based React Frontend:** Tailored interfaces for Employees (`EMP001`), Managers (`MGR001`), and HR Officers (`HR001`) with real-time computed status.

---

## Architecture

| Layer | Service / Technology | Role in System |
| :--- | :--- | :--- |
| **Frontend** | React 19, Vite 8, React Router v7 | Responsive web portal with dark navy / indigo design system |
| **API Gateway** | Amazon API Gateway (HTTP API v2) | Low-latency HTTP routing with native CORS preflight handling |
| **Business Logic** | AWS Lambda (Python 3.12 / 3.14) | 12 focused microservices handling validation, tokens, emails, and balances |
| **Workflow** | AWS Step Functions | Standard state machine (`leave_approval_workflow`) managing wait loops & branching |
| **Database** | Amazon DynamoDB | 4 tables: `leave_employees`, `leave_balances`, `leave_requests`, `approval_tokens` |
| **Notifications** | Amazon SES | Transactional HTML approval links and final outcome notifications |

---

## Repository Structure

```
leave-mgmt/
├── README.md                               # Project landing documentation
├── .gitignore                              # Git exclusion rules (secrets, builds, zips)
│
├── 01_Project_Documentation/               # System specifications and architectural design
│   ├── Architecture/architecture.md        # Detailed component architecture and data flows
│   ├── Project_Report/README.md            # Comprehensive project report
│   └── Requirements/
│       ├── api-spec.md                     # Complete API Gateway endpoint specifications
│       ├── balance-logic.md                # Leave quota accounting and carry-over rules
│       └── edge-case-report.md             # Edge cases (insufficient balance, expired tokens, etc.)
│
├── 02_Source_Code/                         # Application source code
│   ├── API_Gateway/
│   │   ├── openapi-spec.yaml               # OpenAPI 3.0 API definition
│   │   └── cors-config.md                  # API-level CORS policy documentation
│   ├── Configuration/
│   │   ├── schema.md                       # DynamoDB primary keys, GSIs, and attributes
│   │   └── seed-data.json                  # Bootstrap records for employees and balances
│   ├── Frontend/                           # React 19 + Vite dashboard application
│   ├── Lambda/                             # 12 Lambda function handlers
│   └── Step_Functions/
│       ├── leave-approval-workflow.asl.json # Amazon States Language (ASL) definition
│       └── state-machine-config.md         # Workflow state definitions and ARN mappings
│
├── 03_AWS_Proof/                           # Verification records and deployment artifacts
├── 04_Testing/                             # Verification suites
│   ├── Execution_Logs/execution-summary.md # End-to-end execution logs
│   ├── Test_Cases/test-cases.md            # 31 comprehensive test scenarios
│   └── Test_Results/test-results.md        # Verification report (100% pass rate)
│
└── 05_Presentation/                        # Slide deck and presentation materials
```

---

## Quick Start (Frontend)

### 1. Prerequisites
- Node.js 18+ and npm

### 2. Run the Development Server
```bash
cd 02_Source_Code/Frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

### 3. Demo Accounts

| Role | Employee ID | Dashboard Route |
| :--- | :--- | :--- |
| **Employee** | `EMP001` | `/dashboard` (Apply via `/apply`) |
| **Manager** | `MGR001` | `/manager` |
| **HR Officer** | `HR001` | `/hr` |

---

## Testing & Validation

All 31 test cases spanning Lambda unit checks, Step Functions integration loops, and edge cases pass:

```bash
cd 02_Source_Code/Frontend
npm run lint    # Verified: 0 errors
npm run build   # Verified: Production bundle compiled
```

For test cases and execution logs, refer to [`04_Testing/Test_Results/test-results.md`](04_Testing/Test_Results/test-results.md).
