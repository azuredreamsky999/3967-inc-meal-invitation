# Instagram Invitation Website

A two-page invitation site designed for GitHub Pages, with Google Apps Script + Google Sheets as the response backend.

## Included files

- `index.html` — the long-form invitation landing page (the scroll-through first page).
- `redemption.html` — the second page for acceptance status, date, multiple time ranges, and an optional note.
- `style.css` — shared responsive styling.
- `script.js` — form behavior and submission.
- `config.js` — the Google Apps Script endpoint URL.
- `Code.gs` — Google Apps Script backend; stores responses in Sheets and emails the organiser.

## 1. Create the Google Sheet

1. Create a new Google Sheet in the Google account that will own the response data.
2. Copy the spreadsheet ID from its URL. It is the part between `/d/` and `/edit`.
3. Open **Extensions → Apps Script**.
4. Replace the starter code with the contents of `Code.gs`.
5. In `Code.gs`, replace `PASTE_YOUR_GOOGLE_SHEET_ID_HERE` with the spreadsheet ID.
6. Save the project.

The script creates a `Responses` tab and its header row automatically on the first submission.

## 2. Deploy the backend

1. In Apps Script, choose **Deploy → New deployment**.
2. Select the gear icon / deployment type **Web app**.
3. Set **Execute as** to **Me**.
4. Set **Who has access** to **Anyone**.
5. Deploy and authorize the requested Google Sheets and email permissions.
6. Copy the Web app URL ending in `/exec`.

If you change the Apps Script code later, use **Deploy → Manage deployments → Edit → New version → Deploy** so the live endpoint receives the update.

## 3. Connect the website

1. Open `config.js`.
2. Replace `PASTE_YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE` with the `/exec` URL.
3. Save the file.

The notification email is already configured as `azuredreamsky999@gmail.com` in `Code.gs`.

## 4. Publish on GitHub Pages

1. Create a GitHub repository named `67-inc-meal-invitation` (or another name you prefer).
2. Upload all six project files to the repository root.
3. Open **Settings → Pages**.
4. Under Build and deployment, choose **Deploy from a branch**.
5. Select branch `main` and folder `/ (root)`, then save.
6. Wait for GitHub Pages to publish. Your landing page is `index.html`; the second page is `redemption.html`.

## 5. Test before sharing

1. Open the published site.
2. Scroll through the first page and tap **Continue to your response**.
3. Submit a test response with `Accepted`, `Maybe`, and `Declined` in separate tests.
4. Confirm rows appear in the `Responses` tab.
5. Confirm the organiser receives an email at `azuredreamsky999@gmail.com`.

## Notification behavior

- Every successful form submission triggers an email to `azuredreamsky999@gmail.com`.
- If the person submits again later, the new submission is also recorded and another email is sent. This acts as an update/reminder notification.
- This version does **not** send a timed reminder if nobody responds. A scheduled reminder would need a separate trigger and a defined reminder date/time.

## Important notes

- The Apps Script web app must be deployed with access set to **Anyone** for a public GitHub Pages site to submit responses.
- Do not publish the Google Sheet itself. Keep its sharing restricted to the organiser.
- `fetch(..., mode: "no-cors")` is used because Apps Script web apps do not provide the usual browser CORS flow. The browser cannot inspect the response body, so the page displays a submission confirmation when the request is sent. Verify the first test in the Sheet and inbox.
- The form currently does not collect the invitee's name or email address. Add those fields only if you want to identify who submitted a response.
