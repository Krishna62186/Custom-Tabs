// Gmail accounts: every Gmail account signed in on this browser, in Gmail's own order (/u/0, /u/1,
// …). Click one to open its inbox.
//
// Found through Gmail's inbox feed (mail.google.com/mail/u/N/feed/atom), read with the browser's
// own Gmail sign-in: it says which email is signed in at each number. Custom Tabs asks /u/0, /u/1,
// … until a number isn't signed in. No password or token is involved, and the list is kept only
// on this computer ('gacc:list', left out of backups).
import * as store from './store.js';
import { note } from './quiet-errors.js';

const CACHE = 'gacc:list';
const CHECKED = 'gacc:at';  // when the list was last checked, shared by every open tab
const INBOX_CACHE = 'gacc:inbox'; // per-account recent unread emails (excluded from backups by gacc: prefix)
const MAX = 10;             // Google allows at most 10 signed-in accounts
const GAP = 2;              // numbers in a row with nobody signed in before we stop looking
const EVERY = 60 * 1000;    // check at most once a minute (opening many tabs is still one check)
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
let knownAccounts = [];     // kept up to date so synchronous widget settings can list accounts

// In the extension, the background script asks Gmail (js/background.js): a page asking would make
// the browser pop up a Username / Password box for the first number nobody is signed in to.
// Outside the extension (a local preview) there's no background script, so the page asks itself.
// Answers: { index, email } signed in · null nobody here · { error } Gmail couldn't be reached.
async function readSlot(u) {
  if (globalThis.chrome?.runtime?.id && chrome.runtime.sendMessage) {
    try { return await chrome.runtime.sendMessage({ type: 'gmail-slot', u }); } catch { return { error: true }; }
  }
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    // Don't follow a redirect to Google's sign-in page. That is what pops the account
    // chooser in the Chrome menu. A signed-in inbox answers here on its own.
    const r = await fetch(`https://mail.google.com/mail/u/${u}/feed/atom`, { credentials: 'include', redirect: 'manual', cache: 'no-store', signal: ctrl.signal });
    if (r.type === 'opaqueredirect' || !r.ok) return null;
    const xml = await r.text();
    // <title>Gmail - Inbox for name@gmail.com</title>
    const email = ((xml.match(/<title>([^<]*)<\/title>/) || [])[1]?.match(EMAIL) || xml.match(EMAIL) || [])[0];
    return email ? { index: u, email } : null;
  } catch {
    return { error: true };
  } finally {
    clearTimeout(t);
  }
}

/**
 * [{ index, email }] in /u/N order. Looks past a number that doesn't answer (an expired sign-in,
 * an account without Gmail), and stops after GAP empty numbers in a row. Throws when Gmail
 * couldn't be reached, so the last good list is kept instead of being wiped.
 */
export async function fetchGoogleAccounts() {
  const list = [];
  let empty = 0;
  for (let u = 0; u < MAX && empty < GAP; u++) {
    const acc = await readSlot(u);
    if (acc?.error) throw new Error('Gmail couldn’t be reached');
    // Nobody here (or Gmail sent back an account we already have: past the last one).
    if (!acc?.email || list.some((a) => a.email.toLowerCase() === acc.email.toLowerCase())) { empty++; continue; }
    empty = 0;
    list.push({ index: acc.index, email: acc.email });
  }
  knownAccounts = list;
  await store.set({ [CACHE]: list, [CHECKED]: Date.now() });
  return list;
}

/**
 * The account list. fresh: false gives the saved list straight away. Otherwise it's checked,
 * at most once a minute across all tabs, unless force (the Refresh button).
 */
let inFlight = null;
export async function loadGoogleAccounts({ fresh = true, force = false } = {}) {
  const got = await store.get([CACHE, CHECKED]);
  const cached = got[CACHE] || [];
  knownAccounts = cached;
  if (!fresh) return cached;
  if (!force && Date.now() - (got[CHECKED] || 0) < EVERY) return cached; // checked a moment ago
  inFlight ??= fetchGoogleAccounts().finally(() => { inFlight = null; });
  try { return await inFlight; } catch (e) { note('Gmail accounts not readable right now', e); return cached; }
}

