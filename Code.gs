/**
 * Elite PT class sign-up backend (Google Apps Script inside a Google Sheet).
 * Tabs: Schedule (you edit), Signups (fills itself), Interest ("Notify me" list for coming-soon classes).
 * Free. Gmail sends about 100 emails/day on a personal account.
 */
const CFG = {
  SITE_NAME: 'Elite PT Group Fitness',
  PAGE_URL: 'https://voigts99.github.io/elitept-classes/',               // your GitHub Pages URL, e.g. https://you.github.io/elitept-classes/
  NOTIFY_EMAIL: 'rose.voigtsberger@gmail.com', // gets an email for every new booking (blank = off)
  DAYS_AHEAD: 14,
  ADDRESS: '729 Mapleton Ave, Middletown, DE 19709',
  PHONE: '302-449-1417',
  PRICE_NOTE: '$20, pay at class',
};

const SCHEDULE_HEADERS = ['Class', 'Days', 'Time', 'Minutes', 'Capacity', 'Active', 'Skip Dates', 'Description'];
const SIGNUP_HEADERS = ['Timestamp', 'Class ID', 'Date', 'Time', 'Class', 'Name', 'Email', 'Phone', 'Status', 'First Time', 'Token'];
const INTEREST_HEADERS = ['Timestamp', 'Class', 'Name', 'Email'];
const S = {TS: 0, ID: 1, DATE: 2, TIME: 3, CLASS: 4, NAME: 5, EMAIL: 6, PHONE: 7, STATUS: 8, FIRST: 9, TOKEN: 10};

/* ---------- one-time setup: run this once from the editor ---------- */
function setup() {
  const ss = SpreadsheetApp.getActive();
  const sched = sheet_('Schedule', SCHEDULE_HEADERS);
  if (sched.getLastRow() < 2) {
    sched.getRange('C:C').setNumberFormat('@');
    sched.getRange('G:G').setNumberFormat('@');
    const fit = 'Fun, rotating workout with dumbbells, kettlebells, bodyweight and cardio. Changes every week. All levels, modifications for every movement.';
    sched.getRange(2, 1, 4, SCHEDULE_HEADERS.length).setValues([
      ['Group Fitness', 'Tue, Thu', '6:30 PM', '', 10, 'Y', '', fit],
      ['Group Fitness', 'Sat', '8:00 AM', '', 10, 'Y', '', fit],
      ['Intro to Fitness', 'Tue', '5:30 PM', '', 10, 'Y', '', 'A slower-paced class that teaches the basics: form, breathing and how to scale. Perfect if you are new or coming back after a break.'],
      ['Mobility', '', '', '', 10, 'Soon', '', 'Stretching, joint care and movement quality to help you move and feel better.'],
    ]);
    sched.getRange('F2:F').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Y', 'N', 'Soon']).build());
    sched.autoResizeColumns(1, 7);
    sched.setColumnWidth(8, 420);
  }
  sheet_('Signups', SIGNUP_HEADERS).getRange('C:D').setNumberFormat('@');
  sheet_('Interest', INTEREST_HEADERS);
  ss.setSpreadsheetTimeZone(Session.getScriptTimeZone());
}

function sheet_(name, headers) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#14245a').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  return sh;
}

/* ---------- web endpoints ---------- */
function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'status') return json_(status_(String(p.tokens || '').split(',').slice(0, 30)));
    return json_(classes_());
  } catch (err) { return json_({ok: false, error: 'Server error. Please try again.'}); }
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ok: false, error: 'Bad request.'}); }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return json_({ok: false, error: 'Busy right now. Please try again.'});
  try {
    if (d.action === 'book') return json_(book_(d));
    if (d.action === 'cancel') return json_(cancel_(String(d.token || '')));
    if (d.action === 'interest') return json_(interest_(d));
    return json_({ok: false, error: 'Unknown action.'});
  } catch (err) {
    console.error(err);
    return json_({ok: false, error: 'Server error. Please try again.'});
  } finally { lock.releaseLock(); }
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- schedule ---------- */
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

function scheduleRows_() {
  const sh = SpreadsheetApp.getActive().getSheetByName('Schedule');
  const v = sh.getDataRange().getValues().slice(1);
  const tz = Session.getScriptTimeZone();
  return v.filter(r => r[0]).map(r => ({
    cls: String(r[0]).trim(),
    days: String(r[1]).toLowerCase().split(/[^a-z]+/).map(x => DAYS.indexOf(x.slice(0, 3))).filter(i => i >= 0),
    time: parseTime_(r[2], tz),
    minutes: Number(r[3]) || 0,
    capacity: Number(r[4]) || 10,
    active: String(r[5]).trim().toLowerCase(),
    skip: parseSkips_(r[6], tz),
    desc: String(r[7] || '').trim(),
  }));
}

