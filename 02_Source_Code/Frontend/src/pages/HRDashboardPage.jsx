import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import ApprovalCard from "../components/ApprovalCard";
import { getTeamRequests, hrDecide, ALL_EMPLOYEE_IDS } from "../api";

/**
 * HRDashboardPage — shows escalated leave requests (>3 days, manager approved)
 * that are still awaiting HR sign-off, plus all request history.
 */
export default function HRDashboardPage() {
  const navigate = useNavigate();
  const employeeId = localStorage.getItem("employee_id");

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastRefresh, setLastRefresh] = useState(null);

  const fetchRequests = useCallback(async () => {
    if (!employeeId) { navigate("/"); return; }
    setLoading(true);
    setError("");
    try {
      const data = await getTeamRequests(ALL_EMPLOYEE_IDS);
      setRequests(data);
      setLastRefresh(new Date());
    } catch (err) {
      setError(err.message || "Failed to load requests.");
    } finally {
      setLoading(false);
    }
  }, [employeeId, navigate]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  async function handleDecide(requestId, decision) {
    await hrDecide(requestId, decision);
    setTimeout(fetchRequests, 1200);
  }

  // HR queue: manager approved, >3 days, no HR decision yet, still PENDING
  const hrQueue = requests.filter(
    (r) =>
      (r.manager_decision === "APPROVED" || r.manager_decision === "APPROVE") &&
      Number(r.days) > 3 &&
      !r.hr_decision &&
      (r.status === "PENDING" || r.status === "SUBMITTED")
  );

  // All other requests that have some resolution
  const resolvedRequests = requests.filter(
    (r) => r.hr_decision || r.status === "APPROVED" || r.status === "REJECTED"
  );

  // Requests pending manager (not yet at HR stage)
  const awaitingManager = requests.filter(
    (r) => !r.manager_decision && (r.status === "PENDING" || r.status === "SUBMITTED")
  );

  return (
    <>
      <Navbar employeeId={employeeId} />
      <div className="page">
        <div className="container container--wide">

          {/* Page Header */}
          <div className="page-header">
            <h1>HR Dashboard</h1>
            <p>
              Review escalated leave requests requiring HR approval (longer than 3 days).
              {lastRefresh && (
                <span style={{ marginLeft: 8, fontSize: "0.78rem" }}>
                  Last updated: {lastRefresh.toLocaleTimeString()}
                </span>
              )}
            </p>
          </div>

          {/* Stats bar */}
          <div className="stats-bar">
            <div className="stat-item">
              <span className="stat-value stat-value--warning">{hrQueue.length}</span>
              <span className="stat-label">Awaiting HR Decision</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{awaitingManager.length}</span>
              <span className="stat-label">Awaiting Manager</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{resolvedRequests.length}</span>
              <span className="stat-label">Resolved</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{requests.length}</span>
              <span className="stat-label">Total</span>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={fetchRequests} disabled={loading}>
              ↻ Refresh
            </button>
          </div>

          {/* Error */}
          {error && <div className="alert alert-error">{error}</div>}

          {/* Loading */}
          {loading ? (
            <div className="loading-state">
              <span className="spinner spinner--large" />
              <p>Loading HR queue…</p>
            </div>
          ) : (
            <>
              {/* HR Action Queue */}
              <div className="section-title" style={{ marginTop: 32 }}>
                🔔 Awaiting HR Approval
                {hrQueue.length > 0 && (
                  <span className="badge badge-pending" style={{ marginLeft: 8 }}>
                    {hrQueue.length}
                  </span>
                )}
              </div>

              {hrQueue.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">✨</div>
                  <p>No requests currently awaiting HR approval.</p>
                </div>
              ) : (
                <div className="approval-grid">
                  {hrQueue.map((r) => (
                    <ApprovalCard
                      key={r.request_id}
                      request={r}
                      onDecide={handleDecide}
                      mode="hr"
                    />
                  ))}
                </div>
              )}

              {/* Awaiting Manager (informational) */}
              {awaitingManager.length > 0 && (
                <>
                  <div className="section-title" style={{ marginTop: 40 }}>
                    ⏳ Awaiting Manager Decision
                  </div>
                  <div className="approval-grid">
                    {awaitingManager.map((r) => (
                      <ApprovalCard
                        key={r.request_id}
                        request={r}
                        onDecide={() => Promise.resolve()} // HR cannot act here
                        mode="hr"
                      />
                    ))}
                  </div>
                </>
              )}

              {/* Resolved */}
              {resolvedRequests.length > 0 && (
                <>
                  <div className="section-title" style={{ marginTop: 40 }}>
                    📋 Resolved Requests
                  </div>
                  <div className="approval-grid">
                    {resolvedRequests.map((r) => (
                      <ApprovalCard
                        key={r.request_id}
                        request={r}
                        onDecide={handleDecide}
                        mode="hr"
                      />
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