function safeGmailLink(raw, u) {
  const fallback = `https://mail.google.com/mail/u/${u}/#inbox`;
  if (!raw) return fallback;
  try {
    const parsed = new URL(raw);
    if (parsed.hostname !== 'mail.google.com') return fallback;
    if (parsed.protocol === 'http:') parsed.protocol = 'https:';
    return parsed.protocol === 'https:' ? parsed.href : fallback;
  } catch {
    return fallback;
  }
}

function parseGmailAtom(xml, u) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) return null;
  const feed = doc.documentElement;
  const titleEl = Array.from(feed.children).find((el) => el.localName === 'title');
  const titleText = titleEl?.textContent || '';
  const email = (titleText.match(EMAIL) || xml.match(EMAIL) || [])[0] || '';
  const countEl = Array.from(feed.children).find((el) => el.localName === 'fullcount');
  const parsedCount = Number.parseInt(countEl?.textContent || '', 10);
  const entries = Array.from(feed.children).filter((el) => el.localName === 'entry');
  const items = entries.map((entry) => {
    const child = (name) => Array.from(entry.children).find((el) => el.localName === name);
    const author = child('author');
    const authorChild = (name) => (author ? Array.from(author.children).find((el) => el.localName === name)?.textContent?.trim() || '' : '');
    const linkEl = Array.from(entry.children).find((el) => el.localName === 'link' && el.getAttribute('rel') === 'alternate') || child('link');
    const modified = child('modified')?.textContent?.trim() || child('issued')?.textContent?.trim() || '';
    const date = Date.parse(modified) || 0;
    const senderEmail = authorChild('email');
    const senderName = authorChild('name') || (senderEmail ? senderEmail.split('@')[0] : 'Unknown');
    const subject = child('title')?.textContent?.trim() || '(No subject)';
    const summary = child('summary')?.textContent?.trim() || '';
    return {
      id: child('id')?.textContent?.trim() || `${senderEmail}-${date}-${subject}`,
      senderName,
      senderEmail,
      subject,
      summary,
      date,
      link: safeGmailLink(linkEl?.getAttribute('href'), u),
    };
  });
  return {
    index: u,
    email,
    fullcount: Number.isFinite(parsedCount) && parsedCount >= 0 ? parsedCount : items.length,
    items,
    at: Date.now(),
  };
}

const INBOX_FEEDS = {
  all: '',
  primary: '/%5Esmartlabel_personal',
};

function normalizeInboxScope(scope) {
  return scope === 'primary' ? 'primary' : 'all';
}

async function readInboxFeed(u, scope = 'all') {
  const normScope = normalizeInboxScope(scope);
  if (globalThis.chrome?.runtime?.id && chrome.runtime.sendMessage) {
    try { return await chrome.runtime.sendMessage({ type: 'gmail-inbox', u, scope: normScope }); } catch { return { error: true }; }
  }
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(`https://mail.google.com/mail/u/${u}/feed/atom${INBOX_FEEDS[normScope]}`, { credentials: 'include', redirect: 'manual', cache: 'no-store', signal: ctrl.signal });
    if (r.type === 'opaqueredirect' || r.status === 401 || r.status === 403) return { signedOut: true };
    if (!r.ok) return { error: true, status: r.status };
    return { index: u, xml: await r.text() };
  } catch {
    return { error: true };
  } finally {
    clearTimeout(t);
  }
}

const inFlightInbox = new Map();
async function fetchGmailInbox(u, scope = 'all') {
  const normScope = normalizeInboxScope(scope);
  const res = await readInboxFeed(u, normScope);
  if (res?.signedOut) return { signedOut: true, index: u, scope: normScope, at: Date.now() };
  if (res?.error || typeof res?.xml !== 'string') throw new Error('Gmail couldn’t be reached');
  const parsed = parseGmailAtom(res.xml, u);
  if (!parsed) throw new Error('Gmail feed could not be read');
  parsed.scope = normScope;
  const cacheKey = `${u}:${normScope}`;
  const got = await store.get([INBOX_CACHE]);
  const all = { ...(got[INBOX_CACHE] || {}), [cacheKey]: parsed };
  await store.set({ [INBOX_CACHE]: all });
  return parsed;
}