function parseTime_(v, tz) {
  if (v instanceof Date) return Utilities.formatDate(v, tz, 'HH:mm');
  const m = String(v).trim().toLowerCase().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm|a|p)?$/);
  if (!m) return '';
  let h = Number(m[1]); const min = Number(m[2] || 0);
  if (m[3] && m[3][0] === 'p' && h < 12) h += 12;
  if (m[3] && m[3][0] === 'a' && h === 12) h = 0;
  return ('0' + h).slice(-2) + ':' + ('0' + min).slice(-2);
}

function parseSkips_(v, tz) {
  const out = {};
  if (v instanceof Date) { out[Utilities.formatDate(v, tz, 'yyyy-MM-dd')] = 1; return out; }
  String(v || '').split(/[,;\n]+/).forEach(s => {
    s = s.trim(); if (!s) return;
    let d;
    const md = s.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);
    if (md) {
      const now = new Date();
      let y = md[3] ? Number(md[3]) : now.getFullYear();
      if (y < 100) y += 2000;
      d = new Date(y, Number(md[1]) - 1, Number(md[2]));
      if (!md[3] && d < new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)) d.setFullYear(y + 1);
    } else d = new Date(s);
    if (!isNaN(d)) out[Utilities.formatDate(d, tz, 'yyyy-MM-dd')] = 1;
  });
  return out;
}

function upcoming_() {
  const tz = Session.getScriptTimeZone();
  const now = new Date();
  const rows = scheduleRows_().filter(r => r.active === 'y' && r.time && r.days.length);
  const out = [];
  for (let i = 0; i < CFG.DAYS_AHEAD; i++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const ds = Utilities.formatDate(day, tz, 'yyyy-MM-dd');
    rows.forEach(r => {
      if (r.days.indexOf(day.getDay()) < 0 || r.skip[ds]) return;
      const hm = r.time.split(':').map(Number);
      const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hm[0], hm[1]);
      if (start < now) return;
      out.push({id: ds + ' ' + r.time + ' ' + r.cls, cls: r.cls, date: ds, time: r.time, minutes: r.minutes, capacity: r.capacity, desc: r.desc});
    });
  }
  return out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

function signups_() {
  const sh = SpreadsheetApp.getActive().getSheetByName('Signups');
  return {sh, rows: sh.getDataRange().getValues()};
}

function classes_() {
  const list = upcoming_();
  const counts = {};
  signups_().rows.slice(1).forEach(r => {
    const c = counts[r[S.ID]] = counts[r[S.ID]] || {b: 0, w: 0};
    if (r[S.STATUS] === 'Booked') c.b++; else if (r[S.STATUS] === 'Waitlist') c.w++;
  });
  list.forEach(c => { const n = counts[c.id] || {b: 0, w: 0}; c.booked = n.b; c.waitlist = n.w; });
  const soon = scheduleRows_().filter(r => r.active === 'soon').map(r => ({cls: r.cls, desc: r.desc}));
  return {ok: true, classes: list, soon};
}

/* ---------- actions ---------- */
function clean_(s, max) {
  s = String(s || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, max || 100);
  return /^[=+\-@]/.test(s) ? "'" + s : s;   // stop spreadsheet formula injection
}

function book_(d) {
  const name = clean_(d.name, 80), email = clean_(d.email, 120).toLowerCase(), phone = clean_(d.phone, 30);
  if (name.length < 2) return {ok: false, error: 'Please enter your name.'};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return {ok: false, error: 'Please check your email address.'};
  const c = upcoming_().find(x => x.id === d.classId);
  if (!c) return {ok: false, error: 'That class is no longer available. Please refresh.'};

  const {sh, rows} = signups_();
  let booked = 0, waiting = 0;
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (r[S.ID] !== c.id) continue;
    if (String(r[S.EMAIL]).toLowerCase() === email && r[S.STATUS] !== 'Cancelled') {
      return {ok: true, status: r[S.STATUS], token: r[S.TOKEN], position: 0, duplicate: true};
    }
    if (r[S.STATUS] === 'Booked') booked++; else if (r[S.STATUS] === 'Waitlist') waiting++;
  }
  const status = booked < c.capacity ? 'Booked' : 'Waitlist';
  const token = Utilities.getUuid().replace(/-/g, '');
  sh.appendRow([new Date(), c.id, c.date, c.time, c.cls, name, email, phone, status, d.firstTime === 'Y' ? 'Y' : '', token]);
  sendConfirm_(email, name, c, status, token, waiting + 1);
  if (CFG.NOTIFY_EMAIL) {
    MailApp.sendEmail(CFG.NOTIFY_EMAIL, `New ${status === 'Booked' ? 'booking' : 'waitlist'}: ${c.cls} ${pretty_(c)}`,
      `${name} (${email}${phone ? ', ' + phone : ''})${d.firstTime === 'Y' ? ' - FIRST CLASS' : ''}\n${booked + (status === 'Booked' ? 1 : 0)}/${c.capacity} booked.`);
  }
  return {ok: true, status, token, position: status === 'Waitlist' ? waiting + 1 : 0};
}

