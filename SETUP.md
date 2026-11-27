# Elite PT class sign-up: setup (about 15 minutes, $0)

## 1. Google Sheet + backend (8 min)
1. Signed in to the Google account that should send the emails, create a new Google Sheet called "Elite PT Classes".
2. Go to **Extensions > Apps Script**. Delete what's there, paste all of `Code.gs`, and save.
3. Go to **Project Settings (gear)** and set the time zone to **(GMT-05:00) Eastern Time - New York**.
4. Back in the editor, pick `setup` in the function dropdown and press **Run**. Approve the permissions. This creates the Schedule, Signups and Interest tabs, filled with the current flyer schedule.
5. Press **Deploy > New deployment > Web app**. Execute as: **Me**. Who has access: **Anyone**. Deploy and copy the URL ending in `/exec`.

## 2. The page (5 min)
1. Open `index.html`, paste the `/exec` URL into `const API_URL = '';` near the bottom.
2. Upload `index.html` and the `img/` folder to a **public** GitHub repo, then turn on **Settings > Pages > Deploy from branch (main, root)**.
3. Your page lives at `https://<your-username>.github.io/<repo>/`.

## 3. Connect them (2 min)
1. In `Code.gs`, set `PAGE_URL` to the page address (this powers the cancel links in emails). Optional: set `NOTIFY_EMAIL` to get an email for each booking.
2. **Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy.** The URL stays the same.

## 4. Test like a new client
Book a class on your phone, check the email (and the spam folder), cancel from the email link, fill a class to try the waitlist.

---

## Everyday use (all in the Schedule tab)
| Column | What to put |
|---|---|
| Class | Name shown on the page, e.g. `Mobility` |
| Days | `Tue`, or `Tue, Thu` for several days |
| Time | `6:30 PM` |
| Minutes | Optional. Shown on the card and used for calendar invites (default 60) |
| Capacity | `10` |
| Active | `Y` = bookable, `N` = hidden, `Soon` = "Coming soon / Notify me" card |
| Skip Dates | Holidays or days off, e.g. `12/24, 12/31` |
| Description | One or two sentences shown under "What's this class?" |

- **Launching Mobility:** fill in Days and Time, change Active from `Soon` to `Y`. Everyone who tapped "Notify me" is in the Interest tab, so email them.
- **Links per class** (for the website or a QR code): add `?class=Intro%20to%20Fitness` to the page URL.
- **Remove someone:** change their Status in Signups to `Cancelled`. They'll drop off the count. (Changing it by hand does not promote the waitlist or send emails; have them cancel from the page when possible.)
- **New column "First Time" = Y** tells you who's coming for their first class.
- **Email limit:** about 100 emails/day on a free Gmail account. Each booking or cancel sends one.
- Changed `Code.gs`? You must deploy a **New version** (step 3.2) for it to take effect. Editing the Sheet needs no redeploy.

## Before going live: personalize
- Rose's bio (search `Physical Therapist &amp; Coach` in index.html) and the FAQ answers were written as a starting point. Edit freely.
- To preview on a phone without hosting, open `preview/elite-pt-preview.html` (photos are built in). After editing index.html, run `python3 build_preview.py` to refresh it.
