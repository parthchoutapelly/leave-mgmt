import json
import os
import boto3
from boto3.dynamodb.conditions import Key
from decimal import Decimal

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ["LEAVE_REQUESTS_TABLE"])

# GSI name must match what was created in AWS
GSI_NAME = "employee_id-created_at-index"

CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
}


def decimal_default(obj):
    """JSON serialiser for DynamoDB Decimal types."""
    if isinstance(obj, Decimal):
        return int(obj) if obj % 1 == 0 else float(obj)
    raise TypeError


def lambda_handler(event, context):
    path_params = event.get("pathParameters", {}) or {}
    employee_id = path_params.get("employee_id")

    if not employee_id:
        return {
            "statusCode": 400,
            "headers": CORS_HEADERS,
            "body": json.dumps({"error": "employee_id is required"}),
        }

    query_params = event.get("queryStringParameters", {}) or {}
    limit = int(query_params.get("limit", 20))

    response = table.query(
        IndexName=GSI_NAME,
        KeyConditionExpression=Key("employee_id").eq(employee_id),
        ScanIndexForward=False,   # descending by created_at
        Limit=limit,
    )

    items = response.get("Items", [])

    return {
        "statusCode": 200,
        "headers": CORS_HEADERS,
        "body": json.dumps(items, default=decimal_default),
    }
