/**
 * LeaveTable — renders a table of leave request history.
 *
 * Props:
 *   requests {Array} — list of leave_request objects
 *   loading  {boolean}
 */
export default function LeaveTable({ requests = [], loading = false }) {
  function statusBadge(status) {
    const cls = {
      PENDING: "badge badge-pending",
      APPROVED: "badge badge-approved",
      REJECTED: "badge badge-rejected",
    }[status] || "badge";
    const icon = { PENDING: "⏳", APPROVED: "✅", REJECTED: "❌" }[status] || "";
    return <span className={cls}>{icon} {status}</span>;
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
            <th>Status</th>
            <th>Applied On</th>
          </tr>
        </thead>
        <tbody>
          {requests.map((r) => (
            <tr key={r.request_id}>
              <td>
                <code style={{ fontSize: "0.75rem", color: "var(--color-primary)" }}>
                  {r.request_id}
                </code>
              </td>
              <td>{r.leave_type}</td>
              <td>{r.start_date}</td>
              <td>{r.end_date}</td>
              <td style={{ fontWeight: 600 }}>{r.days}</td>
              <td>{statusBadge(r.status)}</td>
              <td style={{ color: "var(--color-text-muted)", fontSize: "0.8rem" }}>
                {new Date(r.created_at).toLocaleDateString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