function cancel_(token) {
  if (!/^[a-f0-9]{32}$/.test(token)) return {ok: false, error: 'Booking not found.'};
  const {sh, rows} = signups_();
  const i = rows.findIndex(r => r[S.TOKEN] === token);
  if (i < 1) return {ok: false, error: 'Booking not found.'};
  const r = rows[i];
  if (r[S.STATUS] === 'Cancelled') return {ok: true};
  const wasBooked = r[S.STATUS] === 'Booked';
  sh.getRange(i + 1, S.STATUS + 1).setValue('Cancelled');
  const c = {cls: r[S.CLASS], date: String(r[S.DATE]), time: String(r[S.TIME])};
  MailApp.sendEmail(r[S.EMAIL], `Cancelled: ${c.cls} ${pretty_(c)}`,
    `Hi ${first_(r[S.NAME])},\n\nYour spot for ${c.cls} on ${pretty_(c)} is cancelled. Hope to see you soon!\n\nBook again: ${CFG.PAGE_URL}\n\n${CFG.SITE_NAME}\n${CFG.PHONE}`);
  if (wasBooked) {
    const j = rows.findIndex((x, k) => k > 0 && x[S.ID] === r[S.ID] && x[S.STATUS] === 'Waitlist');
    if (j > 0) {
      sh.getRange(j + 1, S.STATUS + 1).setValue('Booked');
      const w = rows[j];
      MailApp.sendEmail(w[S.EMAIL], `You're in! ${c.cls} ${pretty_(c)}`,
        `Hi ${first_(w[S.NAME])},\n\nGood news: a spot opened up and you've been moved off the waitlist.\n\n${c.cls}\n${pretty_(c)}\n${CFG.ADDRESS}\n${CFG.PRICE_NOTE}\n\nCan't make it now? Please cancel so the next person can come:\n${cancelLink_(w[S.TOKEN])}\n\n${CFG.SITE_NAME}\n${CFG.PHONE}`);
    }
  }
  return {ok: true};
}

function status_(tokens) {
  const rows = signups_().rows;
  const byToken = {};
  rows.slice(1).forEach(r => { byToken[r[S.TOKEN]] = r; });
  return {ok: true, bookings: tokens.filter(Boolean).map(t => {
    const r = byToken[t];
    return r ? {token: t, classId: r[S.ID], status: r[S.STATUS], cls: r[S.CLASS], date: String(r[S.DATE]), time: String(r[S.TIME])} : {token: t, status: 'Unknown'};
  })};
}

function interest_(d) {
  const email = clean_(d.email, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return {ok: false, error: 'Please check your email address.'};
  sheet_('Interest', INTEREST_HEADERS).appendRow([new Date(), clean_(d.cls, 60), clean_(d.name, 80), email]);
  return {ok: true};
}

/* ---------- email helpers ---------- */
function pretty_(c) {
  const p = c.date.split('-').map(Number);
  const d = new Date(p[0], p[1] - 1, p[2]);
  const t = c.time.split(':').map(Number);
  const h = t[0] % 12 || 12;
  return Utilities.formatDate(d, Session.getScriptTimeZone(), 'EEE, MMM d') + ' at ' + h + ':' + ('0' + t[1]).slice(-2) + (t[0] >= 12 ? ' PM' : ' AM');
}
function first_(n) { return String(n).replace(/^'/, '').split(' ')[0]; }
function cancelLink_(token) { return (CFG.PAGE_URL || '') + '?cancel=' + token; }

function sendConfirm_(email, name, c, status, token, pos) {
  const booked = status === 'Booked';
  const subject = booked ? `You're booked: ${c.cls} ${pretty_(c)}` : `Waitlist #${pos}: ${c.cls} ${pretty_(c)}`;
  const body = booked
    ? `Hi ${first_(name)},\n\nYou're booked!\n\n${c.cls}\n${pretty_(c)}\n${CFG.ADDRESS}\n${CFG.PRICE_NOTE}\n\nBring water and sneakers. Arrive a few minutes early if it's your first class.\n\nCan't make it? Please cancel so someone on the waitlist can come:\n${cancelLink_(token)}\n\nSee you there!\n${CFG.SITE_NAME}\n${CFG.PHONE}`
    : `Hi ${first_(name)},\n\nThat class is full, so you're #${pos} on the waitlist for ${c.cls} on ${pretty_(c)}. If a spot opens up you'll be moved in automatically and we'll email you.\n\nLeave the waitlist:\n${cancelLink_(token)}\n\n${CFG.SITE_NAME}\n${CFG.PHONE}`;
  MailApp.sendEmail(email, subject, body, {name: CFG.SITE_NAME});
}
