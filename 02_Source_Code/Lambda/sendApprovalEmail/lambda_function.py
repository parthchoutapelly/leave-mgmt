import json
import os
import boto3

ses_client = boto3.client("ses")

SES_SENDER = os.environ["SES_SENDER"]


def lambda_handler(event, context):
    """
    Input (from Step Functions — merged state):
    {
        "approver_email": "manager@example.com",
        "approver_role": "MANAGER" | "HR",
        "approve_url": "https://...",
        "reject_url": "https://...",
        "request_id": "REQ-...",
        "employee_name": "Test Employee",
        "leave_type": "ANNUAL",
        "start_date": "2026-09-01",
        "end_date": "2026-09-05",
        "days": 5
    }

    Output:
    { "message_id": "..." }
    """
    approver_email = event["approver_email"]
    approver_role = event["approver_role"]
    approve_url = event["approve_url"]
    reject_url = event["reject_url"]
    request_id = event["request_id"]
    employee_name = event["employee_name"]
    leave_type = event["leave_type"]
    start_date = event["start_date"]
    end_date = event["end_date"]
    days = event["days"]

    subject = f"[Leave Request] {employee_name} — {leave_type} ({days} days)"

    body_text = (
        f"You have a leave approval request as {approver_role}.\n\n"
        f"Employee:   {employee_name}\n"
        f"Leave Type: {leave_type}\n"
        f"From:       {start_date}\n"
        f"To:         {end_date}\n"
        f"Days:       {days}\n"
        f"Request ID: {request_id}\n\n"
        f"Click to APPROVE: {approve_url}\n\n"
        f"Click to REJECT:  {reject_url}\n\n"
        f"These links expire in 24 hours."
    )

    body_html = f"""
    <html>
    <body>
        <p>You have a leave approval request as <strong>{approver_role}</strong>.</p>
        <table>
            <tr><td><strong>Employee</strong></td><td>{employee_name}</td></tr>
            <tr><td><strong>Leave Type</strong></td><td>{leave_type}</td></tr>
            <tr><td><strong>From</strong></td><td>{start_date}</td></tr>
            <tr><td><strong>To</strong></td><td>{end_date}</td></tr>
            <tr><td><strong>Days</strong></td><td>{days}</td></tr>
            <tr><td><strong>Request ID</strong></td><td>{request_id}</td></tr>
        </table>
        <br>
        <a href="{approve_url}" style="background:#22c55e;color:#fff;padding:10px 20px;text-decoration:none;border-radius:5px;">
            &#10003; APPROVE
        </a>
        &nbsp;&nbsp;
        <a href="{reject_url}" style="background:#ef4444;color:#fff;padding:10px 20px;text-decoration:none;border-radius:5px;">
            &#10007; REJECT
        </a>
        <br><br>
        <small>These links expire in 24 hours.</small>
    </body>
    </html>
    """

    response = ses_client.send_email(
        Source=SES_SENDER,
        Destination={"ToAddresses": [approver_email]},
        Message={
            "Subject": {"Data": subject, "Charset": "UTF-8"},
            "Body": {
                "Text": {"Data": body_text, "Charset": "UTF-8"},
                "Html": {"Data": body_html, "Charset": "UTF-8"},
            },
        },
    )

    return {"message_id": response["MessageId"]}
