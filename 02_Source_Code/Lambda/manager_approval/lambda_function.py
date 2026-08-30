import json
import os
from datetime import datetime, timezone
import boto3

dynamodb = boto3.resource("dynamodb")
REQUESTS_TABLE = os.environ.get("LEAVE_REQUESTS_TABLE", "leave_requests")
requests_table = dynamodb.Table(REQUESTS_TABLE)

CORS_HEADERS = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Access-Control-Allow-Methods": "POST,OPTIONS",
}


def response(status_code, body):
    return {
        "statusCode": status_code,
        "headers": CORS_HEADERS,
        "body": json.dumps(body),
    }


def lambda_handler(event, context):
    try:
        body = event.get("body", event)
        if isinstance(body, str):
            body = json.loads(body)

        request_id = (body.get("request_id") or "").strip()
        raw_decision = (body.get("decision") or "").strip().upper()

        if not request_id:
            return response(400, {"message": "request_id is required"})

        # Normalize decision: accept APPROVED or APPROVE -> "APPROVE"; REJECTED or REJECT -> "REJECT"
        if raw_decision in ["APPROVED", "APPROVE"]:
            decision = "APPROVE"
        elif raw_decision in ["REJECTED", "REJECT"]:
            decision = "REJECT"
        else:
            return response(
                400,
                {"message": "Decision must be APPROVE or REJECT (or APPROVED/REJECTED)"},
            )

        # Verify the leave request exists
        result = requests_table.get_item(Key={"request_id": request_id})
        request_item = result.get("Item")
        if not request_item:
            return response(404, {"message": f"Leave request not found: {request_id}"})

        # Update manager decision in DynamoDB
        # NOTE: Do NOT start a new Step Functions execution.
        # The existing execution is already running and polls DynamoDB via getLeaveRequestStatus.
        now_iso = datetime.now(timezone.utc).isoformat()
        requests_table.update_item(
            Key={"request_id": request_id},
            UpdateExpression="SET manager_decision = :decision, updated_at = :u",
            ExpressionAttributeValues={
                ":decision": decision,
                ":u": now_iso,
            },
        )

        return response(
            200,
            {
                "message": "Manager decision recorded",
                "request_id": request_id,
                "decision": decision,
            },
        )

    except Exception as e:
        return response(
            500,
            {
                "message": "Internal server error",
                "error": str(e),
            },
        )
