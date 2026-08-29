import json
import os
import boto3
from datetime import datetime, timezone

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ["LEAVE_REQUESTS_TABLE"])


def lambda_handler(event, context):
    """
    Input (from Step Functions MarkRequestRejected state):
    { "request_id": "REQ-..." }

    Sets leave_requests.status = "REJECTED" and updates updated_at.
    """
    request_id = event["request_id"]
    now_iso = datetime.now(timezone.utc).isoformat()

    table.update_item(
        Key={"request_id": request_id},
        UpdateExpression="SET #s = :status, updated_at = :u",
        ExpressionAttributeNames={"#s": "status"},
        ExpressionAttributeValues={
            ":status": "REJECTED",
            ":u": now_iso,
        },
    )

    return {"updated": True}
