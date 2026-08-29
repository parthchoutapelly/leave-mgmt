/**
 * Centralised API client for the Leave Management System.
 * All fetch calls go through this module so the base URL is defined in one place.
 *
 * Set VITE_API_BASE_URL in .env to the deployed API Gateway endpoint.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "API_BASE_URL";

/**
 * Internal helper — wraps fetch with JSON handling and error normalisation.
 */
async function request(method, path, body = null) {
  const options = {
    method,
    headers: { "Content-Type": "application/json" },
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, options);

  // processApprovalToken returns HTML — don't try to parse it as JSON
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("text/html")) {
    const html = await res.text();
    return { ok: res.ok, status: res.status, html };
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message = data.error || data.message || `HTTP ${res.status}`;
    throw new Error(message);
  }

  return data;
}

/**
 * Fetch leave balances for an employee.
 * @param {string} employeeId
 * @returns {Promise<Array>} Array of { leave_type, total_quota, used, remaining, carry_forward, year }
 */
export function getLeaveBalance(employeeId) {
  return request("GET", `/leave/balance/${encodeURIComponent(employeeId)}`);
}

/**
 * Fetch leave request history for an employee.
 * @param {string} employeeId
 * @param {number} [limit=20]
 * @returns {Promise<Array>}
 */
export function getLeaveHistory(employeeId, limit = 20) {
  return request(
    "GET",
    `/leave/history/${encodeURIComponent(employeeId)}?limit=${limit}`
  );
}

/**
 * Submit a new leave request.
 * @param {{ employee_id, leave_type, start_date, end_date, days, reason }} payload
 * @returns {Promise<{ request_id, status, message }>}
 */
export function submitLeaveRequest(payload) {
  return request("POST", "/leave/submit", payload);
}
