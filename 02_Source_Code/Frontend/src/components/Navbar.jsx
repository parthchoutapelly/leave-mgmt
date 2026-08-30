import { NavLink, useNavigate } from "react-router-dom";

/**
 * Navbar — adapts links and role badge based on the logged-in user's role.
 * Roles: "employee" | "manager" | "hr"
 */
export default function Navbar({ employeeId }) {
  const role = localStorage.getItem("employee_role") || "employee";
  const navigate = useNavigate();

  function handleSignOut() {
    localStorage.removeItem("employee_id");
    localStorage.removeItem("employee_role");
    navigate("/");
  }

  const roleMeta = {
    employee: { label: "Employee", cls: "role-badge--employee", home: "/dashboard" },
    manager:  { label: "Manager",  cls: "role-badge--manager",  home: "/manager" },
    hr:       { label: "HR",       cls: "role-badge--hr",       home: "/hr" },
  }[role] || { label: "Employee", cls: "role-badge--employee", home: "/dashboard" };

  return (
    <nav className="navbar">
      <div className="container navbar-inner">
        {/* Brand */}
        <NavLink to={roleMeta.home} className="navbar-brand">
          📅 LeaveMS
        </NavLink>

        {/* Nav links — role-specific */}
        <ul className="navbar-nav">
          {role === "employee" && (
            <>
              <li>
                <NavLink
                  to="/dashboard"
                  className={({ isActive }) => (isActive ? "active" : "")}
                >
                  Dashboard
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/submit"
                  className={({ isActive }) => (isActive ? "active" : "")}
                >
                  Apply Leave
                </NavLink>
              </li>
            </>
          )}

          {role === "manager" && (
            <li>
              <NavLink
                to="/manager"
                className={({ isActive }) => (isActive ? "active" : "")}
              >
                Pending Approvals
              </NavLink>
            </li>
          )}

          {role === "hr" && (
            <li>
              <NavLink
                to="/hr"
                className={({ isActive }) => (isActive ? "active" : "")}
              >
                HR Queue
              </NavLink>
            </li>
          )}
        </ul>

        {/* Right side — identity + sign out */}
        <div className="navbar-right">
          {employeeId && (
            <span className={`role-badge ${roleMeta.cls}`}>
              {roleMeta.label}
            </span>
          )}
          {employeeId && (
            <span className="navbar-id">
              <strong>{employeeId}</strong>
            </span>
          )}
          <button className="btn btn-ghost btn-sm" onClick={handleSignOut}>
            Sign Out
          </button>
        </div>
      </div>
    </nav>
  );
}