export async function loadGmailInbox(u = 0, { scope = 'all', fresh = true, force = false } = {}) {
  const slot = Math.max(0, Math.min(MAX - 1, Number(u) | 0));
  const normScope = normalizeInboxScope(scope);
  const key = `${slot}:${normScope}`;
  const got = await store.get([INBOX_CACHE]);
  const cached = got[INBOX_CACHE]?.[key] || null;
  if (!fresh) return cached;
  if (!force && cached && Date.now() - (cached.at || 0) < EVERY) return cached;
  if (!inFlightInbox.has(key)) {
    inFlightInbox.set(key, fetchGmailInbox(slot, normScope).finally(() => inFlightInbox.delete(key)));
  }
  try {
    return await inFlightInbox.get(key);
  } catch (e) {
    note('Gmail inbox not readable right now', e);
    return cached || { error: true, index: slot, scope: normScope };
  }
}

function formatMailTime(ts) {
  if (!ts) return '';
  const diff = Date.now() - ts;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days}d`;
  return new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

// Gmail's four-colour M, Drive's triangle, the Google G, and Calendar's date mark.
const GMAIL = '<svg viewBox="0 0 48 36" aria-hidden="true"><path fill="#4285f4" d="M3.3 36h7.6V17.5L0 9.4v23.3C0 34.5 1.5 36 3.3 36z"/><path fill="#34a853" d="M37.1 36h7.6c1.8 0 3.3-1.5 3.3-3.3V9.4l-10.9 8.1z"/><path fill="#fbbc04" d="M37.1 3.4v14.1L48 9.4V5c0-4.1-4.6-6.4-7.9-4z"/><path fill="#ea4335" d="M10.9 17.5V3.4L24 13.2l13.1-9.8v14.1L24 27.3z"/><path fill="#c5221f" d="M0 5v4.4l10.9 8.1V3.4L7.9 1C4.6-1.4 0 .9 0 5z"/></svg>';
const DRIVE = '<svg viewBox="0 0 87.3 78" aria-hidden="true"><path fill="#0066da" d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3L27.5 53H0c0 1.55.4 3.1 1.2 4.5z"/><path fill="#00ac47" d="M43.65 25 29.9 1.2c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44a9.06 9.06 0 0 0-1.2 4.5h27.5z"/><path fill="#ea4335" d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5H59.8l5.852 11.5z"/><path fill="#00832d" d="M43.65 25 57.4 1.2C56.05.4 54.5 0 52.9 0H34.4c-1.6 0-3.15.45-4.5 1.2z"/><path fill="#2684fc" d="M59.8 53H27.5L13.75 76.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z"/><path fill="#ffba00" d="M73.4 26.5 60.7 4.5c-.8-1.4-1.95-2.5-3.3-3.3L43.65 25 59.8 53h27.45c0-1.55-.4-3.1-1.2-4.5z"/></svg>';
const GOOGLE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/><path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/><path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/><path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/></svg>';
const CALENDAR = '<svg viewBox="0 0 200 200" aria-hidden="true"><g transform="translate(3.75 3.75)"><path fill="#FFFFFF" d="M148.882,43.618l-47.368-5.263l-57.895,5.263L38.355,96.25l5.263,52.632l52.632,6.579l52.632-6.579l5.263-53.947L148.882,43.618z"/><path fill="#1A73E8" d="M65.211,125.276c-3.934-2.658-6.658-6.539-8.145-11.671l9.132-3.763c0.829,3.158,2.276,5.605,4.342,7.342c2.053,1.737,4.553,2.592,7.474,2.592c2.987,0,5.553-0.908,7.697-2.724s3.224-4.132,3.224-6.934c0-2.868-1.132-5.211-3.395-7.026s-5.105-2.724-8.5-2.724h-5.276v-9.039H76.5c2.921,0,5.382-0.789,7.382-2.368c2-1.579,3-3.737,3-6.487c0-2.447-0.895-4.395-2.684-5.855s-4.053-2.197-6.803-2.197c-2.684,0-4.816,0.711-6.395,2.145s-2.724,3.197-3.447,5.276l-9.039-3.763c1.197-3.395,3.395-6.395,6.618-8.987c3.224-2.592,7.342-3.895,12.342-3.895c3.697,0,7.026,0.711,9.974,2.145c2.947,1.434,5.263,3.421,6.934,5.947c1.671,2.539,2.5,5.382,2.5,8.539c0,3.224-0.776,5.947-2.329,8.184c-1.553,2.237-3.461,3.947-5.724,5.145v0.539c2.987,1.25,5.421,3.158,7.342,5.724c1.908,2.566,2.868,5.632,2.868,9.211s-0.908,6.776-2.724,9.579c-1.816,2.803-4.329,5.013-7.513,6.618c-3.197,1.605-6.789,2.421-10.776,2.421C73.408,129.263,69.145,127.934,65.211,125.276z"/><path fill="#1A73E8" d="M121.25,79.961l-9.974,7.25l-5.013-7.605l17.987-12.974h6.895v61.197h-9.895L121.25,79.961z"/><path fill="#EA4335" d="M148.882,196.25l47.368-47.368l-23.684-10.526l-23.684,10.526l-10.526,23.684L148.882,196.25z"/><path fill="#34A853" d="M33.092,172.566l10.526,23.684h105.263v-47.368H43.618L33.092,172.566z"/><path fill="#4285F4" d="M12.039-3.75C3.316-3.75-3.75,3.316-3.75,12.039v136.842l23.684,10.526l23.684-10.526V43.618h105.263l10.526-23.684L148.882-3.75H12.039z"/><path fill="#188038" d="M-3.75,148.882v31.579c0,8.724,7.066,15.789,15.789,15.789h31.579v-47.368H-3.75z"/><path fill="#FBBC04" d="M148.882,43.618v105.263h47.368V43.618l-23.684-10.526L148.882,43.618z"/><path fill="#1967D2" d="M196.25,43.618V12.039c0-8.724-7.066-15.789-15.789-15.789h-31.579v47.368H196.25z"/></g></svg>';
const REFRESH = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M20 12a8 8 0 1 1-2.34-5.66M20 4v4.5h-4.5"/></svg>';
const X = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></svg>';

// Opened by the account's number, like Gmail's own addresses. Order is the settings control.
const SERVICES = {
  gmail: { label: 'Gmail', logo: GMAIL, url: (u) => `https://mail.google.com/mail/u/${u}/#inbox` },
  drive: { label: 'Drive', logo: DRIVE, url: (u) => `https://drive.google.com/drive/u/${u}/my-drive` },
  account: { label: 'Google', logo: GOOGLE, url: (u) => `https://myaccount.google.com/u/${u}/` },
  calendar: { label: 'Calendar', logo: CALENDAR, url: (u) => `https://calendar.google.com/calendar/u/${u}/r` },
};

