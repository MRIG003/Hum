import { $, $$ } from './common.js';

const show = (id) => {
  for (const el of $$('#panel > section, #panel > div')) el.hidden = el.id !== id;
  document.body.classList.toggle('app-open', id === 'state-app');
};

const fail = (title, text) => {
  $('#error-title').textContent = title;
  $('#error-text').textContent = text;
  show('state-error');
};

// Meet gives each meeting a stable id. Keep only characters the Engage link API accepts.
const linkKey = (meetingId) => String(meetingId).replace(/[^\w.-]/g, '_').slice(0, 80);

// The panel's host key lives in this tab only (sessionStorage). Storage that is shared across
// the whole browser would hand the host view to any other Google account used in the same
// browser profile.
const panelKey = (meetingCode) => `engage.panelhost.${meetingCode}`;
const getPanelToken = (meetingCode) => {
  try { return sessionStorage.getItem(panelKey(meetingCode)); } catch { return null; }
};
const setPanelToken = (meetingCode, token) => {
  try { sessionStorage.setItem(panelKey(meetingCode), token); } catch { /* storage can be blocked */ }
};

// The free hosting tier sleeps when idle. Wake it the moment the panel opens, and say so if it is slow.
fetch('/healthz').catch(() => {});
const slowHint = setTimeout(() => {
  const loading = $('#state-loading p');
  if (loading && !$('#state-loading').hidden) loading.textContent = 'Waking up the Engage server. This can take up to a minute the first time…';
}, 4000);

// Fetch with a deadline so a button never just sits there.
const request = async (url, options = {}, ms = 70_000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try { return await fetch(url, { ...options, signal: controller.signal }); } finally { clearTimeout(timer); }
};


let meetClient = null;
let currentCode = null;

// What a participant gets when they accept Meet's invitation. Without a side panel URL, Meet has
// nothing to open for them, so the invitation does nothing. The code lets their panel go straight
// to this meeting without looking it up.
const startingState = () => ({
  sidePanelUrl: `${location.origin}/meet/panel`,
  ...(currentCode ? { additionalData: JSON.stringify({ engage: currentCode }) } : {}),
});
const inviteCall = (client) => client.startActivity(startingState());

// The code the host's invitation carried, if this panel was opened by accepting one.
const invitedCode = async (client) => {
  try {
    const wait = new Promise((resolve) => setTimeout(() => resolve(null), 3000));
    const state = await Promise.race([client.getActivityStartingState?.(), wait]);
    const code = state?.additionalData ? JSON.parse(state.additionalData).engage : null;
    return typeof code === 'string' && /^[\w-]{1,40}$/.test(code) ? code : null;
  } catch {
    return null;
  }
};

async function connectToMeet() {
  // Open the Meet session first thing: Meet marks an add-on as unresponsive if it does not.
  const projectNumber = document.querySelector('meta[name="engage-project"]')?.content;
  if (!projectNumber) {
    return fail('Not set up yet', 'Engage is not configured for Google Meet™ yet. The person who set up Engage needs to add the Google Cloud project number.');
  }
  let client;
  try {
    const { meet } = await import('/vendor/meet.addons.mjs');
    // Outside Meet the SDK may never answer, so do not wait forever.
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 8000));
    const open = async () => {
      const session = await meet.addon.createAddonSession({ cloudProjectNumber: projectNumber });
      return session.createSidePanelClient();
    };
    client = await Promise.race([open(), timeout]);
  } catch {
    return fail('Open Engage from Google Meet™', 'This panel only works inside a Google Meet™ call. In Meet, choose Activities, then Engage.');
  }
  meetClient = client;
  const [info, invited] = await Promise.all([client.getMeetingInfo(), invitedCode(client)]);
  return { client, key: linkKey(info.meetingId), meetingCode: info.meetingCode, invited };
}

const lookup = async (key) => {
  const res = await request(`/api/link/meet/${encodeURIComponent(key)}`);
  return res.ok ? res.json() : null;
};

