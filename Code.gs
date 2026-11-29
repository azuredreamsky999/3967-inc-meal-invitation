/**
 * Google Apps Script backend for the 3967 Inc. meal-invitation site.
 *
 * Deploy as a Web app: Execute as "Me"; access "Anyone".
 * After any edit: Deploy > Manage deployments > Edit > New version > Deploy.
 */

const CONFIG = {
  SPREADSHEET_ID: "1GqgyYiHu3z2V9jHtip3_yNa1OaoyjOHEeMjJijQt21M",
  SHEET_NAME: "Responses",
  NOTIFICATION_EMAIL: "azuredreamsky999@gmail.com",
  SEND_EMAIL_ON_EVERY_SUBMISSION: true,
  SEND_CONFIRMATION_TO_INVITEE: true,
  SENDER_NAME: "CEO, 3967 Inc."
};

// New columns are only ever appended, so rows from older versions stay aligned.
const HEADERS = ["Timestamp", "Acceptance Status", "Preferred Date", "Selected Time Ranges", "Message", "Source", "Email"];
const STATUSES = ["Accepted", "Maybe", "Declined"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function doGet() {
  return ContentService.createTextOutput("Invitation response endpoint is running.").setMimeType(ContentService.MimeType.TEXT);
}

function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const status = clean_(d.status, 20);
    if (STATUSES.indexOf(status) < 0) throw new Error("Invalid acceptance status.");

    const email = clean_(d.email, 120).toLowerCase();
    if ((status !== "Declined" && !email) || (email && !EMAIL_RE.test(email))) throw new Error("A valid email is required.");

    const r = {
      timestamp: new Date(),
      status: status,
      date: clean_(d.preferredDate, 10),
      times: (Array.isArray(d.timeRanges) ? d.timeRanges : []).slice(0, 10).map(function (t) { return clean_(t, 60); }).join(", "),
      message: clean_(d.message, 1000),
      source: clean_(d.source, 300),
      email: email
    };

    if (r.status !== "Declined" && !r.times) throw new Error("At least one time range is required.");

    getResponseSheet_().appendRow([r.timestamp, r.status, r.date, r.times, r.message, r.source, r.email].map(sheetSafe_));

    // The row is saved first; a mail failure must never lose a response.
    if (CONFIG.SEND_EMAIL_ON_EVERY_SUBMISSION && CONFIG.NOTIFICATION_EMAIL) notifyOrganiser_(r);
    if (CONFIG.SEND_CONFIRMATION_TO_INVITEE && r.email && r.status !== "Declined") confirmInvitee_(r);

    return jsonResponse_({ ok: true });
  } catch (error) {
    console.error(error);
    return jsonResponse_({ ok: false, error: String(error.message || error) });
  }
}

function getResponseSheet_() {
  if (!CONFIG.SPREADSHEET_ID || CONFIG.SPREADSHEET_ID.indexOf("PASTE_") === 0) {
    throw new Error("Set SPREADSHEET_ID in Code.gs before deploying.");
  }
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheet = ss.getSheetByName(CONFIG.SHEET_NAME) || ss.insertSheet(CONFIG.SHEET_NAME);

  // Creates the header row, or upgrades an older one (adds the Email column).
  const range = sheet.getRange(1, 1, 1, HEADERS.length);
  if (range.getValues()[0].join("|") !== HEADERS.join("|")) {
    range.setValues([HEADERS]).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function notifyOrganiser_(r) {
  send_({
    to: CONFIG.NOTIFICATION_EMAIL,
    subject: "3967 Inc. meal voucher response: " + r.status,
    body: [
      "A new response has been submitted.", "",
      "Status: " + r.status,
      "Email: " + (r.email || "Not provided"),
      "Preferred date: " + (r.date || "Not provided"),
      "Time ranges: " + (r.times || "Not provided"),
      "Message: " + (r.message || "-"),
      "Submitted: " + r.timestamp.toLocaleString(), "",
      "Open the linked Google Sheet to review all responses."
    ].join("\n"),
    name: "Invitation Response"
  });
}

function confirmInvitee_(r) {
  send_({
    to: r.email,
    replyTo: CONFIG.NOTIFICATION_EMAIL,
    subject: "Your 3967 Inc. meal voucher: we got your response",
    body: [
      "Hi,", "",
      "The CEO of 3967 Inc. has received your response. Your pending meal is officially on the books.", "",
      "Status: " + r.status,
      "Preferred date: " + (r.date || "To be decided"),
      "Time ranges: " + (r.times || "Flexible")
    ].concat(r.message ? ["Your note: " + r.message] : []).concat([
      "", "We'll be in touch to lock in the details. In the meantime, come hungry.", "", "- CEO, 3967 Inc."
    ]).join("\n"),
    name: CONFIG.SENDER_NAME
  });
}

function send_(options) {
  try { MailApp.sendEmail(options); } catch (error) { console.error(error); }
}

function clean_(value, max) {
  return String(value == null ? "" : value).trim().slice(0, max);
}

// Stops "=HYPERLINK(...)"-style text from being run as a formula in the Sheet.
function sheetSafe_(value) {
  return typeof value === "string" && /^[=+\-@]/.test(value) ? "'" + value : value;
}

function jsonResponse_(object) {
  return ContentService.createTextOutput(JSON.stringify(object)).setMimeType(ContentService.MimeType.JSON);
}

function testSpreadsheet() {
  getResponseSheet_().appendRow([new Date(), "Accepted", "2026-12-05", "12:00 PM – 2:00 PM", "Test submission", "Apps Script manual test", "test@example.com"]);
  Logger.log("Test row inserted successfully.");
}
