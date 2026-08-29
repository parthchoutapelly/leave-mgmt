import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import LeaveForm from "../components/LeaveForm";
import { submitLeaveRequest, getLeaveBalance } from "../api";

/**
 * SubmitPage — leave request submission form with balance preview.
 */
export default function SubmitPage() {
  const navigate = useNavigate();
  const employeeId = localStorage.getItem("employee_id");

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);  // { request_id, message }
  const [error, setError] = useState("");
  const [balances, setBalances] = useState([]);

  useEffect(() => {
    if (!employeeId) {
      navigate("/");
      return;
    }
    // Load balances for reference display
    getLeaveBalance(employeeId)
      .then((data) => setBalances(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, [employeeId]);

  async function handleSubmit(payload) {
    setLoading(true);
    setError("");
    setSuccess(null);
    try {
      const result = await submitLeaveRequest(payload);
      setSuccess(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Navbar employeeId={employeeId} />
      <div className="page">
        <div className="container">
          {/* Page Header */}
          <div className="page-header">
            <h1>Apply for Leave</h1>
            <p>Fill in the form below. Your manager will receive an email to approve.</p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 32, alignItems: "start" }}>
            {/* Form Column */}
            <div>
              {/* Success */}
              {success && (
                <div className="alert alert-success" style={{ marginBottom: 24 }}>
                  <strong>✅ Request Submitted!</strong>
                  <br />
                  {success.message}
                  <br />
                  <span style={{ fontSize: "0.8rem", opacity: 0.8 }}>
                    ID: {success.request_id}
                  </span>
                  <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                    <button
                      className="btn btn-ghost"
                      style={{ fontSize: "0.8rem", padding: "6px 14px" }}
                      onClick={() => navigate("/dashboard")}
                    >
                      Go to Dashboard
                    </button>
                    <button
                      className="btn btn-ghost"
                      style={{ fontSize: "0.8rem", padding: "6px 14px" }}
                      onClick={() => setSuccess(null)}
                    >
                      Submit Another
                    </button>
                  </div>
                </div>
              )}

              {/* Error */}
              {error && (
                <div className="alert alert-error" style={{ marginBottom: 24 }}>
                  ❌ {error}
                </div>
              )}

              <div className="card" style={{ padding: 28 }}>
                <LeaveForm
                  employeeId={employeeId}
                  onSubmit={handleSubmit}
                  loading={loading}
                />
              </div>
            </div>

            {/* Balance Sidebar */}
            <div>
              <div className="section-title">Your Balances</div>
              {balances.length === 0 ? (
                <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
                  Loading…
                </p>
              ) : (
                balances.map((b) => (
                  <div
                    key={b.leave_type}
                    className="card"
                    style={{ marginBottom: 12 }}
                  >
                    <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", fontWeight: 600 }}>
                      {b.leave_type === "ANNUAL" ? "🏖️" : "🏥"} {b.leave_type}
                    </div>
                    <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--color-primary)", margin: "4px 0" }}>
                      {b.remaining}
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>
                      days remaining of {b.total_quota}
                    </div>
                  </div>
                ))
              )}

              <div className="card" style={{ marginTop: 16, background: "rgba(99,102,241,0.06)" }}>
                <p style={{ fontSize: "0.8rem", lineHeight: 1.7 }}>
                  <strong style={{ color: "var(--color-primary)" }}>ℹ️ Approval process</strong><br />
                  Requests of <strong>3 days or fewer</strong> need manager approval only.
                  Requests of <strong>more than 3 days</strong> also require HR sign-off.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
