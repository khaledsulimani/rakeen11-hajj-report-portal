import { Resend } from "resend";
import { getActionTeam } from "@/lib/team";

// ── Manager email mapping (keyed by team member id) ─────────────────────────
const MANAGER_EMAILS: Record<string, string> = {
  abdullah: "Afatani2030@gmail.com",
  basim: "Basem.osamah@gmail.com",
  abdulaziz: "sabertoooth@hotmail.com",
  hassan: "Hasan1420aaaa@gmail.com",
  khaled: "Khaled.sul2004@gmail.com",
  faiq: "Phd_faiqfatani@hotmail.com",
  wissal: "Wisal.f.f@hotmail.com",
  amani: "a-wishes@hotmail.com",
  azza: "Z.h.moaminah@gmail.com",
  rawad: "rawadkhayat10@gmail.com",
  alaa: "alaa_000@hotmail.com",
};

export interface TicketEmailDetails {
  referenceNo: string;
  locationName: string;
  categoryName: string;
  pilgrimName?: string | null;
  notes?: string | null;
  imageUrl?: string | null;
  locationSlug: string;
  categorySlug: string;
}

// ── HTML email template ──────────────────────────────────────────────────────
function buildEmailHtml(details: TicketEmailDetails, assignedNames: string): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://rakeen.com";
  const dashboardUrl = `${appUrl}/ar/dashboard`;

  const rowStyle = `padding:10px 0; border-bottom:1px solid #f0ebe0;`;
  const labelStyle = `color:#9a8565; font-size:13px; width:150px; vertical-align:top; padding-top:11px;`;
  const valueStyle = `color:#1a1209; font-size:14px; font-weight:600; padding:10px 0;`;

  const pilgrimRow = details.pilgrimName
    ? `<tr>
        <td style="${labelStyle}">اسم الحاج</td>
        <td style="${valueStyle} ${rowStyle}">${escapeHtml(details.pilgrimName)}</td>
       </tr>`
    : "";

  const notesRow = details.notes
    ? `<tr>
        <td style="${labelStyle}">وصف المشكلة</td>
        <td style="color:#444; font-size:13px; line-height:1.7; ${rowStyle} padding:10px 0;">${escapeHtml(details.notes)}</td>
       </tr>`
    : "";

  const imageBlock = details.imageUrl
    ? `<div style="margin:20px 0 8px;">
         <p style="color:#9a8565; font-size:12px; margin:0 0 8px;">صورة مرفقة:</p>
         <a href="${details.imageUrl}" target="_blank" rel="noopener noreferrer">
           <img src="${details.imageUrl}" alt="صورة مرفقة"
             style="max-width:100%; max-height:220px; border-radius:8px; border:1px solid #e8dfc9; display:block;" />
         </a>
       </div>`
    : "";

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>شكوى جديدة — ${details.referenceNo}</title>
</head>
<body style="margin:0; padding:0; background-color:#f4efe6; font-family: Arial, Tahoma, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4efe6; padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px; width:100%;">

          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg,#987C3E 0%,#7a6330 100%);
                        border-radius:12px 12px 0 0; padding:24px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <img src="${appUrl}/rakeen-11.jpeg"
                         alt="ركين 11"
                         width="180" height="60"
                         style="display:block; width:180px; height:auto; max-height:60px;
                                object-fit:contain; margin-bottom:14px;" />
                    <p style="margin:0; color:rgba(255,255,255,0.75); font-size:12px; letter-spacing:1px;">
                      مركز ضيافة ركين 11
                    </p>
                    <h1 style="margin:6px 0 0; color:#ffffff; font-size:22px; font-weight:700;">
                      شكوى جديدة وردت
                    </h1>
                  </td>
                  <td align="left" style="color:rgba(255,255,255,0.5); font-size:40px; font-weight:100; padding-left:16px;">
                    📋
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Reference badge -->
          <tr>
            <td style="background:#fffdf8; padding:20px 32px 0; border-right:1px solid #e8dfc9; border-left:1px solid #e8dfc9;">
              <div style="background:#f5f0e8; border:2px solid #987C3E; border-radius:10px;
                          padding:14px 20px; display:inline-block; width:100%; box-sizing:border-box;">
                <p style="margin:0; color:#9a8565; font-size:11px; text-transform:uppercase; letter-spacing:1px;">
                  رقم الشكوى
                </p>
                <p style="margin:4px 0 0; color:#987C3E; font-size:28px; font-weight:700;
                           font-family:'Courier New', monospace; letter-spacing:4px;">
                  ${details.referenceNo}
                </p>
              </div>
            </td>
          </tr>

          <!-- Details card -->
          <tr>
            <td style="background:#fffdf8; padding:20px 32px;
                        border-right:1px solid #e8dfc9; border-left:1px solid #e8dfc9;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="${labelStyle}">الموقع</td>
                  <td style="${valueStyle} ${rowStyle}">${escapeHtml(details.locationName)}</td>
                </tr>
                <tr>
                  <td style="${labelStyle}">الفئة</td>
                  <td style="${valueStyle} ${rowStyle}">${escapeHtml(details.categoryName)}</td>
                </tr>
                ${pilgrimRow}
                ${notesRow}
                <tr>
                  <td style="${labelStyle}">المكلفون</td>
                  <td style="color:#987C3E; font-size:13px; font-weight:600; padding:10px 0;">
                    ${escapeHtml(assignedNames)}
                  </td>
                </tr>
              </table>
              ${imageBlock}
            </td>
          </tr>

          <!-- CTA button -->
          <tr>
            <td style="background:#fffdf8; padding:4px 32px 28px;
                        border-right:1px solid #e8dfc9; border-left:1px solid #e8dfc9;">
              <table cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td align="center">
                    <a href="${dashboardUrl}"
                       target="_blank"
                       rel="noopener noreferrer"
                       style="display:inline-block; background:#987C3E; color:#ffffff;
                              font-size:15px; font-weight:700; text-decoration:none;
                              padding:14px 36px; border-radius:10px;
                              letter-spacing:0.5px;">
                      عرض التذكرة في اللوحة ←
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f0ebe0; border-radius:0 0 12px 12px; padding:16px 32px;
                        border:1px solid #e8dfc9; border-top:none;">
              <p style="margin:0; color:#b0a080; font-size:13px; text-align:center;">
                هذا بريد إلكتروني تلقائي من نظام ركين 11 لإدارة شكاوي الحجاج.
                يرجى عدم الرد على هذه الرسالة.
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

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ── Public API ────────────────────────────────────────────────────────────────
/**
 * Sends email notifications to all assigned managers for a newly created ticket.
 * Non-blocking: errors are caught and logged — a failed email never breaks ticket creation.
 */
