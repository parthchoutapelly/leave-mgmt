import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import BalanceCard from "../components/BalanceCard";
import LeaveTable from "../components/LeaveTable";
import { getLeaveBalance, getLeaveHistory } from "../api";

/**
 * DashboardPage — shows leave balances and request history for the logged-in employee.
 */
export default function DashboardPage() {
  const navigate = useNavigate();
  const employeeId = localStorage.getItem("employee_id");

  const [balances, setBalances] = useState([]);
  const [history, setHistory] = useState([]);
  const [balanceLoading, setBalanceLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [balanceError, setBalanceError] = useState("");
  const [historyError, setHistoryError] = useState("");

  const fetchData = useCallback(async () => {
    if (!employeeId) return;

    // Balance
    setBalanceLoading(true);
    setBalanceError("");
    try {
      const data = await getLeaveBalance(employeeId);
      setBalances(Array.isArray(data) ? data : []);
    } catch (err) {
      setBalanceError(err.message);
    } finally {
      setBalanceLoading(false);
    }

    // History
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const data = await getLeaveHistory(employeeId);
      setHistory(Array.isArray(data) ? data : []);
    } catch (err) {
      setHistoryError(err.message);
    } finally {
      setHistoryLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    if (!employeeId) {
      navigate("/");
      return;
    }
    fetchData();

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        fetchData();
      }
    }

    window.addEventListener("focus", fetchData);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("focus", fetchData);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [employeeId, navigate, fetchData]);

  return (
    <>
      <Navbar employeeId={employeeId} />
      <div className="page">
        <div className="container">
          {/* Page Header */}
          <div className="page-header">
            <h1>Dashboard</h1>
            <p>Your leave balances and request history.</p>
          </div>

          {/* Quick actions */}
          <div style={{ marginBottom: 32, display: "flex", gap: 12 }}>
            <button
              className="btn btn-primary"
              onClick={() => navigate("/submit")}
            >
              + Apply for Leave
            </button>
            <button
              className="btn btn-ghost"
              onClick={fetchData}
            >
              ↻ Refresh
            </button>
            <button
              className="btn btn-ghost"
              style={{ marginLeft: "auto" }}
              onClick={() => {
                localStorage.removeItem("employee_id");
                navigate("/");
              }}
            >
              Sign Out
            </button>
          </div>

          {/* Balance Cards */}
          <div className="section-title">Leave Balances</div>

          {balanceLoading ? (
            <div style={{ padding: 24, color: "var(--color-text-muted)" }}>
              <span className="spinner" /> Loading balances…
            </div>
          ) : balanceError ? (
            <div className="alert alert-error">{balanceError}</div>
          ) : (
            <div className="balance-cards">
              {balances.map((b) => (
                <BalanceCard
                  key={b.leave_type}
                  leaveType={b.leave_type}
                  totalQuota={b.total_quota}
                  used={b.used}
                  remaining={b.remaining}
                  carryForward={b.carry_forward}
                  year={b.year}
                />
              ))}
            </div>
          )}

          {/* Leave History */}
          <div className="section-title" style={{ marginTop: 40 }}>
            Leave History
          </div>

          {historyError ? (
            <div className="alert alert-error">{historyError}</div>
          ) : (
            <LeaveTable requests={history} loading={historyLoading} />
          )}
        </div>
      </div>
    </>
  );
}
