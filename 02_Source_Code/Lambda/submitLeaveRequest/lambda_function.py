import json
import os
import uuid
import boto3
from datetime import datetime, timezone
from decimal import Decimal

dynamodb = boto3.resource("dynamodb")
sfn_client = boto3.client("stepfunctions")

employees_table = dynamodb.Table(os.environ["EMPLOYEES_TABLE"])
leave_balances_table = dynamodb.Table(os.environ["LEAVE_BALANCES_TABLE"])
leave_requests_table = dynamodb.Table(os.environ["LEAVE_REQUESTS_TABLE"])
state_machine_arn = os.environ["STATE_MACHINE_ARN"]

VALID_LEAVE_TYPES = {"ANNUAL", "SICK"}

CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
}


def error(status_code, message):
    return {
        "statusCode": status_code,
        "headers": CORS_HEADERS,
        "body": json.dumps({"error": message}),
    }


def lambda_handler(event, context):
    # --- Parse body ---
    try:
        body = json.loads(event.get("body") or "{}")
    except (json.JSONDecodeError, TypeError):
        return error(400, "Invalid JSON body")

    employee_id = body.get("employee_id", "").strip()
    leave_type = body.get("leave_type", "").strip().upper()
    start_date = body.get("start_date", "").strip()
    end_date = body.get("end_date", "").strip()
    days = body.get("days")
    reason = body.get("reason", "").strip()

    # --- Field validation ---
    if not all([employee_id, leave_type, start_date, end_date, days, reason]):
        return error(400, "Missing required fields: employee_id, leave_type, start_date, end_date, days, reason")

    if leave_type not in VALID_LEAVE_TYPES:
        return error(400, f"Invalid leave_type. Must be one of: {', '.join(VALID_LEAVE_TYPES)}")

    try:
        days = int(days)
        if days <= 0:
            raise ValueError
    except (ValueError, TypeError):
        return error(400, "days must be a positive integer")

    if start_date > end_date:
        return error(400, "start_date must be on or before end_date")

    # --- Validate employee exists ---
    emp_response = employees_table.get_item(Key={"employee_id": employee_id})
    employee = emp_response.get("Item")
    if not employee:
        return error(404, f"Employee not found: {employee_id}")

    manager_id = employee.get("manager_id", "")
    manager_email = employee.get("manager_email", "")
    employee_name = employee.get("name", employee_id)
    employee_email = employee.get("email", "")

    # --- Check leave balance ---
    bal_response = leave_balances_table.get_item(
        Key={"employee_id": employee_id, "leave_type": leave_type}
    )
    balance = bal_response.get("Item")
    if not balance:
        return error(404, f"No leave balance record found for {employee_id} / {leave_type}")

    remaining = int(balance.get("remaining", 0))
    if remaining < days:
        return error(
            422,
            f"Insufficient leave balance. Requested: {days} days, Available: {remaining} days",
        )

    # --- Create leave request ---
    now_iso = datetime.now(timezone.utc).isoformat()
    request_id = f"REQ-{uuid.uuid4()}"

    leave_requests_table.put_item(
        Item={
            "request_id": request_id,
            "employee_id": employee_id,
            "leave_type": leave_type,
            "start_date": start_date,
            "end_date": end_date,
            "days": Decimal(str(days)),
            "reason": reason,
            "status": "PENDING",
            "manager_id": manager_id,
            "manager_decision": None,
            "hr_decision": None,
            "created_at": now_iso,
            "updated_at": now_iso,
        }
    )

    # --- Start Step Functions execution ---
    execution_input = json.dumps({
        "request_id": request_id,
        "employee_id": employee_id,
        "employee_name": employee_name,
        "employee_email": employee_email,
        "manager_id": manager_id,
        "manager_email": manager_email,
        "leave_type": leave_type,
        "start_date": start_date,
        "end_date": end_date,
        "days": days,
        "reason": reason,
    })

    sfn_client.start_execution(
        stateMachineArn=state_machine_arn,
        name=request_id,
        input=execution_input,
    )

    return {
        "statusCode": 200,
        "headers": CORS_HEADERS,
        "body": json.dumps({
            "request_id": request_id,
            "status": "PENDING",
            "message": "Leave request submitted successfully. Your manager will be notified.",
        }),
    }