export const googleWidgets = {
  gaccounts: {
    name: 'Gmail accounts',
    description: 'Every Gmail account signed in on this browser. Click one to open its inbox.',
    icon: GMAIL,
    theme: {}, // its own look ("Default"): white, like Gmail
    hideName: true, // it has its own heading with the Gmail logo
    size: '2x2',
    sizes: ['2x2', '2x4', '4x2', '4x4'],
    create: () => ({ open: 'gmail', hidden: [], showDomain: true }),
    mount(body, w, api) {
      const d = w.data;
      body.innerHTML = `
        <div class="gm">
          <div class="gm-head"><span class="gm-logo">${GMAIL}</span><span class="gm-title">Gmail</span><button type="button" class="gm-refresh" aria-label="Check for accounts now" title="Check for accounts now">${REFRESH}</button></div>
          <ul class="gm-list" aria-label="Gmail accounts"></ul>
          <div class="gm-empty" hidden><p></p><a class="gm-open" target="_blank" rel="noopener" href="https://mail.google.com/mail/u/0/#inbox">Open Gmail</a></div>
        </div>`;
      const list = body.querySelector('.gm-list'), empty = body.querySelector('.gm-empty');
      let all = [];

      function draw(accounts = all) {
        all = accounts;
        const hidden = new Set((d.hidden || []).map((e) => e.toLowerCase()));
        const shown = all.filter((a) => !hidden.has(a.email.toLowerCase()));
        const svc = SERVICES[d.open] || SERVICES.gmail;
        body.querySelector('.gm-logo').innerHTML = svc.logo;
        body.querySelector('.gm-title').textContent = svc.label;
        list.setAttribute('aria-label', `${svc.label} accounts`);
        const open = empty.querySelector('.gm-open');
        open.href = svc.url(0);
        open.textContent = `Open ${svc.label}`;
        list.classList.toggle('gm-nodomain', d.showDomain === false);
        empty.hidden = shown.length > 0;
        list.hidden = !shown.length;
        empty.querySelector('p').textContent = all.length
          ? 'All your accounts are hidden. Show them again from Settings.'
          : 'Sign in to Gmail in this browser and your accounts show up here.';
        list.replaceChildren(...shown.map((acc) => {
          const li = document.createElement('li');
          li.className = 'gm-item';
          const a = document.createElement('a');
          a.className = 'gm-row';
          a.href = svc.url(acc.index);
          a.title = `Open ${svc.label} for ${acc.email}`;
          if (d.newTab) { a.target = '_blank'; a.rel = 'noopener'; }
          const [user, domain] = acc.email.split('@');
          a.innerHTML = '<span class="gm-mail"><b></b><span></span></span>';
          a.querySelector('b').textContent = user;
          a.querySelector('.gm-mail span').textContent = '@' + domain;
          // take it off this list (Settings → "Show hidden accounts" brings it back)
          const x = document.createElement('button');
          x.type = 'button';
          x.className = 'gm-x';
          x.innerHTML = X;
          x.title = 'Remove from this list';
          x.setAttribute('aria-label', `Remove ${acc.email} from this list`);
          x.addEventListener('click', () => {
            d.hidden = [...new Set([...(d.hidden || []), acc.email])];
            api.save();
            if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
              li.animate([{ opacity: 1, height: li.offsetHeight + 'px', marginBottom: '2px' }, { opacity: 0, height: '0px', marginBottom: '0px' }], { duration: 220, easing: 'ease' }).finished.then(() => draw(), () => draw());
            } else draw();
          });
          li.append(a, x);
          return li;
        }));
        api.setCount('');
      }

      // Light on purpose: no timer. The saved list shows straight away; Gmail is checked when a new
      // tab opens or you come back to one (at most once a minute, shared by all tabs), or when you
      // press Refresh. When any tab finds a change, every open tab redraws from the saved list.
      const refresh = (force = false) => {
        if (!body.isConnected) return Promise.resolve();
        return loadGoogleAccounts({ force }).then((l) => { if (body.isConnected) draw(l); }, note);
      };
      loadGoogleAccounts({ fresh: false }).then((l) => draw(l), note);
      refresh();
      const onVis = () => { if (!body.isConnected) document.removeEventListener('visibilitychange', onVis); else if (!document.hidden) refresh(); };
      document.addEventListener('visibilitychange', onVis);
      store.onChange?.((c) => { if (c[CACHE] && body.isConnected) loadGoogleAccounts({ fresh: false }).then(draw, note); });
      const rb = body.querySelector('.gm-refresh');
      rb.addEventListener('click', async () => {
        if (rb.classList.contains('spin')) return;
        rb.classList.add('spin');
        await refresh(true);
        rb.classList.remove('spin');
      });
    },
    settings: (w) => [
      { label: 'Click opens', choice: Object.entries(SERVICES).map(([id, s]) => [id, s.label]), get: () => w.data.open || 'gmail', set: (v) => { w.data.open = v; } },
      { label: 'Show the part after @', hint: 'Like @gmail.com', get: () => w.data.showDomain !== false, set: (v) => { w.data.showDomain = v; } },
      { label: 'Open in a new tab', get: () => !!w.data.newTab, set: (v) => { w.data.newTab = v; } },
      { note: 'Accounts show in Gmail’s order. Hover one and press × to remove it from this list (you stay signed in).' },
      { actions: [{ label: 'Show hidden accounts', disabled: () => !(w.data.hidden || []).length, run: () => { w.data.hidden = []; } }] },
    ],
  },

  ginbox: {
    name: 'Inbox',
    description: 'Recent unread emails from your signed-in Gmail inbox.',
    icon: GMAIL,
    theme: {}, // its own look ("Default"): clean white Gmail card
    hideName: true, // it has its own heading with the Gmail logo
    size: '4x2',
    sizes: ['2x2', '2x4', '4x2', '4x4'],
    create: () => ({ account: 0, scope: 'all', limit: 5, showPreview: true, showTime: true, showCount: true, newTab: false }),
    mount(body, w, api) {
      const d = w.data;
      body.innerHTML = `
        <div class="gi">
          <div class="gi-head">
            <a class="gi-logo" href="https://mail.google.com/mail/u/0/#inbox" title="Open Gmail">${GMAIL}</a>
            <div class="gi-title-wrap">
              <a class="gi-title" href="https://mail.google.com/mail/u/0/#inbox">Inbox</a>
              <span class="gi-acct" hidden></span>
            </div>
            <span class="gi-badge" hidden></span>
            <button type="button" class="gi-refresh" aria-label="Refresh inbox" title="Refresh inbox">${REFRESH}</button>
          </div>
          <ul class="gi-list" aria-label="Recent unread emails"></ul>
          <div class="gi-foot" hidden><a class="gi-more" href="https://mail.google.com/mail/u/0/#inbox">View all in Gmail</a></div>
          <div class="gi-msg" hidden><b></b><p></p><button type="button" class="gi-action" hidden></button><a class="gi-action" hidden href="https://mail.google.com/mail/u/0/#inbox">Open Gmail</a></div>
        </div>`;

      const logo = body.querySelector('.gi-logo');
      const titleLink = body.querySelector('.gi-title');
      const acctEl = body.querySelector('.gi-acct');
      const badge = body.querySelector('.gi-badge');
      const list = body.querySelector('.gi-list');
      const foot = body.querySelector('.gi-foot');
      const more = body.querySelector('.gi-more');
      const msg = body.querySelector('.gi-msg');
      const msgTitle = msg.querySelector('b');
      const msgBody = msg.querySelector('p');
      const msgBtn = msg.querySelector('button.gi-action');
      const msgLink = msg.querySelector('a.gi-action');
      const rb = body.querySelector('.gi-refresh');

      let currentData = null;

      function applyLinkTarget(el) {
        if (d.newTab) {
          el.target = '_blank';
          el.rel = 'noopener';
        } else {
          el.removeAttribute('target');
          el.removeAttribute('rel');
        }
      }

      function showState(heading, text, { actionLabel, onAction, openUrl } = {}) {
        list.hidden = true;
        foot.hidden = true;
        msg.hidden = false;
        msgTitle.textContent = heading;
        msgBody.textContent = text;
        msgBtn.hidden = !actionLabel;
        if (actionLabel) {
          msgBtn.textContent = actionLabel;
          msgBtn.onclick = onAction || null;
        }
        msgLink.hidden = !openUrl;
        if (openUrl) {
          msgLink.href = openUrl;
          applyLinkTarget(msgLink);
        }
      }

      function draw(data = currentData) {
        currentData = data;
        const slot = Math.max(0, Math.min(MAX - 1, Number(d.account) | 0));
        const scope = normalizeInboxScope(d.scope);
        const isPrimary = scope === 'primary';
        const inboxUrl = `https://mail.google.com/mail/u/${slot}/#inbox`;
        logo.href = inboxUrl;
        titleLink.href = inboxUrl;
        applyLinkTarget(logo);
        applyLinkTarget(titleLink);
        applyLinkTarget(more);
        list.setAttribute('aria-label', isPrimary ? 'Recent unread Primary emails' : 'Recent unread emails');

        const acctLabel = data?.email || knownAccounts.find((a) => a.index === slot)?.email || '';
        const metaParts = [];
        if (knownAccounts.length > 1 && acctLabel) metaParts.push(acctLabel.split('@')[0]);
        if (isPrimary) metaParts.push('Primary');
        acctEl.hidden = !metaParts.length;
        if (metaParts.length) {
          acctEl.textContent = metaParts.join(' · ');
          acctEl.title = [acctLabel, isPrimary ? 'Primary category' : 'All inbox'].filter(Boolean).join(' — ');
        }

        if (!data) {
          badge.hidden = true;
          api.setCount('');
          showState('Checking inbox…', isPrimary ? 'Loading recent unread Primary emails from Gmail.' : 'Loading recent unread emails from Gmail.');
          return;
        }

        if (data.signedOut) {
          badge.hidden = true;
          api.setCount('');
          showState('Not signed in', 'Sign in to Gmail in this browser to see your inbox.', { openUrl: inboxUrl });
          return;
        }

        if (data.error && !Array.isArray(data.items)) {
          badge.hidden = true;
          api.setCount('');
          showState('Couldn’t reach Gmail', 'Check your connection and try again.', { actionLabel: 'Try again', onAction: () => refresh(true) });
          return;
        }

        const unread = Number(data.fullcount) || 0;
        const showBadge = d.showCount !== false && unread > 0;
        badge.hidden = !showBadge;
        if (showBadge) badge.textContent = unread > 99 ? '99+' : String(unread);
        api.setCount(unread ? `${unread}${isPrimary ? ' primary' : ''} unread` : '');

        const limit = Math.max(1, Math.min(20, Number(d.limit) || 5));
        const items = (data.items || []).slice(0, limit);

        if (!items.length) {
          if (unread > 0) showState(`${unread} unread`, isPrimary ? 'Open Gmail to view your Primary inbox.' : 'Open Gmail to view your inbox.', { openUrl: inboxUrl });
          else showState('All caught up', isPrimary ? 'No unread Primary emails in your inbox.' : 'No unread emails in your inbox.', { openUrl: inboxUrl });
          return;
        }

        msg.hidden = true;
        list.hidden = false;
        list.classList.toggle('gi-nosnippet', d.showPreview === false);
        list.classList.toggle('gi-notime', d.showTime === false);

        list.replaceChildren(...items.map((mail) => {
          const li = document.createElement('li');
          li.className = 'gi-item';
          const a = document.createElement('a');
          a.className = 'gi-row';
          a.href = mail.link;
          a.title = [mail.senderName, mail.senderEmail ? `<${mail.senderEmail}>` : '', mail.subject].filter(Boolean).join(' — ');
          applyLinkTarget(a);

          const top = document.createElement('span');
          top.className = 'gi-top';
          const sender = document.createElement('span');
          sender.className = 'gi-sender';
          sender.textContent = mail.senderName;
          const time = document.createElement('span');
          time.className = 'gi-time';
          time.textContent = formatMailTime(mail.date);
          top.append(sender, time);

          const subject = document.createElement('span');
          subject.className = 'gi-subject';
          subject.textContent = mail.subject;

          const snippet = document.createElement('span');
          snippet.className = 'gi-snippet';
          snippet.textContent = mail.summary;

          a.append(top, subject);
          if (mail.summary) a.append(snippet);
          li.append(a);
          return li;
        }));

        const remaining = unread - items.length;
        foot.hidden = remaining <= 0;
        if (remaining > 0) {
          more.href = inboxUrl;
          more.textContent = isPrimary ? `${remaining} more unread Primary in Gmail` : `${remaining} more unread in Gmail`;
        }
      }

      const refresh = (force = false) => {
        if (!body.isConnected) return Promise.resolve();
        const slot = Math.max(0, Math.min(MAX - 1, Number(d.account) | 0));
        const scope = normalizeInboxScope(d.scope);
        return loadGmailInbox(slot, { scope, force }).then((res) => { if (body.isConnected) draw(res); }, note);
      };

      const slot = Math.max(0, Math.min(MAX - 1, Number(d.account) | 0));
      const scope = normalizeInboxScope(d.scope);
      loadGoogleAccounts().then(() => { if (body.isConnected && currentData) draw(currentData); }, note);
      loadGmailInbox(slot, { scope, fresh: false }).then((cached) => { if (body.isConnected) draw(cached); }, note);
      refresh();

      const onVis = () => {
        if (!body.isConnected) document.removeEventListener('visibilitychange', onVis);
        else if (!document.hidden) refresh();
      };
      document.addEventListener('visibilitychange', onVis);
      store.onChange?.((c) => {
        if (c[INBOX_CACHE] && body.isConnected) {
          const curSlot = Math.max(0, Math.min(MAX - 1, Number(d.account) | 0));
          const curScope = normalizeInboxScope(d.scope);
          loadGmailInbox(curSlot, { scope: curScope, fresh: false }).then((res) => { if (body.isConnected) draw(res); }, note);
        }
      });

      rb.addEventListener('click', async () => {
        if (rb.classList.contains('spin')) return;
        rb.classList.add('spin');
        await Promise.all([loadGoogleAccounts({ force: true }), refresh(true)]);
        rb.classList.remove('spin');
      });
    },
    chips: (w) => [
      { label: 'Preview', title: 'Show a one-line email snippet', get: () => w.data.showPreview !== false, set: (v) => { w.data.showPreview = v; } },
      { label: 'Time', title: 'Show when each email arrived', get: () => w.data.showTime !== false, set: (v) => { w.data.showTime = v; } },
      { label: 'Unread count', title: 'Show the unread count badge in the header', get: () => w.data.showCount !== false, set: (v) => { w.data.showCount = v; } },
    ],
    settings: (w) => {
      const slot = Math.max(0, Math.min(MAX - 1, Number(w.data.account) | 0));
      const rows = [];
      if (knownAccounts.length > 1) {
        const users = knownAccounts.map((a) => a.email.split('@')[0].toLowerCase());
        const hasDup = new Set(users).size !== users.length;
        rows.push({
          label: 'Account',
          choice: knownAccounts.map((a) => [String(a.index), hasDup ? a.email : a.email.split('@')[0]]),
          hint: 'Which signed-in Gmail inbox to read',
          get: () => String(slot),
          set: (v) => { w.data.account = Number(v) | 0; },
        });
      }
      rows.push(
        {
          label: 'Emails',
          choice: [['all', 'All'], ['primary', 'Primary']],
          hint: 'Primary shows only Gmail’s Primary category',
          get: () => normalizeInboxScope(w.data.scope),
          set: (v) => { w.data.scope = normalizeInboxScope(v); },
        },
        {
          label: 'Emails shown',
          choice: [['3', '3'], ['5', '5'], ['10', '10'], ['20', '20']],
          get: () => String(w.data.limit || 5),
          set: (v) => { w.data.limit = Number(v) || 5; },
        },
        {
          label: 'Open in a new tab',
          get: () => !!w.data.newTab,
          set: (v) => { w.data.newTab = v; },
        },
        { note: 'Shows recent unread emails from Gmail’s inbox feed (All or Primary category) using your browser’s sign-in. No password or token is stored, and emails stay off backups.' },
      );
      return rows;
    },
  },
};
