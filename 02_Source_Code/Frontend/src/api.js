/**
 * Centralised API client for the Leave Management System.
 * All fetch calls go through this module so the base URL is defined in one place.
 *
 * Set VITE_API_BASE_URL in .env to the deployed API Gateway endpoint.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

/**
 * Manager → Team mapping for demo purposes.
 * In a production system this would come from an HR directory API.
 * Format: { manager_id: [employee_id, ...] }
 */
export const MANAGER_TEAM_MAP = {
  MGR001: ["EMP001", "EMP002", "EMP003"],
};

/**
 * HR officers see all employees' requests.
 */
export const ALL_EMPLOYEE_IDS = ["EMP001", "EMP002", "EMP003"];

/**
 * Internal helper — wraps fetch with JSON handling and error normalisation.
 */
async function request(method, path, body = null) {
  const options = {
    method,
    headers: {},
  };

  if (body) {
    options.headers["Content-Type"] = "application/json";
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
 * @param {number} [limit=50]
 * @returns {Promise<Array>}
 */
export function getLeaveHistory(employeeId, limit = 50) {
  return request(
    "GET",
    `/leave/history/${encodeURIComponent(employeeId)}?limit=${limit}`
  );
}

/**
 * Fetch leave history for all employees in a list (for manager/HR views).
 * Returns a flat, deduplicated, sorted array of requests.
 * @param {string[]} employeeIds
 * @returns {Promise<Array>}
 */
export async function getTeamRequests(employeeIds) {
  const results = await Promise.allSettled(
    employeeIds.map((id) => getLeaveHistory(id, 50))
  );

  const allRequests = [];
  for (const result of results) {
    if (result.status === "fulfilled" && Array.isArray(result.value)) {
      allRequests.push(...result.value);
    }
  }

  // Sort by created_at descending
  return allRequests.sort((a, b) => {
    const ta = a.created_at || a.updated_at || "";
    const tb = b.created_at || b.updated_at || "";
    return tb.localeCompare(ta);
  });
}

/**
 * Submit a new leave request.
 * @param {{ employee_id, leave_type, start_date, end_date, days, reason }} payload
 * @returns {Promise<{ request_id, status, message }>}
 */
export function submitLeaveRequest(payload) {
  return request("POST", "/leave/submit", payload);
}

/**
 * Manager records a decision on a leave request.
 * Kicks off (or re-evaluates) the Step Functions workflow.
 * @param {string} requestId
 * @param {"APPROVED"|"REJECTED"} decision
 * @returns {Promise<{ message, request_id, decision, execution_arn }>}
 */
export function managerDecide(requestId, decision) {
  const path = decision === "APPROVED" ? "/manager/approve" : "/manager/reject";
  return request("POST", path, { request_id: requestId, decision });
}

/**
 * HR officer records a decision on an escalated leave request.
 * @param {string} requestId
 * @param {"APPROVED"|"REJECTED"} decision
 * @returns {Promise<{ message, request_id, decision, execution_arn }>}
 */
export function hrDecide(requestId, decision) {
  const path = decision === "APPROVED" ? "/hr/approve" : "/hr/reject";
  return request("POST", path, { request_id: requestId, decision });
}
