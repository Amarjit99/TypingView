export default function weeklyReport(vars: {
  name?: string;
  username?: string;
  sessions: number;
  totalTime: string;
  avgWpm: number;
  accuracy: number;
  improvement: string;
  topAchievement?: string;
  reportLink?: string;
}): string {
  const name = vars.name || vars.username || 'there';
  const sessions = vars.sessions || 0;
  const totalTime = vars.totalTime || '0m';
  const avgWpm = vars.avgWpm || 0;
  const accuracy = vars.accuracy || 0;
  const improvement = vars.improvement || 'No change';
  const topAchievement = vars.topAchievement;
  const reportLink = vars.reportLink || '#';
  const year = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Your Weekly Typing Report</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
          <tr>
            <td style="background:linear-gradient(135deg,#6366f1,#a855f7);border-radius:12px 12px 0 0;padding:40px 30px;text-align:center;">
              <div style="font-size:28px;font-weight:700;color:#ffffff;letter-spacing:-0.5px;">&#x1F4CA; Weekly Progress Report</div>
              <div style="font-size:14px;color:rgba(255,255,255,0.9);margin-top:8px;">Your typing performance over the past week</div>
            </td>
          </tr>
          <tr>
            <td style="background-color:#ffffff;padding:40px 30px;border-left:1px solid #e2e8f0;border-right:1px solid #e2e8f0;">
              <p style="margin:0 0 24px;font-size:16px;line-height:1.5;color:#475569;">Hi ${escapeHtml(name)},</p>
              <p style="margin:0 0 24px;font-size:16px;line-height:1.5;color:#475569;">
                Here's a summary of your typing activity this week. Great job staying consistent!
              </p>

              <!-- Stats Grid -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
                <tr>
                  <td width="50%" style="padding:12px 8px 12px 0;vertical-align:top;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;">
                      <tr>
                        <td align="center" style="padding:16px;">
                          <div style="font-size:28px;font-weight:700;color:#6366f1;">${sessions}</div>
                          <div style="font-size:13px;color:#64748b;">Sessions</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td width="50%" style="padding:12px 0 12px 8px;vertical-align:top;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;">
                      <tr>
                        <td align="center" style="padding:16px;">
                          <div style="font-size:28px;font-weight:700;color:#6366f1;">${escapeHtml(totalTime)}</div>
                          <div style="font-size:13px;color:#64748b;">Total Time</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td width="50%" style="padding:0 8px 0 0;vertical-align:top;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;">
                      <tr>
                        <td align="center" style="padding:16px;">
                          <div style="font-size:28px;font-weight:700;color:#6366f1;">${avgWpm}</div>
                          <div style="font-size:13px;color:#64748b;">Avg WPM</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td width="50%" style="padding:0 0 0 8px;vertical-align:top;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;">
                      <tr>
                        <td align="center" style="padding:16px;">
                          <div style="font-size:28px;font-weight:700;color:#6366f1;">${accuracy}%</div>
                          <div style="font-size:13px;color:#64748b;">Accuracy</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Improvement -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,#eef2ff,#f5f3ff);border-radius:8px;border:1px solid #c7d2fe;margin-bottom:24px;">
                <tr>
                  <td style="padding:16px 20px;">
                    <div style="font-size:14px;font-weight:600;color:#0f172a;">&#x1F4C8; Improvement vs. Last Week</div>
                    <div style="font-size:18px;font-weight:700;color:#6366f1;margin-top:4px;">${escapeHtml(improvement)}</div>
                  </td>
                </tr>
              </table>

              <!-- Top Achievement -->
              ${topAchievement ? `
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#fefce8;border-radius:8px;border:1px solid #fde68a;margin-bottom:24px;">
                <tr>
                  <td style="padding:16px 20px;">
                    <div style="font-size:14px;font-weight:600;color:#854d0e;">&#x1F3C6; Top Achievement of the Week</div>
                    <div style="font-size:16px;color:#0f172a;margin-top:4px;">${escapeHtml(topAchievement)}</div>
                  </td>
                </tr>
              </table>
              ` : ''}

              <!-- CTA -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding:8px 0;">
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>
                        <td align="center" style="background-color:#6366f1;border-radius:8px;">
                          <a href="${escapeHtml(reportLink)}" target="_blank" style="display:inline-block;padding:14px 40px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;background-color:#6366f1;border-radius:8px;">View Full Report</a>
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
