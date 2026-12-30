// Custom Tabs's background service worker.
//
// Gmail accounts (js/google-widget.js) asks Gmail's inbox feed which email is signed in at
// /u/0, /u/1, … until a number isn't signed in. For that last number Gmail answers with an
// old-style "sign in required" (HTTP Basic auth), and when a page makes the request the browser
// pops up a Username / Password box over the new tab. Requests made here, in the background,
// never show that box: the answer just comes back as "not signed in".

// Second safeguard: take the "sign in required" header off Gmail's feed replies to these requests,
// so there's nothing a browser could show a sign-in box for. Re-added each time this worker starts
// (session rules last until the browser closes). If a browser refuses it, nothing else changes.
const NO_SIGNIN_BOX = {
  id: 1,
  priority: 1,
  action: { type: 'modifyHeaders', responseHeaders: [{ header: 'www-authenticate', operation: 'remove' }] },
  condition: { urlFilter: '|https://mail.google.com/mail/u/*/feed/atom*', resourceTypes: ['xmlhttprequest', 'other'] },
};
try {
  chrome.declarativeNetRequest?.updateSessionRules({ removeRuleIds: [1], addRules: [NO_SIGNIN_BOX] }).catch(() => { });
} catch { /* not supported: the background request alone already avoids the box */ }

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const GMAIL_FEEDS = {
  all: '',
  primary: '/%5Esmartlabel_personal',
};

async function readGmailFeed(u, scope = 'all') {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  const suffix = Object.hasOwn(GMAIL_FEEDS, scope) ? GMAIL_FEEDS[scope] : '';
  try {
    // Don't follow a redirect to Google's sign-in page; a signed-in inbox answers on its own.
    const r = await fetch(`https://mail.google.com/mail/u/${u}/feed/atom${suffix}`, { credentials: 'include', redirect: 'manual', cache: 'no-store', signal: ctrl.signal });
    if (r.type === 'opaqueredirect' || r.status === 401 || r.status === 403) return null;
    if (!r.ok) return { error: true, status: r.status };
    const xml = await r.text();
    return { index: u, xml };
  } catch {
    return { error: true }; // offline, or took too long: not the same as "nobody signed in here"
  } finally {
    clearTimeout(t);
  }
}

async function readGmailSlot(u) {
  const res = await readGmailFeed(u, 'all');
  if (!res || res.error) return res;
  // <title>Gmail - Inbox for name@gmail.com</title>
  const email = ((res.xml.match(/<title>([^<]*)<\/title>/) || [])[1]?.match(EMAIL) || res.xml.match(EMAIL) || [])[0];
  return email ? { index: u, email } : null;
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  // Only Custom Tabs's own pages ask (content scripts on websites never send this).
  if (sender.id !== chrome.runtime.id || sender.tab?.url?.startsWith('http')) return false;
  if (msg?.type === 'gmail-slot') {
    readGmailSlot(Number(msg.u) | 0).then(reply);
    return true; // reply comes later
  }
  if (msg?.type === 'gmail-inbox') {
    const u = Math.max(0, Math.min(9, Number(msg.u) | 0));
    const scope = msg.scope === 'primary' ? 'primary' : 'all';
    readGmailFeed(u, scope).then((res) => reply(res || { signedOut: true }));
    return true; // reply comes later
  }
  return false;
});
