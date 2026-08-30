import { useState } from "react";

/**
 * ApprovalCard — displays a single leave request with Approve / Reject actions.
 *
 * Props:
 *   request   {object}   The leave request object from DynamoDB
 *   onDecide  {function} Called with (requestId, "APPROVED"|"REJECTED")
 *   mode      {string}   "manager" | "hr"
 */
export default function ApprovalCard({ request, onDecide, mode = "manager" }) {
  const [loading, setLoading] = useState(false);
  const [decided, setDecided] = useState(false);
  const [decisionMade, setDecisionMade] = useState(null); // "APPROVED" | "REJECTED"
  const [error, setError] = useState("");

  const decisionField = mode === "hr" ? "hr_decision" : "manager_decision";
  const existingDecision = request[decisionField];

  async function handleDecision(decision) {
    setLoading(true);
    setError("");
    try {
      await onDecide(request.request_id, decision);
      setDecisionMade(decision);
      setDecided(true);
    } catch (err) {
      setError(err.message || "Failed to record decision. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const leaveTypeEmoji = request.leave_type === "ANNUAL" ? "🏖️" : "🏥";
  const daysLabel = `${request.days} day${request.days !== 1 ? "s" : ""}`;
  const needsHR = Number(request.days) > 3;

  // Final display state
  const displayDecision = decisionMade || existingDecision;
  const isApproved = displayDecision === "APPROVED" || displayDecision === "APPROVE";

  return (
    <div className={`approval-card ${displayDecision ? `approval-card--${isApproved ? "approved" : "rejected"}` : ""}`}>
      {/* Header row */}
      <div className="approval-card__header">
        <div className="approval-card__meta">
          <span className="approval-card__emp-id">{request.employee_id}</span>
          <span className="approval-card__type">
            {leaveTypeEmoji} {request.leave_type}
          </span>
          {needsHR && (
            <span className="badge badge-pending" style={{ fontSize: "0.65rem" }}>
              HR required
            </span>
          )}
        </div>
        <div>
          {displayDecision ? (
            <span
              className={`badge ${
                isApproved ? "badge-approved" : "badge-rejected"
              }`}
            >
              {isApproved ? "✅ APPROVED" : "❌ REJECTED"}
            </span>
          ) : (
            <span className="badge badge-pending">⏳ PENDING</span>
          )}
        </div>
      </div>

      {/* Details grid */}
      <div className="approval-card__details">
        <div className="approval-card__detail-item">
          <span className="approval-card__detail-label">Request ID</span>
          <code className="approval-card__req-id">{request.request_id}</code>
        </div>
        <div className="approval-card__detail-item">
          <span className="approval-card__detail-label">Duration</span>
          <strong>{daysLabel}</strong>
        </div>
        <div className="approval-card__detail-item">
          <span className="approval-card__detail-label">From</span>
          <span>{request.start_date}</span>
        </div>
        <div className="approval-card__detail-item">
          <span className="approval-card__detail-label">To</span>
          <span>{request.end_date}</span>
        </div>
      </div>

      {/* Reason */}
      {request.reason && (
        <div className="approval-card__reason">
          <span className="approval-card__detail-label">Reason</span>
          <p>{request.reason}</p>
        </div>
      )}

      {/* Prior decision context for HR view */}
      {mode === "hr" && request.manager_decision && (
        <div className="approval-card__prior">
          <span className="approval-card__detail-label">Manager Decision</span>
          <span className={`badge ${request.manager_decision === "APPROVED" || request.manager_decision === "APPROVE" ? "badge-approved" : "badge-rejected"}`}>
            {request.manager_decision}
          </span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="alert alert-error" style={{ marginTop: 12 }}>
          ❌ {error}
        </div>
      )}

      {/* Actions */}
      {!decided && !existingDecision ? (
        <div className="approval-card__actions">
          <button
            id={`approve-${request.request_id}`}
            className="btn btn-approve"
            disabled={loading}
            onClick={() => handleDecision("APPROVED")}
          >
            {loading ? <span className="spinner" /> : "✓"} Approve
          </button>
          <button
            id={`reject-${request.request_id}`}
            className="btn btn-reject"
            disabled={loading}
            onClick={() => handleDecision("REJECTED")}
          >
            {loading ? <span className="spinner" /> : "✕"} Reject
          </button>
        </div>
      ) : (
        <div className="approval-card__decided">
          {isApproved ? (
            <span className="approval-card__decided-text approval-card__decided-text--approved">
              ✅ You approved this request
            </span>
          ) : (
            <span className="approval-card__decided-text approval-card__decided-text--rejected">
              ❌ You rejected this request
            </span>
          )}
        </div>
      )}
    </div>
  );
}
