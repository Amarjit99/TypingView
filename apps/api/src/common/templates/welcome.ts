export default function welcome(vars: {
  name?: string;
  username?: string;
  dashboardLink?: string;
}): string {
  const name = vars.name || vars.username || 'there';
  const dashboardLink = vars.dashboardLink || '#';
  const year = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Welcome to TypingMaster AI</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
          <tr>
            <td style="background:linear-gradient(135deg,#6366f1,#a855f7);border-radius:12px 12px 0 0;padding:40px 30px;text-align:center;">
              <div style="font-size:28px;font-weight:700;color:#ffffff;letter-spacing:-0.5px;">&#x2328;&#xFE0F; TypingMaster AI</div>
              <div style="font-size:16px;color:rgba(255,255,255,0.9);margin-top:8px;">Master the Art of Typing</div>
            </td>
          </tr>
          <tr>
            <td style="background-color:#ffffff;padding:40px 30px;border-left:1px solid #e2e8f0;border-right:1px solid #e2e8f0;">
              <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#0f172a;">Welcome to TypingMaster AI!</h1>
              <p style="margin:0 0 24px;font-size:16px;line-height:1.5;color:#475569;">Hi ${escapeHtml(name)},</p>
              <p style="margin:0 0 24px;font-size:16px;line-height:1.5;color:#475569;">We're thrilled to have you on board. TypingMaster AI combines cutting-edge AI coaching with real-time analytics to help you type faster and more accurately than ever before.</p>

              <h2 style="margin:0 0 16px;font-size:18px;font-weight:600;color:#0f172a;">Getting Started</h2>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:16px;">
                <tr>
                  <td width="40" valign="top" style="padding:0 12px 16px 0;">
                    <table role="presentation" width="32" height="32" cellpadding="0" cellspacing="0" style="background-color:#eef2ff;border-radius:50%;">
                      <tr><td align="center" style="font-size:14px;font-weight:700;color:#6366f1;">1</td></tr>
                    </table>
                  </td>
                  <td style="padding-bottom:16px;">
                    <p style="margin:0;font-size:15px;font-weight:600;color:#0f172a;">Take a Typing Test</p>
                    <p style="margin:4px 0 0;font-size:14px;color:#64748b;">Benchmark your current speed and accuracy with our precision typing test.</p>
                  </td>
                </tr>
                <tr>
                  <td width="40" valign="top" style="padding:0 12px 16px 0;">
                    <table role="presentation" width="32" height="32" cellpadding="0" cellspacing="0" style="background-color:#eef2ff;border-radius:50%;">
                      <tr><td align="center" style="font-size:14px;font-weight:700;color:#6366f1;">2</td></tr>
                    </table>
                  </td>
                  <td style="padding-bottom:16px;">
                    <p style="margin:0;font-size:15px;font-weight:600;color:#0f172a;">Try AI Coach</p>
                    <p style="margin:4px 0 0;font-size:14px;color:#64748b;">Get personalized drills and feedback powered by machine learning.</p>
                  </td>
                </tr>
                <tr>
                  <td width="40" valign="top" style="padding:0 12px 0 0;">
                    <table role="presentation" width="32" height="32" cellpadding="0" cellspacing="0" style="background-color:#eef2ff;border-radius:50%;">
                      <tr><td align="center" style="font-size:14px;font-weight:700;color:#6366f1;">3</td></tr>
                    </table>
                  </td>
                  <td>
                    <p style="margin:0;font-size:15px;font-weight:600;color:#0f172a;">Join Multiplayer</p>
                    <p style="margin:4px 0 0;font-size:14px;color:#64748b;">Compete with friends and the global community in real-time typing races.</p>
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding:24px 0 8px;">
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>
                        <td align="center" style="background-color:#6366f1;border-radius:8px;">
                          <a href="${escapeHtml(dashboardLink)}" target="_blank" style="display:inline-block;padding:14px 40px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;background-color:#6366f1;border-radius:8px;">Start Typing</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color:#0f172a;border-radius:0 0 12px 12px;padding:24px 30px;text-align:center;border-left:1px solid #1e293b;border-right:1px solid #1e293b;border-bottom:1px solid #1e293b;">
              <p style="margin:0 0 12px;font-size:13px;color:#94a3b8;">
                <a href="#" style="color:#94a3b8;text-decoration:none;margin:0 8px;">Twitter</a>
                <span style="color:#475569;">|</span>
                <a href="#" style="color:#94a3b8;text-decoration:none;margin:0 8px;">Discord</a>
                <span style="color:#475569;">|</span>
                <a href="#" style="color:#94a3b8;text-decoration:none;margin:0 8px;">GitHub</a>
              </p>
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
