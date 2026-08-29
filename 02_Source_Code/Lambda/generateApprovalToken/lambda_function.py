import json
import os
import secrets
import time
import boto3

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ["APPROVAL_TOKENS_TABLE"])

# Base URL of the API Gateway endpoint (e.g. https://abc.execute-api.region.amazonaws.com/prod)
API_BASE_URL = os.environ["API_BASE_URL"].rstrip("/")

# Tokens expire after 24 hours
TOKEN_TTL_SECONDS = 86400


def lambda_handler(event, context):
    """
    Input (from Step Functions):
    {
        "request_id": "REQ-...",
        "approver_role": "MANAGER" | "HR",
        "approver_email": "manager@example.com"
    }

    Output (added to Step Functions execution context):
    {
        "token": "...",
        "approve_url": "https://.../leave/approve?token=...&decision=APPROVE",
        "reject_url":  "https://.../leave/approve?token=...&decision=REJECT"
    }
    """
    request_id = event["request_id"]
    approver_role = event["approver_role"]

    # Generate a cryptographically secure token
    token = secrets.token_urlsafe(32)
    expires_at = int(time.time()) + TOKEN_TTL_SECONDS

    # Write token to DynamoDB
    table.put_item(
        Item={
            "token": token,
            "request_id": request_id,
            "approver_role": approver_role,
            "expires_at": expires_at,
        }
    )

    approve_url = f"{API_BASE_URL}/leave/approve?token={token}&decision=APPROVE"
    reject_url = f"{API_BASE_URL}/leave/approve?token={token}&decision=REJECT"

    return {
        "token": token,
        "approve_url": approve_url,
        "reject_url": reject_url,
    }
