import json
import os
import boto3

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ["LEAVE_REQUESTS_TABLE"])


def lambda_handler(event, context):
    """
    Input (from Step Functions polling CheckManagerDecision / CheckHRDecision):
    { "request_id": "REQ-..." }

    Output:
    {
        "manager_decision": "APPROVE" | "REJECT" | null,
        "hr_decision":      "APPROVE" | "REJECT" | null
    }
    """
    request_id = event["request_id"]

    response = table.get_item(Key={"request_id": request_id})
    item = response.get("Item", {})

    return {
        "manager_decision": item.get("manager_decision"),
        "hr_decision": item.get("hr_decision"),
    }
