/**
 * Google Apps Script backend for the Instagram invitation site.
 *
 * Setup:
 * 1. Create a Google Sheet (or let this script create one).
 * 2. In Apps Script, set SPREADSHEET_ID below to your Sheet ID.
 * 3. Deploy as a Web app: Execute as "Me"; access "Anyone".
 * 4. Copy the /exec URL into config.js on GitHub.
 */

const CONFIG = {
  SPREADSHEET_ID: "1GqgyYiHu3z2V9jHtip3_yNa1OaoyjOHEeMjJijQt21M",
  SHEET_NAME: "Responses",
  NOTIFICATION_EMAIL: "azuredreamsky999@gmail.com",
  SEND_EMAIL_ON_EVERY_SUBMISSION: true
};

const HEADERS = [
  "Timestamp",
  "Acceptance Status",
  "Preferred Date",
  "Selected Time Ranges",
  "Message",
  "Source"
];

function doGet() {
  return ContentService
    .createTextOutput("Invitation response endpoint is running.")
    .setMimeType(ContentService.MimeType.TEXT);
}

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const status = String(data.status || "").trim();
    if (!["Accepted", "Maybe", "Declined"].includes(status)) {
      throw new Error("Invalid acceptance status.");
    }

    const timestamp = data.submittedAt ? new Date(data.submittedAt) : new Date();
    const preferredDate = String(data.preferredDate || "");
    const timeRanges = Array.isArray(data.timeRanges) ? data.timeRanges.join(", ") : "";
    const message = String(data.message || "").slice(0, 1000);
    const source = String(data.source || "");

    const sheet = getResponseSheet_();
    sheet.appendRow([
      timestamp,
      status,
      preferredDate,
      timeRanges,
      message,
      source
    ]);

    if (CONFIG.SEND_EMAIL_ON_EVERY_SUBMISSION && CONFIG.NOTIFICATION_EMAIL) {
      sendNotification_(timestamp, status, preferredDate, timeRanges, message);
    }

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
  const spreadsheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  let sheet = spreadsheet.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) sheet = spreadsheet.insertSheet(CONFIG.SHEET_NAME);

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
  }
  return sheet;
}

function sendNotification_(timestamp, status, preferredDate, timeRanges, message) {
  const subject = "New Instagram invitation response: " + status;
  const body = [
    "A new response has been submitted.",
    "",
    "Status: " + status,
    "Preferred date: " + (preferredDate || "Not provided"),
    "Time ranges: " + (timeRanges || "Not provided"),
    "Message: " + (message || "—"),
    "Submitted: " + timestamp.toLocaleString(),
    "",
    "Open the linked Google Sheet to review all responses."
  ].join("\n");

  MailApp.sendEmail({
    to: CONFIG.NOTIFICATION_EMAIL,
    subject: subject,
    body: body,
    name: "Invitation Response"
  });
}

function jsonResponse_(object) {
  return ContentService
    .createTextOutput(JSON.stringify(object))
    .setMimeType(ContentService.MimeType.JSON);
}

function testSpreadsheet() {
  const sheet = getResponseSheet_();

  sheet.appendRow([
    new Date(),
    "Accepted",
    "2026-12-05",
    "12:00 PM – 2:00 PM",
    "Test submission",
    "Apps Script manual test"
  ]);

  Logger.log("Test row inserted successfully.");
}
