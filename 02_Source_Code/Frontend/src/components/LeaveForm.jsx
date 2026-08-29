import { useState, useEffect } from "react";

/**
 * LeaveForm — validated leave submission form.
 *
 * Props:
 *   employeeId  {string}   Pre-filled employee ID
 *   onSubmit    {function} Called with the form payload on valid submit
 *   loading     {boolean}  Shows spinner on submit button when true
 */
export default function LeaveForm({ employeeId, onSubmit, loading = false }) {
  const [form, setForm] = useState({
    leave_type: "ANNUAL",
    start_date: "",
    end_date: "",
    reason: "",
  });

  const [days, setDays] = useState(0);
  const [errors, setErrors] = useState({});

  // Recalculate days whenever dates change
  useEffect(() => {
    if (form.start_date && form.end_date) {
      const start = new Date(form.start_date);
      const end = new Date(form.end_date);
      const diff = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
      setDays(diff > 0 ? diff : 0);
    } else {
      setDays(0);
    }
  }, [form.start_date, form.end_date]);

  function validate() {
    const errs = {};
    if (!form.start_date) errs.start_date = "Start date is required";
    if (!form.end_date) errs.end_date = "End date is required";
    if (form.start_date && form.end_date && form.start_date > form.end_date)
      errs.end_date = "End date must be on or after start date";
    if (!form.reason.trim()) errs.reason = "Please provide a reason";
    if (days <= 0) errs.days = "Invalid date range";
    return errs;
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    onSubmit({
      employee_id: employeeId,
      leave_type: form.leave_type,
      start_date: form.start_date,
      end_date: form.end_date,
      days,
      reason: form.reason.trim(),
    });
  }

  // Minimum date = today
  const today = new Date().toISOString().split("T")[0];

  return (
    <form onSubmit={handleSubmit} noValidate>
      {/* Leave Type */}
      <div className="form-group">
        <label className="form-label" htmlFor="leave_type">Leave Type</label>
        <select
          id="leave_type"
          name="leave_type"
          className="form-control"
          value={form.leave_type}
          onChange={handleChange}
        >
          <option value="ANNUAL">🏖️  Annual Leave</option>
          <option value="SICK">🏥  Sick Leave</option>
        </select>
      </div>

      {/* Dates */}
      <div className="form-row">
        <div className="form-group">
          <label className="form-label" htmlFor="start_date">Start Date</label>
          <input
            id="start_date"
            name="start_date"
            type="date"
            className="form-control"
            value={form.start_date}
            min={today}
            onChange={handleChange}
          />
          {errors.start_date && (
            <p className="form-hint" style={{ color: "var(--color-danger)" }}>
              {errors.start_date}
            </p>
          )}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="end_date">End Date</label>
          <input
            id="end_date"
            name="end_date"
            type="date"
            className="form-control"
            value={form.end_date}
            min={form.start_date || today}
            onChange={handleChange}
          />
          {errors.end_date && (
            <p className="form-hint" style={{ color: "var(--color-danger)" }}>
              {errors.end_date}
            </p>
          )}
        </div>
      </div>

      {/* Days counter */}
      {days > 0 && (
        <div className="days-counter">
          <span>Duration:</span>
          <span className="days-num">{days}</span>
          <span>working day{days !== 1 ? "s" : ""}</span>
          {days > 3 && (
            <span className="badge badge-pending" style={{ marginLeft: 8 }}>
              HR approval required
            </span>
          )}
        </div>
      )}
      {errors.days && (
        <p className="form-hint" style={{ color: "var(--color-danger)" }}>
          {errors.days}
        </p>
      )}

      {/* Reason */}
      <div className="form-group" style={{ marginTop: 20 }}>
        <label className="form-label" htmlFor="reason">Reason</label>
        <textarea
          id="reason"
          name="reason"
          className="form-control"
          rows={3}
          placeholder="Brief reason for leave…"
          value={form.reason}
          onChange={handleChange}
          style={{ resize: "vertical" }}
        />
        {errors.reason && (
          <p className="form-hint" style={{ color: "var(--color-danger)" }}>
            {errors.reason}
          </p>
        )}
      </div>

      {/* Submit */}
      <button type="submit" className="btn btn-primary" disabled={loading}>
        {loading ? <><span className="spinner" /> Submitting…</> : "Submit Request"}
      </button>
    </form>
  );
}
