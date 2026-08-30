/**
 * LeaveTable — renders a table of leave request history.
 *
 * Props:
 *   requests {Array} — list of leave_request objects
 *   loading  {boolean}
 */
/**
 * Computes the effective UI status for a leave request based on actual decisions.
 */
function getEffectiveStatus(request) {
  const currentStatus = (request.status || "").toUpperCase();
  if (currentStatus === "APPROVED" || currentStatus === "REJECTED") {
    return currentStatus;
  }

  const mgr = (request.manager_decision || "").toUpperCase();
  const hr = (request.hr_decision || "").toUpperCase();

  const isMgrApprove = mgr === "APPROVE" || mgr === "APPROVED";
  const isMgrReject = mgr === "REJECT" || mgr === "REJECTED";
  const isHrApprove = hr === "APPROVE" || hr === "APPROVED";
  const isHrReject = hr === "REJECT" || hr === "REJECTED";

  if (isMgrReject || isHrReject) {
    return "REJECTED";
  }

  const days = Number(request.days || 0);

  if (days > 3 && isMgrApprove && isHrApprove) {
    return "APPROVED";
  }

  if (days <= 3 && isMgrApprove) {
    return "APPROVED";
  }

  return "PENDING";
}

export default function LeaveTable({ requests = [], loading = false }) {
  function statusBadge(status) {
    const normalised = (status || "").toUpperCase();
    const cls = {
      PENDING:   "badge badge-pending",
      SUBMITTED: "badge badge-pending",
      APPROVED:  "badge badge-approved",
      REJECTED:  "badge badge-rejected",
    }[normalised] || "badge";
    const icon = {
      PENDING:   "⏳",
      SUBMITTED: "⏳",
      APPROVED:  "✅",
      REJECTED:  "❌",
    }[normalised] || "";
    const label = normalised === "SUBMITTED" ? "PENDING" : normalised;
    return <span className={cls}>{icon} {label}</span>;
  }

  function decisionBadge(value) {
    if (!value || value === "None") return <span style={{ color: "var(--color-text-muted)", fontSize: "0.75rem" }}>—</span>;
    const isApp = value === "APPROVED" || value === "APPROVE";
    const isRej = value === "REJECTED" || value === "REJECT";
    const cls = isApp ? "badge badge-approved" : isRej ? "badge badge-rejected" : "badge";
    const label = isApp ? "APPROVED" : isRej ? "REJECTED" : value;
    return <span className={cls} style={{ fontSize: "0.65rem" }}>{label}</span>;
  }

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "32px", color: "var(--color-text-muted)" }}>
        <span className="spinner" /> Loading history…
      </div>
    );
  }

  if (!requests.length) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📋</div>
        <p>No leave requests found.</p>
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Request ID</th>
            <th>Type</th>
            <th>From</th>
            <th>To</th>
            <th>Days</th>
            <th>Reason</th>
            <th>Status</th>
            <th>Manager</th>
            <th>HR</th>
            <th>Applied On</th>
          </tr>
        </thead>
        <tbody>
          {requests.map((r) => (
            <tr key={r.request_id}>
              <td>
                <code style={{ fontSize: "0.72rem", color: "var(--color-primary)" }}>
                  {r.request_id}
                </code>
              </td>
              <td>{r.leave_type === "ANNUAL" ? "🏖️ Annual" : "🏥 Sick"}</td>
              <td>{r.start_date}</td>
              <td>{r.end_date}</td>
              <td style={{ fontWeight: 600, textAlign: "center" }}>{r.days}</td>
              <td>
                <span
                  title={r.reason}
                  style={{
                    display: "inline-block",
                    maxWidth: 160,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    fontSize: "0.8rem",
                    color: "var(--color-text-muted)",
                    cursor: "help",
                  }}
                >
                  {r.reason || "—"}
                </span>
              </td>
              <td>{statusBadge(getEffectiveStatus(r))}</td>
              <td>{decisionBadge(r.manager_decision)}</td>
              <td>{decisionBadge(r.hr_decision)}</td>
              <td style={{ color: "var(--color-text-muted)", fontSize: "0.78rem" }}>
                {r.created_at ? new Date(r.created_at).toLocaleDateString() : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
