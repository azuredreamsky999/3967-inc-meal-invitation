# 3967 Inc. — Unclaimed Meal Invitation

A two-page invitation site for GitHub Pages, with Google Apps Script + Google Sheets as the response backend.

## The flow

1. **`index.html` — the unavoidable scroll.** An "unclaimed meal" notice from the CEO of 3967 Inc. Every section must sit mid-screen for about 0.7s before the **Claim my meal** button unlocks, so it can't be skipped by jumping to the bottom. A popup greets the visitor on arrival; its ✕ button runs away from the cursor (or finger) for 6 tries, then gives up. **Show me** always closes it.
2. **`redemption.html` — the input form.** Status, email, date, time ranges and an optional note. The **Not this time** option dodges the cursor/finger indefinitely (it ignores pointer clicks so it never blocks other fields; keyboard users can still Tab to it, and Akito offers a plain "just tell me directly" line every few dodges). Opening it directly redirects to page 1 until the scroll has been completed once (remembered in `localStorage`).

## Theme

The UI is a Project SEKAI fan theme: Akito (orange), Ena (tan) and Mizuki (lilac) deliver the notice as chat bubbles, taunt from the shy ✕ button, and tint the Yes / Maybe / No options. Colours are CSS variables at the bottom of `style.css` (`--akito`, `--ena`, `--mizuki`) and are approximations, so adjust to taste. No official art is used; Project SEKAI is © SEGA / Colorful Palette / Crypton, and this page is unofficial.

## Character art

Chibi slots appear on both pages (chat avatars, hero and closing line-ups, the popup, the answer cards). Add your own art as `assets/akito.png`, `assets/ena.png` and `assets/mizuki.png` and it shows up automatically; until then each slot shows a coloured badge with an icon. See `assets/README.md` for tips and the rights note.

## Background music

A floating **Music** pill plays a built-in, original synthesized J-pop style loop (no audio files needed). It starts when the visitor taps **Show me** on page 1, can be toggled any time, and continues on page 2. To use your own tracks, list them in `MUSIC.page1` (scroll page) and `MUSIC.page2` (form page) in `config.js`, with the files in `assets/music/`. Each page plays its own list in order (a single file loops). An empty list uses the built-in loop for that page: bright and bouncy on page 1, slower and calmer on page 2. Only use audio you have the rights to: publishing a song on a public site distributes it, so commercial Project SEKAI tracks are not safe to host here.

## Files

- `index.html`, `invite.js` — page 1 and its scroll lock / shy-button logic.
- `redemption.html`, `script.js` — page 2 and form submission.
- `style.css` — shared styling.
- `config.js` — the Apps Script endpoint URL.
- `Code.gs` — backend: saves to Sheets, emails the organiser, and emails a confirmation to the invitee.

## Setup

1. **Sheet:** create a Google Sheet, then **Extensions → Apps Script** and paste in `Code.gs`. Set `SPREADSHEET_ID` to the ID between `/d/` and `/edit`.
2. **Deploy:** **Deploy → New deployment → Web app**, Execute as **Me**, access **Anyone**. Authorize, then copy the `/exec` URL.
3. **Connect:** paste the URL into `config.js`.
4. **Publish:** upload all files to the repo root, then **Settings → Pages → Deploy from a branch → `main` / root**.

**Updating from an older version:** after replacing `Code.gs`, use **Deploy → Manage deployments → Edit → New version → Deploy**. The `Responses` header row is upgraded automatically on the next submission (an `Email` column is added at the end; existing rows are untouched). The first send of an email may ask you to re-authorize.

## Email behaviour

- **Organiser:** every submission emails `NOTIFICATION_EMAIL`.
- **Invitee:** `Accepted` and `Maybe` responses get a confirmation email (replies go to the organiser). Turn it off with `SEND_CONFIRMATION_TO_INVITEE: false`. `Declined` never sends one, and email is optional for it.
- No timed reminders are sent; that would need a separate Apps Script trigger.

## Testing

Clear the lock with `localStorage.removeItem("3967_unlocked")` and the popup with `sessionStorage.removeItem("3967_popup")` in the browser console, then reload.

## Notes

- The web app must be deployed with access **Anyone** for the public site to submit. Keep the Sheet itself private.
- `fetch(..., mode: "no-cors")` is used, so the page cannot read the backend's reply. Verify your first test in the Sheet and inbox.
- Text starting with `=`, `+`, `-` or `@` is escaped before it is written to the Sheet, so a response can't inject a formula.
- Everything in this repo is public, including the notification address in `Code.gs`.
