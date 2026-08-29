import { NavLink } from "react-router-dom";

export default function Navbar({ employeeId }) {
  return (
    <nav className="navbar">
      <div className="container">
        <span className="navbar-brand">📅 LeaveMS</span>
        <ul className="navbar-nav">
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
        </ul>
        {employeeId && (
          <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>
            ID: <strong style={{ color: "var(--color-primary)" }}>{employeeId}</strong>
          </span>
        )}
      </div>
    </nav>
  );
}
