import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import ApprovalCard from "../components/ApprovalCard";
import { getTeamRequests, managerDecide, MANAGER_TEAM_MAP, ALL_EMPLOYEE_IDS } from "../api";

/**
 * ManagerDashboardPage — shows leave requests for the manager's team.
 *
 * Pending requests (status === "PENDING", no manager decision) are shown
 * in the action queue. All other requests are shown in a history section.
 */
export default function ManagerDashboardPage() {
  const navigate = useNavigate();
  const employeeId = localStorage.getItem("employee_id");

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastRefresh, setLastRefresh] = useState(null);

  // Get team employees from both the hardcoded map AND from manager_id in actual requests
  // We fetch from all known employees and then filter by manager_id
  const teamEmployees = useMemo(
    () => MANAGER_TEAM_MAP[employeeId] || ALL_EMPLOYEE_IDS,
    [employeeId]
  );

  const fetchRequests = useCallback(async () => {
    if (!employeeId) { navigate("/"); return; }
    if (teamEmployees.length === 0) {
      setError("No team members found for this manager account.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await getTeamRequests(teamEmployees);
      setRequests(data);
      setLastRefresh(new Date());
    } catch (err) {
      setError(err.message || "Failed to load requests.");
    } finally {
      setLoading(false);
    }
  }, [employeeId, navigate, teamEmployees]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  async function handleDecide(requestId, decision) {
    await managerDecide(requestId, decision);
    // Refresh after a brief delay to let DynamoDB propagate
    setTimeout(fetchRequests, 1200);
  }

  // Split by manager_id match AND pending state
  const pendingRequests = requests.filter(
    (r) =>
      (r.manager_id === employeeId || !r.manager_id) &&
      (r.status === "PENDING" || r.status === "SUBMITTED") &&
      !r.manager_decision
  );
  const reviewedRequests = requests.filter(
    (r) =>
      (r.manager_id === employeeId || !r.manager_id) &&
      (r.manager_decision || (r.status !== "PENDING" && r.status !== "SUBMITTED"))
  );

  return (
    <>
      <Navbar employeeId={employeeId} />
      <div className="page">
        <div className="container container--wide">

          {/* Page Header */}
          <div className="page-header">
            <h1>Manager Dashboard</h1>
            <p>
              Review and action leave requests from your team.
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
              <span className="stat-value">{teamEmployees.length}</span>
              <span className="stat-label">Team Members</span>
            </div>
            <div className="stat-item">
              <span className="stat-value stat-value--warning">{pendingRequests.length}</span>
              <span className="stat-label">Awaiting Decision</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{requests.length}</span>
              <span className="stat-label">Total Requests</span>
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
              <p>Loading team requests…</p>
            </div>
          ) : (
            <>
              {/* Action Queue */}
              <div className="section-title" style={{ marginTop: 32 }}>
                🔔 Pending Your Decision
                {pendingRequests.length > 0 && (
                  <span className="badge badge-pending" style={{ marginLeft: 8 }}>
                    {pendingRequests.length}
                  </span>
                )}
              </div>

              {pendingRequests.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">🎉</div>
                  <p>No pending requests — you&apos;re all caught up!</p>
                </div>
              ) : (
                <div className="approval-grid">
                  {pendingRequests.map((r) => (
                    <ApprovalCard
                      key={r.request_id}
                      request={r}
                      onDecide={handleDecide}
                      mode="manager"
                    />
                  ))}
                </div>
              )}

              {/* Reviewed Requests */}
              {reviewedRequests.length > 0 && (
                <>
                  <div className="section-title" style={{ marginTop: 40 }}>
                    📋 Review History
                  </div>
                  <div className="approval-grid">
                    {reviewedRequests.map((r) => (
                      <ApprovalCard
                        key={r.request_id}
                        request={r}
                        onDecide={handleDecide}
                        mode="manager"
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
