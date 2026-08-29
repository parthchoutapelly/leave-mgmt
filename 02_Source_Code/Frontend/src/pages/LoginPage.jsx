import { useState } from "react";
import { useNavigate } from "react-router-dom";

/**
 * LoginPage — employee enters their employee_id to proceed.
 * Stores the ID in localStorage and redirects to /dashboard.
 */
export default function LoginPage() {
  const [employeeId, setEmployeeId] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  function handleSubmit(e) {
    e.preventDefault();
    const id = employeeId.trim().toUpperCase();
    if (!id) {
      setError("Please enter your Employee ID.");
      return;
    }
    localStorage.setItem("employee_id", id);
    navigate("/dashboard");
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--color-bg)",
        padding: 24,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 420,
        }}
      >
        {/* Logo / Brand */}
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <div style={{ fontSize: "3rem", marginBottom: 8 }}>📅</div>
          <h1
            style={{
              background: "var(--gradient-hero)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              fontSize: "1.8rem",
            }}
          >
            LeaveMS
          </h1>
          <p style={{ marginTop: 4 }}>Smart Leave & Absence Management</p>
        </div>

        {/* Card */}
        <div className="card">
          <h2 style={{ marginBottom: 6 }}>Sign In</h2>
          <p style={{ marginBottom: 24, fontSize: "0.875rem" }}>
            Enter your Employee ID to access the portal.
          </p>

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="employee_id">
                Employee ID
              </label>
              <input
                id="employee_id"
                type="text"
                className="form-control"
                placeholder="e.g. EMP001"
                value={employeeId}
                onChange={(e) => {
                  setEmployeeId(e.target.value);
                  setError("");
                }}
                autoFocus
              />
              {error && (
                <p
                  className="form-hint"
                  style={{ color: "var(--color-danger)", marginTop: 6 }}
                >
                  {error}
                </p>
              )}
              <p className="form-hint">
                Use one of: EMP001, MGR001, HR001 (test accounts)
              </p>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: "100%", justifyContent: "center" }}
            >
              Continue →
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
