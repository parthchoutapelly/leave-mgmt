import json
import os
import time
import boto3

dynamodb = boto3.resource("dynamodb")
tokens_table = dynamodb.Table(os.environ["APPROVAL_TOKENS_TABLE"])
requests_table = dynamodb.Table(os.environ["LEAVE_REQUESTS_TABLE"])

VALID_DECISIONS = {"APPROVE", "REJECT"}

CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Content-Type": "text/html",
}


def html_page(title, message, color="#22c55e"):
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{title}</title>
    <style>
        body {{ font-family: sans-serif; display: flex; justify-content: center;
               align-items: center; min-height: 100vh; margin: 0; background: #f9fafb; }}
        .card {{ background: #fff; border-radius: 12px; padding: 40px; max-width: 480px;
                 text-align: center; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }}
        h1 {{ color: {color}; }}
        p {{ color: #6b7280; line-height: 1.6; }}
    </style>
</head>
<body>
    <div class="card">
        <h1>{title}</h1>
        <p>{message}</p>
    </div>
</body>
</html>"""


def lambda_handler(event, context):
    query_params = event.get("queryStringParameters", {}) or {}
    token = query_params.get("token", "").strip()
    decision = query_params.get("decision", "").strip().upper()

    # --- Validate query params ---
    if not token or not decision:
        return {
            "statusCode": 400,
            "headers": CORS_HEADERS,
            "body": html_page("Bad Request", "Missing token or decision parameter.", "#ef4444"),
        }

    if decision not in VALID_DECISIONS:
        return {
            "statusCode": 400,
            "headers": CORS_HEADERS,
            "body": html_page("Bad Request", "decision must be APPROVE or REJECT.", "#ef4444"),
        }

    # --- Fetch token record ---
    token_response = tokens_table.get_item(Key={"token": token})
    token_item = token_response.get("Item")

    if not token_item:
        return {
            "statusCode": 404,
            "headers": CORS_HEADERS,
            "body": html_page("Not Found", "This approval link is invalid or was not found.", "#ef4444"),
        }

    # --- Check expiry ---
    expires_at = int(token_item.get("expires_at", 0))
    if time.time() > expires_at:
        return {
            "statusCode": 410,
            "headers": CORS_HEADERS,
            "body": html_page("Link Expired", "This approval link has expired. Please contact your administrator.", "#f59e0b"),
        }

    request_id = token_item["request_id"]
    approver_role = token_item["approver_role"]  # "MANAGER" or "HR"

    # --- Fetch leave request ---
    req_response = requests_table.get_item(Key={"request_id": request_id})
    leave_request = req_response.get("Item")

    if not leave_request:
        return {
            "statusCode": 404,
            "headers": CORS_HEADERS,
            "body": html_page("Not Found", "Associated leave request not found.", "#ef4444"),
        }

    # --- Check for duplicate decision ---
    decision_field = "manager_decision" if approver_role == "MANAGER" else "hr_decision"
    existing_decision = leave_request.get(decision_field)

    if existing_decision:
        return {
            "statusCode": 409,
            "headers": CORS_HEADERS,
            "body": html_page(
                "Already Recorded",
                f"Your decision has already been recorded as: <strong>{existing_decision}</strong>.",
                "#6366f1",
            ),
        }

    # --- Record the decision ---
    from datetime import datetime, timezone
    now_iso = datetime.now(timezone.utc).isoformat()

    requests_table.update_item(
        Key={"request_id": request_id},
        UpdateExpression=f"SET {decision_field} = :d, updated_at = :u",
        ExpressionAttributeValues={
            ":d": decision,
            ":u": now_iso,
        },
    )

    decision_word = "APPROVED" if decision == "APPROVE" else "REJECTED"
    color = "#22c55e" if decision == "APPROVE" else "#ef4444"

    return {
        "statusCode": 200,
        "headers": CORS_HEADERS,
        "body": html_page(
            f"Decision Recorded",
            f"You have <strong>{decision_word}</strong> leave request <code>{request_id}</code>.<br>"
            "The employee will be notified of the outcome.",
            color,
        ),
    }