// The host tools open in this same panel as the full host view (with its tools menu).
// The panel page itself stays loaded, so Meet keeps seeing a live add-on.
const openFrame = (url, target) => {
  currentCode = target;
  $('#app-frame').src = url;
  show('state-app');
};
const goHost = (target, token) => openFrame(`/h/${target}?embed=1#t=${encodeURIComponent(token)}`, target);
const goAttendee = (target) => openFrame(`/j/${target}?embed=1`, target);

// The host and participant views run in the frame and ask this page to talk to Meet for them.
window.addEventListener('message', async (event) => {
  const frame = $('#app-frame');
  const msg = event.data;
  if (event.origin !== location.origin || event.source !== frame.contentWindow || msg?.engage !== 'rpc') return;
  const reply = (result) => event.source.postMessage({ engage: 'rpc-result', id: msg.id, ...result }, location.origin);
  if (msg.op === 'hello') return reply({ ok: true, ready: Boolean(meetClient) });
  if (msg.op === 'startActivity' && meetClient) {
    try {
      await inviteCall(meetClient);
      return reply({ ok: true });
    } catch (error) {
      return reply({ ok: false, error: error?.message || error?.errorType || 'unknown reason' });
    }
  }
  reply({ ok: false, error: 'unavailable' });
});

async function route(ctx) {
  // Accepted the host's invitation: open that meeting, even if the lookup by Meet id would miss.
  if (ctx.invited) {
    const token = getPanelToken(ctx.invited);
    return token ? goHost(ctx.invited, token) : goAttendee(ctx.invited);
  }
  const found = await lookup(ctx.key);
  if (found) {
    const token = getPanelToken(found.code);
    if (token) return goHost(found.code, token);
    return goAttendee(found.code);
  }
  $('#panel-sub').textContent = ctx.meetingCode ?? '';
  show('state-start');
  $('#start-title').placeholder = ctx.meetingCode ? `Meet ${ctx.meetingCode}` : 'Weekly team meeting';
  // Non-hosts wait here; the moment the host starts Engage, this panel opens it.
  const timer = setInterval(async () => {
    if ($('#state-start').contains(document.activeElement)) return; // do not interrupt someone typing
    const live = await lookup(ctx.key);
    if (live) {
      clearInterval(timer);
      goAttendee(live.code);
    }
  }, 4000);
  $('#start-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    clearInterval(timer);
    const btn = $('#start-btn');
    const err = $('#start-error');
    btn.disabled = true;
    btn.textContent = 'Starting…';
    err.hidden = false;
    err.style.color = '';
    err.textContent = 'Starting Engage. If the server was asleep this can take up to a minute.';
    const title = $('#start-title').value.trim() || ($('#start-title').placeholder);
    const failStart = (message) => {
      err.style.color = 'var(--bad)';
      err.textContent = message;
      btn.disabled = false;
      btn.textContent = 'Try again';
    };
    let res;
    let body;
    try {
      res = await request('/api/meetings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, platform: 'meet', link: { platform: 'meet', id: ctx.key } }),
      });
      body = await res.json();
    } catch {
      return failStart('Could not reach Engage. Check your connection and try again.');
    }
    if (res.status === 409 && body.code) return goAttendee(body.code); // someone else started it a moment ago
    if (!res.ok) return failStart(body.error ?? 'Could not start Engage.');
    err.hidden = true;
    setPanelToken(body.code, body.hostToken);
    currentCode = body.code;
    // Ask Meet to invite the call before leaving this page; the SDK session lives here.
    try { await inviteCall(ctx.client); } catch { /* the host view offers the invite again */ }
    goHost(body.code, body.hostToken);
  });
}

show('state-loading');
connectToMeet().then((ctx) => { clearTimeout(slowHint); return ctx && route(ctx); }).catch((error) => fail('Engage could not start', error.message));
