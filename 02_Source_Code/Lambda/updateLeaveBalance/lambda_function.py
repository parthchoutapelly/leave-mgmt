import json
import os
import boto3
from decimal import Decimal

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ["LEAVE_BALANCES_TABLE"])
requests_table = dynamodb.Table(os.environ["LEAVE_REQUESTS_TABLE"])


def lambda_handler(event, context):
    """
    Input (from Step Functions):
    {
        "request_id": "REQ-...",
        "employee_id": "EMP001",
        "leave_type": "ANNUAL",
        "days": 5
    }

    Output:
    {
        "updated": true,
        "new_remaining": 15
    }
    """
    request_id = event["request_id"]
    employee_id = event["employee_id"]
    leave_type = event["leave_type"]
    days = int(event["days"])

    # --- Fetch current balance ---
    response = table.get_item(
        Key={"employee_id": employee_id, "leave_type": leave_type}
    )
    balance = response.get("Item")

    if not balance:
        raise ValueError(
            f"No balance record found for employee {employee_id} / {leave_type}"
        )

    remaining = int(balance.get("remaining", 0))
    used = int(balance.get("used", 0))

    if remaining < days:
        # Defensive guard — should never reach here as submitLeaveRequest checks upfront
        raise ValueError(
            f"Insufficient balance: remaining={remaining}, requested={days}"
        )

    new_used = used + days
    new_remaining = remaining - days

    # --- Atomic update ---
    table.update_item(
        Key={"employee_id": employee_id, "leave_type": leave_type},
        UpdateExpression="SET #u = :used, remaining = :remaining",
        ExpressionAttributeNames={"#u": "used"},
        ExpressionAttributeValues={
            ":used": Decimal(str(new_used)),
            ":remaining": Decimal(str(new_remaining)),
        },
    )

    # --- Update leave request status to APPROVED ---
    from datetime import datetime, timezone
    now_iso = datetime.now(timezone.utc).isoformat()

    requests_table.update_item(
        Key={"request_id": request_id},
        UpdateExpression="SET #s = :status, updated_at = :u",
        ExpressionAttributeNames={"#s": "status"},
        ExpressionAttributeValues={
            ":status": "APPROVED",
            ":u": now_iso,
        },
    )

    return {
        "updated": True,
        "new_remaining": new_remaining,
    }
