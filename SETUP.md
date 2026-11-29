# Elite PT class sign-up: setup checklist (about 15 minutes, $0)

Do part A on a computer, signed in to **rose.voigtsberger@gmail.com** (that account owns the Sheet and sends the emails). Part B is on John's GitHub.

## A. Google Sheet + backend (Rose's Google account)
- [ ] 1. Go to **sheets.new**. Name the sheet **Elite PT Classes** (click "Untitled spreadsheet" top left).
- [ ] 2. Click **Extensions > Apps Script**. A new tab opens.
- [ ] 3. Select everything in the editor and delete it. Open [Code.gs](https://github.com/voigts99/elitept-classes/blob/main/Code.gs), click the **copy** icon (top right of the file), paste it into the editor, and press **Ctrl+S** (Cmd+S on Mac).
- [ ] 4. Click the **gear (Project Settings)** on the left and set **Time zone** to **(GMT-05:00) Eastern Time - New York**. Click the **< >** icon to go back to the editor.
- [ ] 5. In the dropdown at the top (next to "Debug"), choose **setup**, then click **Run**.
  - "Authorization required": click **Review permissions** and pick Rose's account.
  - "Google hasn't verified this app": click **Advanced**, then **Go to (project name) (unsafe)**, then **Allow**. This is normal; it's your own script.
  - Back in the Sheet tab you should now see **Schedule**, **Signups** and **Interest** tabs.
- [ ] 6. In Apps Script click **Deploy > New deployment**. Click the gear next to "Select type" and pick **Web app**.
  - Execute as: **Me**
  - Who has access: **Anyone**
  - Click **Deploy**, then **Copy** the Web app URL (ends in `/exec`). Send it to John.

## B. Connect the page (John's GitHub)
- [ ] 7. On GitHub open **index.html** and click the **pencil** (edit). Press Ctrl+F, find `const API_URL = '';` and paste the URL between the quotes, like `const API_URL = 'https://script.google.com/.../exec';`. Click **Commit changes**.
- [ ] 8. Turn on the website: repo **Settings > Pages**. Under "Build and deployment": Source **Deploy from a branch**, Branch **main**, folder **/ (root)**, click **Save**.
- [ ] 9. Wait 1 to 2 minutes, then open **https://voigts99.github.io/elitept-classes/** on your phone. You should see the real class list, not the "preview" banner.

## C. First test (5 minutes, before inviting anyone)
- [ ] Book a class. The booker gets a confirmation and Rose gets a "New booking" email (check spam the first time and mark "Not spam").
- [ ] The Signups tab gets a new row.
- [ ] Tap the cancel link in the confirmation email. The row's Status becomes Cancelled.
- [ ] Waitlist: in the Schedule tab set one class's Capacity to `1`, book it with two different emails (the second goes on the waitlist), then cancel the first. The waitlisted person is promoted and emailed. Set Capacity back to `10`.

---

## 1 to 2 week test plan
**Who:** 5 to 10 friendly regulars who already come to class. Include at least one iPhone, one Android, and one less techy person. Text them the link with: "Trying a new way to book. Please use it instead of SignUpGenius this week and tell me anything confusing."

**Week 1:** keep SignUpGenius open in parallel so nobody gets lost. **Week 2:** if nothing broke, the page becomes the only link (website button + QR code).

**What to watch (Rose, 2 minutes a day in the Signups tab):**
| Check | Good sign | If not |
|---|---|---|
| Bookings | Rows match who actually shows up | Ask the person what happened |
| Cancels | Status = Cancelled and the spot reopens on the page | Note the class and time |
| Waitlist | Someone is promoted when a spot opens | Note it |
| Emails | Confirmations arrive, not in spam | Ask testers to mark Not spam |
| Email limit | Under about 100 emails a day. Each booking or cancel sends 1 to the client, and each booking 1 to Rose | Plenty for this size. To save emails, blank out `NOTIFY_EMAIL` in Code.gs |

**At the end, ask testers 3 questions:** Was it faster than SignUpGenius? Anything confusing? Would you use it every week?

Add any issues to FEEDBACK.md (or tell Claude) and they get fixed in one batch.

---

## Everyday use (all in the Schedule tab, no redeploy needed)
| Column | What to put |
|---|---|
| Class | Name shown on the page, e.g. `Mobility` |
| Days | `Tue`, or `Tue, Thu` for several days |
| Time | `6:30 PM` |
| Minutes | Optional, default 60 |
| Capacity | `10` |
| Active | `Y` = bookable, `N` = hidden, `Soon` = "Coming soon / Notify me" card |
| Skip Dates | Holidays or days off, e.g. `12/24, 12/31` |
| Description | One or two sentences shown on the class |

- **Launching Mobility:** fill in Days and Time, change Active from `Soon` to `Y`, then email the people in the Interest tab.
- **Link for one class** (website button or QR code): add `?class=Intro%20to%20Fitness` to the page URL.
- **Remove someone by hand:** change their Status in Signups to `Cancelled`. This does not email anyone or promote the waitlist.
- **First Time = Y** in Signups means it's their first class.
- **Changed Code.gs?** In Apps Script: **Deploy > Manage deployments > pencil > Version: New version > Deploy**. The URL stays the same. Editing the Sheet never needs this.
- **Preview without the backend:** open `preview/elite-pt-preview.html`. After editing index.html, run `python3 build_preview.py`.
