export default function resetPassword(vars: {
  name?: string;
  username?: string;
  resetLink: string;
}): string {
  const name = vars.name || vars.username || 'there';
  const link = vars.resetLink || '#';
  const year = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Reset your password</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
          <tr>
            <td style="background:linear-gradient(135deg,#6366f1,#a855f7);border-radius:12px 12px 0 0;padding:40px 30px;text-align:center;">
              <div style="font-size:28px;font-weight:700;color:#ffffff;letter-spacing:-0.5px;">&#x2328;&#xFE0F; TypingMaster AI</div>
            </td>
          </tr>
          <tr>
            <td style="background-color:#ffffff;padding:40px 30px;border-left:1px solid #e2e8f0;border-right:1px solid #e2e8f0;">
              <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#0f172a;">Reset your password</h1>
              <p style="margin:0 0 24px;font-size:16px;line-height:1.5;color:#475569;">Hi ${escapeHtml(name)},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.5;color:#475569;">
                We received a request to reset the password for your TypingMaster AI account. Click the button below to create a new password.
              </p>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding:16px 0 24px;">
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>
                        <td align="center" style="background-color:#6366f1;border-radius:8px;">
                          <a href="${escapeHtml(link)}" target="_blank" style="display:inline-block;padding:14px 40px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;background-color:#6366f1;border-radius:8px;">Reset Password</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#fef2f2;border-radius:8px;border:1px solid #fecaca;margin-bottom:24px;">
                <tr>
                  <td style="padding:16px;">
                    <p style="margin:0;font-size:14px;line-height:1.5;color:#991b1b;">
                      <strong>&#x26A0;&#xFE0F; Security notice:</strong> This password reset link will expire in <strong>1 hour</strong>. If you did not request a password reset, please ignore this email and ensure your account is secure.
                    </p>
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#fefce8;border-radius:8px;border:1px solid #fde68a;margin-bottom:24px;">
                <tr>
                  <td style="padding:16px;">
                    <p style="margin:0;font-size:14px;line-height:1.5;color:#854d0e;">
                      <strong>Didn't request this?</strong> If you did not request a password reset, your account may be compromised. Please contact our support team immediately at <a href="mailto:support@typingmaster.ai" style="color:#6366f1;">support@typingmaster.ai</a>.
                    </p>
                  </td>
                </tr>
              </table>

              <p style="margin:0;font-size:14px;line-height:1.5;color:#64748b;">
                If the button above does not work, copy and paste this URL into your browser:
                <br>
                <a href="${escapeHtml(link)}" style="color:#6366f1;word-break:break-all;font-size:13px;">${escapeHtml(link)}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#0f172a;border-radius:0 0 12px 12px;padding:24px 30px;text-align:center;border-left:1px solid #1e293b;border-right:1px solid #1e293b;border-bottom:1px solid #1e293b;">
              <p style="margin:0;font-size:12px;color:#64748b;">
                &copy; ${year} TypingMaster AI. All rights reserved.
                <br>
                <a href="#" style="color:#6366f1;text-decoration:underline;">Unsubscribe</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function escapeHtml(text: string): string {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
