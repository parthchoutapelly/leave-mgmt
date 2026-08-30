# LeaveMS — Smart Leave & Absence Management Frontend

React-based dashboard for the serverless Smart Leave & Absence Management System. Connects to AWS HTTP API Gateway to provide role-based interfaces for employees, managers, and HR officers.

---

## Technology Stack

- **Framework:** React 19 (`react` ^19.2.8, `react-dom` ^19.2.8)
- **Build Tool:** Vite 8 (`vite` ^8.2.2)
- **Routing:** React Router v7 (`react-router-dom` ^7.18.3)
- **Linting:** Oxlint (`oxlint` ^1.79.0)
- **Styling:** Custom CSS design system (Dark navy / indigo theme)

---

## Role-Based Access & Demo Accounts

Authentication uses lightweight localStorage persistence with role inference based on ID prefix:

| Employee ID | Role | Default Route | Available Features |
|-------------|------|---------------|--------------------|
| `EMP001` | Employee | `/dashboard` | View leave balances (Annual/Sick), view request history, submit leave requests (`/apply` or `/submit`) |
| `MGR001` | Manager | `/manager` | View team leave requests, approve or reject pending requests |
| `HR001` | HR | `/hr` | View requests requiring HR sign-off (> 3 days, manager-approved), approve or reject |

---

## Environment Configuration

Create a `.env` file in the `Frontend/` directory (see `.env.example`):

```env
VITE_API_BASE_URL=https://332shespke.execute-api.ap-south-1.amazonaws.com
```

---

## Available Scripts

### Install Dependencies
```bash
npm install
```

### Start Development Server
```bash
npm run dev
```
Starts Vite dev server at `http://localhost:5173`.

### Run Linter
```bash
npm run lint
```
Executes Oxlint on all source files.

### Production Build
```bash
npm run build
```
Builds production-ready assets into the `dist/` directory.

---

## Project Structure

```
src/
├── main.jsx                      # React application entry point
├── App.jsx                       # Role-protected route definitions
├── index.css                     # Design system (tokens, components, responsive layout)
├── api.js                        # Centralized API client (fetch wrapper)
├── components/
│   ├── Navbar.jsx                # Role-aware navigation bar
│   ├── BalanceCard.jsx           # Leave quota/used/remaining visual card
│   ├── LeaveTable.jsx            # History table with computed effective status
│   ├── LeaveForm.jsx             # Leave submission form with date validation
│   └── ApprovalCard.jsx          # Manager/HR interactive approval card
└── pages/
    ├── LoginPage.jsx             # ID-based sign-in & role routing
    ├── DashboardPage.jsx         # Employee balance & request overview
    ├── SubmitPage.jsx            # Leave application page + balance sidebar
    ├── ManagerDashboardPage.jsx  # Manager approval queue & history
    └── HRDashboardPage.jsx       # HR escalation queue & history
```