export async function sendTicketNotification(
  details: TicketEmailDetails
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("[email] RESEND_API_KEY not set — skipping notifications");
    return;
  }

  const team = getActionTeam(details.locationSlug, details.categorySlug);
  const recipients = team
    .map((m) => MANAGER_EMAILS[m.id])
    .filter(Boolean) as string[];

  if (recipients.length === 0) {
    console.warn("[email] No recipients resolved for ticket", details.referenceNo);
    return;
  }

  const assignedNames = team
    .filter((m) => MANAGER_EMAILS[m.id])
    .map((m) => m.full_name_ar)
    .join("، ");

  const isTestMode = process.env.NODE_ENV !== "production";
  const TEST_EMAIL = "khaled.sul2004@gmail.com";

  // In non-production, Resend free tier only allows sending to the account owner's email.
  const toAddresses = isTestMode ? [TEST_EMAIL] : recipients;
  const testBanner = isTestMode
    ? `<div style="background:#fff3cd; border:1px solid #ffc107; border-radius:8px;
                   padding:10px 16px; margin-bottom:16px; font-size:12px; color:#856404; text-align:right;">
         ⚠️ <strong>وضع الاختبار:</strong> هذه الرسالة كانت مخصصة في الأصل لـ: ${escapeHtml(assignedNames)}
       </div>`
    : "";

  const from =
    process.env.RESEND_FROM_EMAIL ?? "ركين 11 <noreply@rakeen11.com>";
  const subject = isTestMode
    ? `[TEST] [ركين 11] شكوى جديدة — ${details.referenceNo} · ${details.categoryName}`
    : `[ركين 11] شكوى جديدة — ${details.referenceNo} · ${details.categoryName}`;
  const html = testBanner + buildEmailHtml(details, assignedNames);

  const resend = new Resend(apiKey);

  const MAX_ATTEMPTS = 3;
  const RETRY_DELAY_MS = 1000;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const { error } = await resend.emails.send({ from, to: toAddresses, subject, html });
      if (error) {
        // Resend returned an API-level error (e.g. invalid address, domain not verified).
        // These are not transient — no point retrying.
        console.error(`[email] Resend API error (attempt ${attempt}/${MAX_ATTEMPTS}):`, error);
        break;
      }
      const logTarget = isTestMode
        ? `TEST → ${TEST_EMAIL} (originally: ${recipients.join(", ")})`
        : recipients.join(", ");
      console.log(`[email] Sent for ${details.referenceNo} → [${logTarget}]`);
      break; // success — exit retry loop
    } catch (err) {
      console.error(`[email] Network/fetch error (attempt ${attempt}/${MAX_ATTEMPTS}):`, err);
      if (attempt < MAX_ATTEMPTS) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      } else {
        console.error(`[email] All ${MAX_ATTEMPTS} attempts failed for ${details.referenceNo}. Giving up.`);
      }
    }
  }
}
