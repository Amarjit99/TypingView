export default function achievementUnlocked(vars: {
  name?: string;
  username?: string;
  achievementName: string;
  description: string;
  xp: number;
  coins: number;
  link?: string;
}): string {
  const name = vars.name || vars.username || 'there';
  const achievementName = vars.achievementName || 'New Achievement';
  const description = vars.description || '';
  const xp = vars.xp || 0;
  const coins = vars.coins || 0;
  const link = vars.link || '#';
  const year = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Achievement Unlocked!</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
          <tr>
            <td style="background:linear-gradient(135deg,#6366f1,#a855f7);border-radius:12px 12px 0 0;padding:40px 30px;text-align:center;">
              <div style="font-size:48px;margin-bottom:12px;">&#x1F3C6;</div>
              <div style="font-size:20px;font-weight:700;color:#ffffff;letter-spacing:-0.5px;">Congratulations!</div>
              <div style="font-size:14px;color:rgba(255,255,255,0.9);margin-top:4px;">You've unlocked a new achievement</div>
            </td>
          </tr>
          <tr>
            <td style="background-color:#ffffff;padding:40px 30px;border-left:1px solid #e2e8f0;border-right:1px solid #e2e8f0;">
              <p style="margin:0 0 24px;font-size:16px;line-height:1.5;color:#475569;">Hi ${escapeHtml(name)},</p>
              <p style="margin:0 0 24px;font-size:16px;line-height:1.5;color:#475569;">
                Amazing work! You've unlocked a new achievement on TypingMaster AI. Keep up the great typing!
              </p>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,#eef2ff,#f5f3ff);border-radius:12px;border:1px solid #c7d2fe;margin-bottom:24px;">
                <tr>
                  <td align="center" style="padding:32px 24px;">
                    <div style="font-size:40px;margin-bottom:12px;">&#x1F3C5;</div>
                    <h2 style="margin:0 0 8px;font-size:20px;font-weight:700;color:#0f172a;">${escapeHtml(achievementName)}</h2>
                    <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#64748b;">${escapeHtml(description)}</p>
                    <table role="presentation" cellpadding="0" cellspacing="0" align="center">
                      <tr>
                        <td align="center" style="padding:8px 16px;background-color:#6366f1;border-radius:6px;margin:0 4px;">
                          <span style="font-size:14px;font-weight:600;color:#ffffff;">+${xp} XP</span>
                        </td>
                        <td width="8"></td>
                        <td align="center" style="padding:8px 16px;background-color:#f59e0b;border-radius:6px;margin:0 4px;">
                          <span style="font-size:14px;font-weight:600;color:#ffffff;">+${coins} Coins</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding:8px 0;">
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>
                        <td align="center" style="background-color:#6366f1;border-radius:8px;">
                          <a href="${escapeHtml(link)}" target="_blank" style="display:inline-block;padding:14px 40px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;background-color:#6366f1;border-radius:8px;">View Achievement</a>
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
