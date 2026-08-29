import os
import boto3

ses_client = boto3.client("ses")

SES_SENDER = os.environ["SES_SENDER"]


def lambda_handler(event, context):
    """
    Input (from Step Functions):
    {
        "employee_email": "employee@example.com",
        "employee_name": "Test Employee",
        "request_id": "REQ-...",
        "leave_type": "ANNUAL",
        "start_date": "2026-09-01",
        "end_date": "2026-09-05",
        "days": 5,
        "final_status": "APPROVED" | "REJECTED"
    }

    Output:
    { "message_id": "..." }
    """
    employee_email = event["employee_email"]
    employee_name = event["employee_name"]
    request_id = event["request_id"]
    leave_type = event["leave_type"]
    start_date = event["start_date"]
    end_date = event["end_date"]
    days = event["days"]
    final_status = event["final_status"]  # "APPROVED" or "REJECTED"

    is_approved = final_status == "APPROVED"
    status_word = "Approved" if is_approved else "Rejected"
    color = "#22c55e" if is_approved else "#ef4444"

    subject = f"[Leave Request {status_word}] {leave_type} — {start_date} to {end_date}"

    body_text = (
        f"Dear {employee_name},\n\n"
        f"Your leave request has been {status_word.upper()}.\n\n"
        f"Request ID: {request_id}\n"
        f"Leave Type: {leave_type}\n"
        f"From:       {start_date}\n"
        f"To:         {end_date}\n"
        f"Days:       {days}\n\n"
    )

    if is_approved:
        body_text += "Your leave balance has been updated accordingly.\n"
    else:
        body_text += "Please contact your manager for further information.\n"

    body_html = f"""<!DOCTYPE html>
<html>
<body style="font-family:sans-serif;background:#f9fafb;padding:20px;">
    <div style="max-width:480px;margin:auto;background:#fff;border-radius:12px;
                padding:32px;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
        <h2 style="color:{color};">Leave Request {status_word}</h2>
        <p>Dear {employee_name},</p>
        <p>Your leave request has been <strong style="color:{color};">{status_word.upper()}</strong>.</p>
        <table style="border-collapse:collapse;width:100%;margin:16px 0;">
            <tr><td style="padding:6px;color:#6b7280;">Request ID</td><td style="padding:6px;"><code>{request_id}</code></td></tr>
            <tr><td style="padding:6px;color:#6b7280;">Leave Type</td><td style="padding:6px;">{leave_type}</td></tr>
            <tr><td style="padding:6px;color:#6b7280;">From</td><td style="padding:6px;">{start_date}</td></tr>
            <tr><td style="padding:6px;color:#6b7280;">To</td><td style="padding:6px;">{end_date}</td></tr>
            <tr><td style="padding:6px;color:#6b7280;">Days</td><td style="padding:6px;">{days}</td></tr>
        </table>
        {"<p>Your leave balance has been updated accordingly.</p>" if is_approved
         else "<p>Please contact your manager for further information.</p>"}
    </div>
</body>
</html>"""

    response = ses_client.send_email(
        Source=SES_SENDER,
        Destination={"ToAddresses": [employee_email]},
        Message={
            "Subject": {"Data": subject, "Charset": "UTF-8"},
            "Body": {
                "Text": {"Data": body_text, "Charset": "UTF-8"},
                "Html": {"Data": body_html, "Charset": "UTF-8"},
            },
        },
    )

    return {"message_id": response["MessageId"]}
