'use strict';

/* =====================================================================
   1. CORE — state, helpers, JSONP api, upload, toast, modal
   ===================================================================== */
const S = { token: null, me: null, cfg: {}, modules: [], packageModes: [], paymentTypes: [], adjMode: '', project: null, locations: [], packages: [], parties: [], users: [], walletUsers: [], pending: 0, app: {}, x: {} };
let XTRA = null;

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = n => (n < 10 ? '0' : '') + n;
const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
const money = n => (n === '' || n == null) ? '—' : '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const fmtDate = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})(.*)$/); return m ? m[3] + '-' + m[2] + '-' + m[1] + (m[4] ? m[4].slice(0, 6) : '') : (s || ''); };
const isOn = v => !(v === false || v === 'FALSE' || v === 'false');
const cfgVals = type => (S.cfg[type] || []).map(c => c.value);
const nameOf = (list, id) => { const x = list.find(i => i.id === id); return x ? x.name : ''; };
const locName = id => { const l = S.locations.find(x => x.LocationID === id); return l ? l.DisplayName : ''; };
const pkgName = id => nameOf(S.packages, id);
const userName = id => nameOf(S.users, id) || id || '';
const can = (m, a) => !!S.me && (S.me.isSystem || ((S.me.perms[m] || []).indexOf(a) > -1));

/* Icon shapes from Lucide (ISC licence), embedded so the app needs no icon CDN */
const ICONS = {
  "layout-dashboard":"<rect width=\"7\" height=\"9\" x=\"3\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"5\" x=\"14\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"9\" x=\"14\" y=\"12\" rx=\"1\"/><rect width=\"7\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\"/>",
  "building":"<path d=\"M12 10h.01\"/><path d=\"M12 14h.01\"/><path d=\"M12 6h.01\"/><path d=\"M16 10h.01\"/><path d=\"M16 14h.01\"/><path d=\"M16 6h.01\"/><path d=\"M8 10h.01\"/><path d=\"M8 14h.01\"/><path d=\"M8 6h.01\"/><path d=\"M9 22v-3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3\"/><rect x=\"4\" y=\"2\" width=\"16\" height=\"20\" rx=\"2\"/>",
  "package":"<path d=\"M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z\"/><path d=\"M12 22V12\"/><polyline points=\"3.29 7 12 12 20.71 7\"/><path d=\"m7.5 4.27 9 5.15\"/>",
  "clipboard-list":"<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\"/><path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\"/><path d=\"M12 11h4\"/><path d=\"M12 16h4\"/><path d=\"M8 11h.01\"/><path d=\"M8 16h.01\"/>",
  "receipt":"<path d=\"M12 17V7\"/><path d=\"M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8\"/><path d=\"M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z\"/>",
  "circle-check-big":"<path d=\"M21.801 10A10 10 0 1 1 17 3.335\"/><path d=\"m9 11 3 3L22 4\"/>",
  "users":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><path d=\"M16 3.128a4 4 0 0 1 0 7.744\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/>",
  "wallet":"<path d=\"M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1\"/><path d=\"M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4\"/>",
  "chart-column":"<path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/><path d=\"M18 17V9\"/><path d=\"M13 17V5\"/><path d=\"M8 17v-3\"/>",
  "settings":"<path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>",
  "plus":"<path d=\"M5 12h14\"/><path d=\"M12 5v14\"/>",
  "download":"<path d=\"M12 15V3\"/><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/><path d=\"m7 10 5 5 5-5\"/>",
  "printer":"<path d=\"M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2\"/><path d=\"M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6\"/><rect x=\"6\" y=\"14\" width=\"12\" height=\"8\" rx=\"1\"/>",
  "search":"<path d=\"m21 21-4.34-4.34\"/><circle cx=\"11\" cy=\"11\" r=\"8\"/>",
  "log-out":"<path d=\"m16 17 5-5-5-5\"/><path d=\"M21 12H9\"/><path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\"/>",
  "key-round":"<path d=\"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z\"/><circle cx=\"16.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\"/>",
  "menu":"<path d=\"M4 5h16\"/><path d=\"M4 12h16\"/><path d=\"M4 19h16\"/>",
  "x":"<path d=\"M18 6 6 18\"/><path d=\"m6 6 12 12\"/>",
  "inbox":"<polyline points=\"22 12 16 12 14 15 10 15 8 12 2 12\"/><path d=\"M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z\"/>",
  "trending-up":"<path d=\"M16 7h6v6\"/><path d=\"m22 7-8.5 8.5-5-5L2 17\"/>",
  "hand-coins":"<path d=\"M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17\"/><path d=\"m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9\"/><path d=\"m2 16 6 6\"/><circle cx=\"16\" cy=\"9\" r=\"2.9\"/><circle cx=\"6\" cy=\"5\" r=\"3\"/>",
  "landmark":"<path d=\"M10 18v-7\"/><path d=\"M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z\"/><path d=\"M14 18v-7\"/><path d=\"M18 18v-7\"/><path d=\"M3 22h18\"/><path d=\"M6 18v-7\"/>",
  "clock":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 6v6l4 2\"/>",
  "hard-hat":"<path d=\"M10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5\"/><path d=\"M14 6a6 6 0 0 1 6 6v3\"/><path d=\"M4 15v-3a6 6 0 0 1 6-6\"/><rect x=\"2\" y=\"15\" width=\"20\" height=\"4\" rx=\"1\"/>",
  "shield-check":"<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\"/><path d=\"m9 12 2 2 4-4\"/>",
  "banknote":"<rect width=\"20\" height=\"12\" x=\"2\" y=\"6\" rx=\"2\"/><circle cx=\"12\" cy=\"12\" r=\"2\"/><path d=\"M6 12h.01M18 12h.01\"/>",
  "scale":"<path d=\"M12 3v18\"/><path d=\"m19 8 3 8a5 5 0 0 1-6 0zV7\"/><path d=\"M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1\"/><path d=\"m5 8 3 8a5 5 0 0 1-6 0zV7\"/><path d=\"M7 21h10\"/>",
  "chevron-left":"<path d=\"m15 18-6-6 6-6\"/>",
  "chevron-right":"<path d=\"m9 18 6-6-6-6\"/>",
  "alert":"<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\"/><path d=\"M12 9v4\"/><path d=\"M12 17h.01\"/>",
  "camera":"<path d=\"M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z\"/><circle cx=\"12\" cy=\"13\" r=\"3\"/>",
  "warehouse":"<path d=\"M18 21V10a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v11\"/><path d=\"M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 1.132-1.803l7.95-3.974a2 2 0 0 1 1.837 0l7.948 3.974A2 2 0 0 1 22 8z\"/><path d=\"M6 13h12\"/><path d=\"M6 17h12\"/>",
  "clipboard":"<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\"/><path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\"/><path d=\"M12 11h4\"/><path d=\"M12 16h4\"/><path d=\"M8 11h.01\"/><path d=\"M8 16h.01\"/>",
  "recycle":"<path d=\"M7 19H4.815a1.83 1.83 0 0 1-1.57-.881 1.785 1.785 0 0 1-.004-1.784L7.196 9.5\"/><path d=\"M11 19h8.203a1.83 1.83 0 0 0 1.556-.89 1.784 1.784 0 0 0 0-1.775l-1.226-2.12\"/><path d=\"m14 16-3 3 3 3\"/><path d=\"M8.293 13.596 7.196 9.5 3.1 10.598\"/><path d=\"m9.344 5.811 1.093-1.892A1.83 1.83 0 0 1 11.985 3a1.784 1.784 0 0 1 1.546.888l3.943 6.843\"/><path d=\"m13.378 9.633 4.096 1.098 1.097-4.096\"/>",
  "truck":"<path d=\"M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2\"/><path d=\"M15 18H9\"/><path d=\"M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14\"/><circle cx=\"17\" cy=\"18\" r=\"2\"/><circle cx=\"7\" cy=\"18\" r=\"2\"/>"
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

/* ---- Fast data: recent read results are remembered so pages open instantly.
        Any change (save / approve / delete / payment …) clears everything,
        so a page never shows figures from before that change. ---- */
const READS = { bootstrap: 1, dashboard: 1, list: 1, listApprovals: 1, partyLedger: 1, payables: 1, report: 1, wallet: 1, machines: 1, store: 1, dailyWork: 1, scrap: 1, purchases: 1, advances: 1, partyRates: 1, extras: 1 };
const DC = new Map(), DC_TTL = 5 * 60 * 1000;
let DC_GEN = 0;
const dcKey = (action, data) => action + '|' + JSON.stringify(data || {});
function cached(action, data) { const e = DC.get(dcKey(action, data)); return e && Date.now() - e.t < DC_TTL ? e.v : null; }
function clearCache() { DC.clear(); DC_GEN++; }

/* ---- Top loading bar while the server is working ---- */
const NET = { n: 0, t: 0, p: 0, bar: null };
function netStart() {
  if (!NET.bar) { NET.bar = document.createElement('div'); NET.bar.id = 'netBar'; NET.bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(NET.bar); }
  if (++NET.n > 1) return;
  clearInterval(NET.t); NET.p = .08; NET.bar.style.transform = 'scaleX(.08)'; NET.bar.classList.add('on');
  NET.t = setInterval(() => { NET.p += (.9 - NET.p) * .08; NET.bar.style.transform = 'scaleX(' + NET.p + ')'; }, 200);
}
function netEnd() {
  if (NET.n === 0 || --NET.n > 0) return;
  clearInterval(NET.t); NET.bar.style.transform = 'scaleX(1)';
  setTimeout(() => { if (!NET.n) { NET.bar.classList.remove('on'); setTimeout(() => { if (!NET.n) NET.bar.style.transform = 'scaleX(0)'; }, 300); } }, 200);
}

function api(action, data) {
  if (XTRA && !READS[action]) { data = Object.assign({}, data, { _x: XTRA }); XTRA = null; }      // values of the fields added by the admin
  return new Promise((resolve, reject) => {
    const cb = 'jp_' + uid();
    const s = document.createElement('script');
    const gen = DC_GEN;
    let done = false;
    netStart();
    const finish = (fn, v) => { if (done) return; done = true; clearTimeout(timer); window[cb] = function () {}; s.remove(); netEnd(); fn(v); };
    const timer = setTimeout(() => finish(reject, new Error('The server took too long to respond. Your data is kept — please try again.')), CONFIG.TIMEOUT_MS);
    window[cb] = res => {
      if (res && res.ok) {
        if (res._x) S.x[res._x.id] = res._x.v;
        if (!READS[action]) clearCache();                                          // something changed → forget old data
        else if (gen === DC_GEN) DC.set(dcKey(action, data), { t: Date.now(), v: res });  // only if nothing changed meanwhile
        return finish(resolve, res);
      }
      const e = new Error((res && res.message) || 'Request failed'); e.code = res && res.error;
      finish(reject, e);
      if (e.code === 'AUTH' && S.token) logout(true);
    };
    let url = CONFIG.API_URL + '?action=' + encodeURIComponent(action) + '&callback=' + cb;
    if (S.token) url += '&token=' + encodeURIComponent(S.token);
    if (data) url += '&data=' + encodeURIComponent(JSON.stringify(data));
    if (url.length > 7000) return finish(reject, new Error('This entry has too much text. Please shorten the description or remarks.'));
    s.onerror = () => finish(reject, new Error('Network error. Your data is kept — please try again.'));
    s.src = url;
    document.body.appendChild(s);
  });
}

/* ---- File upload (POST, because JSONP cannot carry files) ---- */
function readBase64(blob) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = () => rej(new Error('Could not read the file')); r.readAsDataURL(blob); });
}
function compressImage(file) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, CONFIG.MAX_IMAGE_PX / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.8).split(',')[1]);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Could not read the image')); };
    img.src = url;
  });
}
async function uploadFile(file) {
  if (!/^(image\/(jpeg|png)|application\/pdf)$/.test(file.type)) throw new Error('Only JPG, PNG or PDF files are allowed');
  let mime = file.type, name = file.name, data;
  if (mime === 'application/pdf') {
    if (file.size > 5 * 1024 * 1024) throw new Error('PDF is larger than 5 MB');
    data = await readBase64(file);
  } else { data = await compressImage(file); mime = 'image/jpeg'; name = name.replace(/\.\w+$/, '') + '.jpg'; }
  let j;
  netStart();
  try {
    const r = await fetch(CONFIG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ token: S.token, name: name, mime: mime, data: data }) });
    j = await r.json();
  } catch (e) { throw new Error('Bill upload failed. Check your connection and try again.'); }
  finally { netEnd(); }
  if (!j.ok) throw new Error(j.message || 'Bill upload failed');
  return j.url;
}

/* ---- Toast ---- */
let toastTimer;
function toast(msg, ok) {
  const t = $('#toast');
  t.textContent = msg; t.className = 'toast show ' + (ok === false ? 'bad' : 'ok');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.className = 'toast'; }, ok === false ? 4500 : 2600);
}

/* ---- Modal ---- */
function modal(title, bodyHtml, footHtml, cls) {
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `<div class="modal ${cls || ''}" role="dialog" aria-modal="true">
    <div class="modal-head"><h3>${esc(title)}</h3><button class="modal-x" type="button" aria-label="Close">&times;</button></div>
    <div class="modal-body">${bodyHtml}</div>${footHtml ? `<div class="modal-foot">${footHtml}</div>` : ''}</div>`;
  let closing = false;
  const close = () => {                          // smooth close: fade + sink, then remove
    if (closing) return; closing = true;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return ov.remove();
    ov.classList.add('closing');
    setTimeout(() => ov.remove(), 190);
  };
  $('.modal-x', ov).onclick = close;
  document.body.appendChild(ov);
  return { el: ov, close: close };
}
function confirmBox(title, message, opt) {
  opt = opt || {};
  return new Promise(resolve => {
    const m = modal(title, `<p>${esc(message)}</p>${opt.input ? `<label class="field"><span class="lbl">${esc(opt.input)} <span class="req">*</span></span><textarea class="input" id="cfInput"></textarea></label>` : ''}`,
      `<button class="btn btn-ghost" data-x="no" type="button">Cancel</button><button class="btn ${opt.danger ? 'btn-danger' : 'btn-primary'}" data-x="yes" type="button">${esc(opt.yes || 'Confirm')}</button>`, 'narrow');
    $('[data-x=no]', m.el).onclick = () => { m.close(); resolve(null); };
    $('.modal-x', m.el).onclick = () => { m.close(); resolve(null); };
    $('[data-x=yes]', m.el).onclick = () => {
      const v = opt.input ? $('#cfInput', m.el).value.trim() : true;
      if (opt.input && !v) return toast(opt.input + ' is required', false);
      m.close(); resolve(v);
    };
  });
}
const skeleton = n => '<div class="skeleton"></div>'.repeat(n || 6);
const emptyBox = (title, hint, icon) => `<div class="empty"><span class="empty-ic">${ic(icon || 'inbox')}</span><b>${esc(title)}</b>${hint ? `<span>${esc(hint)}</span>` : ''}</div>`;
const errorBox = msg => `<div class="empty"><span class="empty-ic">${ic('alert')}</span><b>Could not load this page</b><span>${esc(msg)}</span><button class="btn btn-ghost" type="button" data-retry>Try again</button></div>`;
function busy(btn, on) {
  if (!btn) return;
  $$('.ripple', btn).forEach(x => x.remove());      // don't save the click ripple with the label
  if (on) { btn.dataset.txt = btn.innerHTML; btn.innerHTML = '<span class="spinner"></span>' + esc(btn.textContent); btn.disabled = true; }
  else { if (btn.dataset.txt) btn.innerHTML = btn.dataset.txt; btn.disabled = false; }
}
function exportCSV(name, headers, rows) {
  const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const csv = [headers.map(q).join(',')].concat(rows.map(r => r.map(q).join(','))).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  a.download = name + '_' + today() + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
}
function badge(v) {
  const cls = { Approved: 'ok', Paid: 'ok', Completed: 'ok', Rejected: 'bad', Delayed: 'bad', Submitted: 'info', Pending: 'info', 'Partially Paid': 'info', 'Part Paid': 'info', Unpaid: 'bad', 'Partially Approved': 'info', 'In Progress': 'info', Active: 'info' }[v] || '';
  return v ? `<span class="badge ${cls}">${esc(v)}</span>` : '';
}
const billChips = links => (links || []).length ? `<span class="bill-chips">${links.map((u, i) => `<a class="bill-chip" href="${esc(u)}" target="_blank" rel="noopener">Bill ${i + 1}</a>`).join('')}</span>` : '<span class="badge bad">No bill attached</span>';

/* =====================================================================
   2. AUTH — login, session, logout
   ===================================================================== */
function showOnly(id) { ['splash', 'loginView', 'appView'].forEach(x => $('#' + x).classList.toggle('hidden', x !== id)); }

async function doLogin(e) {
  e.preventDefault();
  const btn = $('#loginBtn'), err = $('#loginErr');
  err.textContent = ''; busy(btn, true);
  try {
    const r = await api('login', { id: $('#loginId').value.trim(), pin: $('#loginPin').value.trim() });
    S.token = r.token;
    localStorage.setItem(CONFIG.TOKEN_KEY, r.token);
    $('#loginPin').value = '';
    await startApp();
  } catch (x) {
    err.textContent = x.message;
    const card = $('#loginForm'); card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
  }
  finally { busy(btn, false); }
}
function logout(expired) {
  S.token = null; S.me = null;
  clearCache();
  localStorage.removeItem(CONFIG.TOKEN_KEY);
  $$('.overlay').forEach(o => o.remove());
  showOnly('loginView');
  $('#loginErr').textContent = expired ? 'Session expired. Please sign in again.' : '';
}
/* ---- Name, logo and colour set by the admin (kept on the phone too, so the login page shows them) ---- */
const LOGO0 = [];
function mix(hex, to, k) { return '#' + [1, 3, 5].map(i => { const a = parseInt(hex.slice(i, i + 2), 16), b = parseInt(to.slice(i, i + 2), 16); return ('0' + Math.round(a + (b - a) * k).toString(16)).slice(-2); }).join(''); }
function readable(hex) {                       // white text sits on this colour, so a very light one is darkened
  const lum = h => [1, 3, 5].map(i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
  for (let i = 0; i < 12 && 1.05 / (lum(hex) + 0.05) < 4.5; i++) hex = mix(hex, '#000000', 0.1);
  return hex;
}
const appName = () => (S.app.brand && S.app.brand.name) || CONFIG.APP_NAME;
function applyBrand(b) {
  try { localStorage.setItem('brand', JSON.stringify(b)); } catch (e) {}
  document.title = b.name || CONFIG.APP_NAME;
  $$('[data-brand]').forEach(el => { el.textContent = b.name || CONFIG.APP_NAME; });
  $$('.logo').forEach((el, i) => {
    if (LOGO0[i] === undefined) LOGO0[i] = el.innerHTML;
    if (b.logo) el.innerHTML = `<img src="${esc(b.logo)}" alt="">`; else if ($('img', el)) el.innerHTML = LOGO0[i];
    el.classList.toggle('has-img', !!b.logo);
  });
  const st = document.documentElement.style, set = (k, v) => { if (v) st.setProperty(k, v); else st.removeProperty(k); }, c = b.color ? readable(b.color) : '';
  set('--accent', c); set('--accent-dark', c && mix(c, '#000000', 0.2)); set('--accent-soft', c && mix(c, '#ffffff', 0.91)); set('--accent-line', c && mix(c, '#ffffff', 0.78));
  set('--accent-grad', c && `linear-gradient(135deg, ${mix(c, '#ffffff', 0.16)} 0%, ${c} 52%, ${mix(c, '#000000', 0.2)} 100%)`);
}
function applyBoot(r) {
  S.me = r.me; S.cfg = r.config; S.modules = r.modules; S.packageModes = r.packageModes; S.paymentTypes = r.paymentTypes; S.adjMode = r.adjMode;
  S.approval = r.approval !== false;                          // off = expenses count as soon as they are saved
  S.app = r.app || {}; S.x = r.extras || {}; S.xAt = Date.now(); applyBrand(S.app.brand || {});
  S.skew = r.serverMs ? r.serverMs - Date.now() : 0;      // phone clock vs server clock (for photo stamps)
  S.project = r.project; S.locations = r.locations; S.packages = r.packages; S.parties = r.parties; S.users = r.users; S.walletUsers = r.walletUsers || []; S.pending = r.pending;
  const initials = S.me.name.split(/\s+/).map(x => x[0] || '').slice(0, 2).join('').toUpperCase();
  $('#who').innerHTML = `<span class="avatar">${esc(initials)}</span><span><b>${esc(S.me.name)}</b><small>${esc(S.me.roleName)}</small></span>`;
  $('#projectName').textContent = S.project ? S.project.ProjectName : '';
  buildNav();
}
async function refreshBoot() { applyBoot(await api('bootstrap')); }
async function startApp() {
  showOnly('splash');
  try { await refreshBoot(); }
  catch (e) { if (S.token) { showOnly('loginView'); $('#loginErr').textContent = e.message; } return; }
  showOnly('appView');
  route();
  // Chart library is only needed on the dashboard: fetch it quietly once the app is on screen
  (window.requestIdleCallback || (f => setTimeout(f, 1200)))(() => loadChart());
}

/* ---- Chart.js loads on demand (it used to block the login screen) ---- */
let chartLoading = null;
function loadChart() {
  if (window.Chart) return Promise.resolve(true);
  if (chartLoading) return chartLoading;
  chartLoading = new Promise(res => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.6.1/dist/chart.umd.min.js'; s.async = true;
    s.onload = () => res(true);
    s.onerror = () => { chartLoading = null; s.remove(); res(false); };   // falls back to the built-in bars
    document.head.appendChild(s);
  });
  return chartLoading;
}
const wait = ms => new Promise(r => setTimeout(r, ms));

/* =====================================================================
   3. ROUTER — role-aware navigation
   ===================================================================== */
const NAV = [
  { id: 'dashboard', icon: 'layout-dashboard', label: 'Dashboard', show: () => can('dashboard', 'view') },
  { id: 'wallet', icon: 'hand-coins', label: 'PM Wallet', show: () => can('wallet', 'view') },
  { id: 'bills', icon: 'receipt', label: 'Material Bills', show: () => can('wallet', 'view') },
  { id: 'machines', icon: 'truck', label: 'Machines', show: () => can('wallet', 'view') },
  { id: 'work', icon: 'clipboard', label: 'Daily Work', show: () => can('wallet', 'view') },
  { id: 'store', icon: 'warehouse', label: 'Store', show: () => can('wallet', 'view') },
  { id: 'scrap', icon: 'recycle', label: 'Scrap', show: () => can('wallet', 'view') },
  { id: 'project', icon: 'building', label: 'Project', show: () => can('project', 'view') },
  { id: 'packages', icon: 'package', label: 'Work Packages', show: () => can('packages', 'view') },
  { id: 'budget', icon: 'scale', label: 'Budget & BOQ', show: () => can('budget', 'view') },
  { id: 'expenses', icon: 'receipt', label: 'Expenses', show: () => can('expenses', 'view') },
  { id: 'approvals', icon: 'circle-check-big', label: 'Requests', show: () => can('expenses', 'approve') || can('budget', 'approve') || can('expenses', 'create') },
  { id: 'parties', icon: 'users', label: 'Parties', show: () => can('parties', 'view') },
  { id: 'payments', icon: 'wallet', label: 'Payments', show: () => can('payments', 'view') },
  { id: 'reports', icon: 'chart-column', label: 'Reports', show: () => can('reports', 'view') && !S.me.hideAmounts },
  { id: 'admin', icon: 'settings', label: 'Admin & Settings', show: () => can('admin', 'view') || can('audit', 'view') }
];
const menuCfg = id => (S.app.menu || {})[id] || {};
const navLabel = n => menuCfg(n.id).l || n.label;
const navAll = () => NAV.map((n, i) => ({ n: n, s: menuCfg(n.id).s === undefined ? i : menuCfg(n.id).s, i: i })).sort((a, b) => a.s - b.s || a.i - b.i).map(x => x.n);
const navList = () => navAll().filter(n => n.show() && !(menuCfg(n.id).h && n.id !== 'admin'));
function buildNav() {
  const cur = location.hash.slice(1);
  $('#nav').innerHTML = navList().map(n =>
    `<a class="nav-item ${n.id === cur ? 'active' : ''}" href="#${n.id}">${ic(n.icon)}<span class="nav-label">${esc(navLabel(n))}</span>${n.id === 'approvals' && S.pending ? `<span class="nav-badge">${S.pending}</span>` : ''}</a>`).join('');
}
function route() {
  if (!S.me) return;
  const allowed = navList();
  let id = location.hash.slice(1);
  if (!allowed.some(n => n.id === id)) { id = allowed.length ? allowed[0].id : ''; if (id) { location.replace('#' + id); return; } }
  closeMenu(); buildNav();
  const nav = NAV.find(n => n.id === id);
  $('#pageTitle').textContent = nav ? navLabel(nav) : '';
  const page = $('#page');
  page.className = 'page'; void page.offsetWidth;   // restart the page-in animation
  if (!nav) { page.innerHTML = emptyBox('No modules are assigned to your role', 'Contact the administrator.', 'shield-check'); return; }
  page.innerHTML = '';
  VIEWS[id](page);
  if (Date.now() - S.xAt > 60000 && Object.keys(S.app).some(k => (S.app[k].x || []).length)) {      // added fields filled by others
    S.xAt = Date.now();
    api('extras').then(r => { if (JSON.stringify(r.extras) === JSON.stringify(S.x)) return; S.x = r.extras; if (location.hash.slice(1) === id && !$('.overlay')) VIEWS[id](page); }).catch(() => {});
  }
}
function closeMenu() { $('#sidebar').classList.remove('open'); $('#scrim').classList.remove('show'); }

/* ---- In-app camera: live camera only (no gallery), photo stamped with server time + details ---- */
function stampTime() {
  const d = new Date(Date.now() + (S.skew || 0));
  return pad2(d.getDate()) + '-' + pad2(d.getMonth() + 1) + '-' + d.getFullYear() + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
}
function openCamera(lines) {
  return new Promise((resolve, reject) => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return reject(new Error('The camera is not available on this phone / browser. Open the app in Chrome.'));
    const m = modal('Take photo', `<div class="cam"><video playsinline autoplay muted></video><img class="hidden" alt="Captured photo"></div><div class="err cam-err" role="alert"></div>`,
      `<button class="btn btn-ghost" type="button" data-c="flip">Switch camera</button><button class="btn btn-ghost hidden" type="button" data-c="retake">Retake</button>` +
      `<button class="btn btn-primary" type="button" data-c="snap">${ic('camera')}Capture</button><button class="btn btn-primary hidden" type="button" data-c="use">Use this photo</button>`, 'narrow cam-modal');
    const video = $('video', m.el), img = $('img', m.el), btn = k => $(`[data-c="${k}"]`, m.el);
    let stream = null, facing = 'environment', blob = null, finished = false;
    const stopStream = () => { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; };
    const start = async () => {
      stopStream();
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }); video.srcObject = stream; $('.cam-err', m.el).textContent = ''; }
      catch (e) { $('.cam-err', m.el).textContent = 'Could not open the camera. Allow camera permission in the browser, then try again.'; }
    };
    const finish = val => { if (finished) return; finished = true; stopStream(); m.close(); resolve(val); };
    const mode = shot => { video.classList.toggle('hidden', shot); img.classList.toggle('hidden', !shot); ['snap', 'flip'].forEach(k => btn(k).classList.toggle('hidden', shot)); ['retake', 'use'].forEach(k => btn(k).classList.toggle('hidden', !shot)); };
    $('.modal-x', m.el).onclick = () => finish(null);
    btn('flip').onclick = () => { facing = facing === 'environment' ? 'user' : 'environment'; start(); };
    btn('retake').onclick = () => { blob = null; mode(false); };
    btn('use').onclick = () => finish(new File([blob], 'photo_' + Date.now() + '.jpg', { type: 'image/jpeg' }));
    btn('snap').onclick = () => {
      const w = video.videoWidth, h = video.videoHeight;
      if (!w || !h) return toast('Camera is not ready yet', false);
      const k = Math.min(1, CONFIG.MAX_IMAGE_PX / Math.max(w, h)), cv = document.createElement('canvas');
      cv.width = Math.round(w * k); cv.height = Math.round(h * k);
      const c = cv.getContext('2d');
      c.drawImage(video, 0, 0, cv.width, cv.height);
      const all = [stampTime()].concat((lines || []).filter(Boolean).map(String), [S.me ? S.me.name : '']).filter(Boolean);
      const fs = Math.max(16, Math.round(cv.width / 42)), lh = Math.round(fs * 1.35), pad = Math.round(fs * 0.7), bh = all.length * lh + pad * 2;
      c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(0, cv.height - bh, cv.width, bh);
      c.fillStyle = '#ffffff'; c.textBaseline = 'top';
      all.forEach((t, i) => { c.font = (i === 0 ? '700 ' : '600 ') + fs + 'px system-ui, sans-serif'; c.fillText(t, pad, cv.height - bh + pad + i * lh, cv.width - pad * 2); });
      cv.toBlob(b => { blob = b; img.src = URL.createObjectURL(b); mode(true); }, 'image/jpeg', 0.88);
    };
    start();
  });
}

/* =====================================================================
   4. FORMS — schema-driven modal form with validation, draft, double-submit guard
   field: { name, label, type, required, options, optionsFn, dependsOn, showIf, hint, wide, min, compute }
   ===================================================================== */
function optHtml(options, val, placeholder) {
  const list = (options || []).map(o => (typeof o === 'object' ? o : { v: o, l: o }));
  if (val !== '' && val != null && !list.some(o => String(o.v) === String(val))) list.push({ v: val, l: val });
  return `<option value="">${esc(placeholder || 'Select')}</option>` + list.map(o => `<option value="${esc(o.v)}" ${String(o.v) === String(val) ? 'selected' : ''}>${esc(o.l)}</option>`).join('');
}
/* ---- Money already lying with a party: shown in the bill forms and used by itself ---- */
let ADV = {};
const loadAdv = async () => { try { ADV = (await api('advances')).advances || {}; } catch (e) { ADV = {}; } };
const advLine = total => ({ name: 'advInfo', type: 'info', showIf: v => ADV[v.PartyID] > 0, compute: v => { const a = ADV[v.PartyID] || 0, u = Math.min(a, total(v)); return 'Already given to this party: ' + money(a) + (u > 0 ? ' · ' + money(u) + ' of this bill will be settled from it' : ''); } });
/* ---- Supplier rates: set by the owner in Parties → Rates, else that supplier's last bill rate ---- */
let RATES = {};
const loadRates = async () => { try { const r = await api('partyRates'); RATES = r.rates || {}; return r; } catch (e) { RATES = {}; return {}; } };
const rateOf = (party, item) => (RATES[party] || {})[item];
async function ratesForm(party) {
  let st, pr;
  try { st = await api('store', {}); pr = await api('partyRates'); } catch (e) { return toast(e.message, false); }
  const mine = (pr.rates || {})[party.PartyID] || {}, items = st.items;
  formModal({
    title: 'Rates — ' + party.Name, cls: 'narrow',
    values: { rates: Object.keys(mine).filter(id => items.some(i => i.id === id)).map(id => ({ itemId: id, qty: 1, rate: mine[id].rate })) },
    fields: [{ name: 'rates', label: 'Material and rate', type: 'rows', rate: true, noQty: true, wide: true, options: () => items.map(i => ({ v: i.id, l: i.name + ' (' + i.unit + ')' })), placeholder: 'Select material', addLabel: 'Material',
      hint: 'This rate fills in by itself in new material bills. Old bills do not change.',
      addItem: cb => storeItemForm(null, (id, x) => { items.push({ id: id, name: x.Name, unit: x.Unit }); cb(id); }),
      rowInfo: r => { const i = items.find(x => x.id === r.itemId), m = mine[r.itemId]; return i ? 'per ' + i.unit + (m && !m.set ? ' · from the last bill, Save to fix it' : '') : ''; } }],
    validate: v => { for (const r of v.rates) { if (!r.itemId) return 'Select the material'; if (!(r.rate > 0)) return 'Enter the rate'; } return null; },
    onSubmit: async v => { await api('savePartyRates', { partyId: party.PartyID, rates: v.rates.map(r => ({ itemId: r.itemId, rate: r.rate })) }); toast('Rates saved'); }
  });
}
const leftOf = (v, rest) => Math.round((rest - Math.min(ADV[v.PartyID] || 0, Math.max(0, rest))) * 100) / 100;      // after the advance is used
const savedMsg = (msg, r) => msg + (r && r.adjusted > 0 ? ' · ' + money(r.adjusted) + ' settled from advance' : '');
/* ---- Party dropdown: the usual type for this form comes first, "+ New party" adds without leaving the form ---- */
// only = just that type (plus the one already chosen). Otherwise grouped under headings, the usual type first.
function partyHtml(f, v) {
  const byName = (a, b) => a.name.localeCompare(b.name), opt = p => `<option value="${esc(p.id)}" ${p.id === v ? 'selected' : ''}>${esc(p.name)}</option>`;
  const head = `<option value="">${esc(f.placeholder || 'Select')}</option>`;
  if (f.only) return head + S.parties.filter(p => p.type === f.party || p.id === v).sort(byName).map(opt).join('');
  const types = Array.from(new Set([f.party].concat(cfgVals('PartyType'), S.parties.map(p => p.type))));
  return head + types.map(t => { const l = S.parties.filter(p => p.type === t).sort(byName); return l.length ? `<optgroup label="${esc(t)}">${l.map(opt).join('')}</optgroup>` : ''; }).join('');
}
const canAddParty = () => canEntry() || can('parties', 'create');
function quickPartyForm(type, done) {
  const types = cfgVals('PartyType');
  formModal({
    title: 'New party', cls: 'narrow', values: { PartyType: types.indexOf(type) > -1 ? type : '' },
    fields: [{ name: 'Name', label: 'Name', required: true, wide: true }, { name: 'PartyType', label: 'Type', type: 'select', required: true, options: types }, { name: 'Phone', label: 'Phone', max: 20 }],
    onSubmit: async v => {
      const r = await api('quickParty', v);
      if (!S.parties.some(p => p.id === r.party.id)) S.parties.push(r.party);
      toast(r.existing ? 'Already in the list — selected' : 'Party added'); done(r.party);
    }
  });
}
/* ---- Forms as set by the admin (Admin & Settings → Forms) ----
   L = the calculation needs it: only the name can change · R = name + required · O = everything · P = photo, required by default · p = photo, optional by default */
const FORM_DEFS = {
  bill: ['Material Bill', 'PurchaseDate:Date:L|PartyID:Supplier:L|InvoiceNo:Bill / challan no.:O|LocationID:For location:L|Lines:Material, quantity and rate:L|TaxAmount:GST amount:O|OtherAmount:Transport / loading:O|Photos:Bill / challan photos (1 to 5):P|Remarks:Remarks:O'],
  billPay: ['Material Bill – Pay', 'date:Date:L|amount:Amount:L|mode:Payment mode:L|account:Paid from account:L|referenceNo:Reference / UTR / Cheque No.:O|photos:Receipt photos (1 to 5):P'],
  walletExpense: ['Work / Other Expense (PM)', 'ExpenseDate:Date:L|PartyID:Paid To:L|SubCategory:Item (what was it?):L|Category:Category (fills itself):L|LocationID:Location:L|Basis:Paid by:L|Qty:Quantity:L|Unit:Unit:L|Rate:Rate (per unit):L|Amount:Amount:L|Description:What was it for?:L|BillLinks:Bill photos (optional, up to 5):p'],
  expense: ['Expense (owner)', 'ExpenseDate:Expense Date:L|Category:Category:L|SubCategory:Sub-category:R|PackageID:Work Package:O|LocationID:Location:O|PartyID:Party:R|PaidTo:Paid To (if no party):O|Description:Description:L|BaseAmount:Amount (before tax):L|TaxAmount:Tax Amount:O|InvoiceNo:Invoice / Bill No.:O|InvoiceDate:Invoice Date:O|BillLink:Bill / Receipt (photo or PDF):p|PayType:Payment:L|PayNow:Amount paid now:L|PayMode:Payment mode:L|PayAccount:Paid from account:L|PayRef:Reference / UTR / Cheque No.:O'],
  payment: ['Payment', 'Type:Entry Type:L|PaymentDate:Date:L|RefID:Expense to Pay:L|PartyID:Party:L|Party:Received From:L|Amount:Amount:L|Mode:Payment Mode:L|Account:Account:L|ToAccount:To Account:L|ReferenceNo:Reference / UTR / Cheque No.:O|Remarks:Remarks:O'],
  fund: ['Give Funds to PM', 'ReceivedBy:Project Manager:L|FundDate:Date:L|Amount:Amount:L|Mode:Mode:L|Account:Paid from account:R|Remarks:Remarks:O'],
  fundRequest: ['Request Funds', 'Amount:Amount needed:L|Purpose:Purpose:L'],
  party: ['Party', 'PartyType:Party Type:L|Name:Name:L|ContactPerson:Contact Person:O|Phone:Phone:O|Trade:Trade:O|GSTIN:GSTIN:O|Address:Address:O|PaymentTermsDays:Payment Terms (days):O|OpeningBalance:Opening Payable Balance:O'],
  storeItem: ['Store Item', 'Name:Item name:L|Unit:Unit:L|ExpItem:Expense item (for reports):L|OpeningQty:Opening stock:R|MinStock:Low stock alert:O'],
  stockIn: ['Stock IN without bill', 'TxnDate:Date:L|ItemID:Item:L|Qty:Quantity:L|PartyID:Supplier:L|Remarks:Remarks:O|Source:Challan no.:O|Photo:Challan / material photo:P'],
  stockOut: ['Stock OUT', 'TxnDate:Date:L|ItemID:Item:L|Qty:Quantity:L|LocationID:Issued to (location):L|Remarks:Reason:L'],
  dailyWork: ['Daily Work', 'WorkDate:Date:L|LocationID:Location:L|Title:Work done:L|Description:Description:O|Materials:Material used (auto-deducted from store):L'],
  scrap: ['Scrap Sale', 'SaleDate:Date:L|Material:Scrap material:L|Qty:Quantity:L|Unit:Unit:L|Rate:Rate (per unit):L|PartyID:Buyer (scrap dealer):L|Mode:Payment mode:L|Slip:Slip / weighbridge photo:P|Remarks:Remarks:O'],
  machine: ['Machine', 'Name:Machine name:L|Type:Billed by:L|Item:Expense item:L|PartyID:Machine owner:L|Rate:Rate (per hour / per trip):L'],
  machineStart: ['Machine – Start', 'locationId:Location:L|reading:Meter reading (now):L|photo:Meter photo:P'],
  machineStop: ['Machine – Stop', 'reading:Meter reading (now):L|photo:Meter photo:P|manual:Hours run (your count):L'],
  machineTrip: ['Machine – Trips', 'date:Date:L|locationId:Location:L|trips:Number of trips:L|photo:Photo (slip / machine):P|remarks:Remarks:O'],
  machinePay: ['Machine – Payment', 'ExpenseDate:Date:L|Amount:Amount:L|LocationID:Location:L|PartyID:Paid to:L|Description:Description:L|BillLinks:Bill / receipt photos (1 to 5):P'],
  project: ['Project', 'ProjectName:Project Name:L|Location:Site Address:O|ProjectType:Project Type:O|Status:Status:O|PlotArea:Plot Area (sq.ft):O|BuiltUpArea:Built-up Area (sq.ft):O|Floors:Floors:O|PlannedStart:Planned Start:O|ActualStart:Actual Start:O|TargetCompletion:Target Completion:O|ActualCompletion:Actual Completion:O|InitialBudget:Initial Approved Budget:O|Contingency:Contingency Amount:O'],
  location: ['Location', 'DisplayName:Display Name:L|Block:Block:O|Floor:Floor:O|Zone:Zone:O'],
  package: ['Work Package', 'Name:Package Name:L|Category:Budget Category:L|Mode:Execution Mode:L|LocationID:Location:O|Status:Status:R|BudgetAmount:Package Budget:O|PlannedStart:Planned Start:O|PlannedEnd:Planned End:O|Remarks:Remarks:O'],
  boq: ['BOQ Item', 'ItemCode:Item Code:O|Category:Budget Category:L|Description:Description:L|Specification:Specification:O|Unit:Unit:L|LocationID:Location:O|EstQty:Estimated Quantity:L|Rate:Rate:L']
};
const formDef = id => FORM_DEFS[id][1].split('|').map(x => { const p = x.split(':'); return { n: p[0], l: p[1], k: p[2] }; });
const formCfg = id => { const c = S.app['form:' + id] || {}; return { f: c.f || {}, x: c.x || [] }; };
const FIELD_TYPES = [{ v: 'text', l: 'Text' }, { v: 'textarea', l: 'Long text' }, { v: 'number', l: 'Number' }, { v: 'date', l: 'Date' }, { v: 'select', l: 'Dropdown (choices)' }, { v: 'file', l: 'Photo / PDF' }];
function formFields(o) {
  const c = formCfg(o.form), def = {};
  formDef(o.form).forEach(d => { def[d.n] = d; });
  return o.fields.map(f => {
    const d = def[f.name], m = c.f[f.name]; if (!d || !m) return f;
    const n = Object.assign({}, f);
    if (d.k !== 'L') {
      if (m.r !== undefined) n.required = !!m.r;
      if (m.h && d.k !== 'R') { n.off = true; n.required = false; }
      if (/^p$/i.test(d.k) && !!n.required !== !!f.required) { n.label = n.required ? n.label.replace('(optional, up to 5)', '(1 to 5)') : n.label.replace('(1 to 5)', '(optional, up to 5)'); if (n.required) n.hint = ''; }
    }
    if (m.l) n.label = m.l;
    return n;
  }).concat(c.x.map(x => ({ name: 'x_' + x.id, label: x.l, type: x.t === 'text' ? undefined : x.t, options: x.o, required: !!x.r, extra: x.id, max: 200 })));
}
// Columns for the added fields, used by every list and its CSV
const xFields = forms => [].concat(...[].concat(forms).map(id => formCfg(id).x));
const xVal = (id, f) => { const v = (S.x[id] || {})[f.id]; return v === undefined || v === '' ? '' : (f.t === 'date' ? fmtDate(v) : v); };
const xHtml = (id, f) => { const v = xVal(id, f); return v === '' ? '—' : (f.t === 'file' ? linkChip(v, 'Open') : esc(v)); };
const xCols = (forms, k) => xFields(forms).map(f => ({ k: k, label: f.l, wrap: true, html: v => xHtml(v, f), fmt: v => xVal(v, f) }));
const xHead = forms => xFields(forms).map(f => f.l);
const xRow = (forms, id) => xFields(forms).map(f => xVal(id, f));
const xText = (forms, id) => xFields(forms).filter(f => xVal(id, f) !== '').map(f => `<small class="sub">${esc(f.l)}: ${xHtml(id, f)}</small>`).join('');

function formModal(o) {
  if (o.form) {
    o.fields = formFields(o);
    const old = S.x[o.recId] || {}, xv = {};
    formCfg(o.form).x.forEach(x => { if (old[x.id] !== undefined) xv['x_' + x.id] = old[x.id]; });
    o.values = Object.assign(xv, o.values || {});
  }
  const isNew = !o.values || !o.editing;
  const dKey = o.draftKey && isNew ? 'draft_' + o.draftKey : null;
  let draft = null;
  if (dKey) { try { draft = JSON.parse(localStorage.getItem(dKey) || 'null'); } catch (e) {} }
  const vals = Object.assign({}, o.values || {}, draft ? draft.v : {});
  const requestKey = (draft && draft.rk) || uid();
  const buttons = o.buttons || [{ label: 'Save', primary: true }];

  const rowHtml = (f, r) => `<div class="row-item${f.rate ? ' rated' : ''}"${f.noQty ? ' style="grid-template-columns:1fr auto"' : ''}><select class="input" data-ri>${optHtml(f.options(), r.itemId || '', f.placeholder || 'Select')}</select>` +
    `<input class="input" type="${f.noQty ? 'hidden' : 'number'}" step="any" min="0" inputmode="decimal" data-rq placeholder="Qty" value="${esc(r.qty == null ? '' : r.qty)}">` +
    (f.rate ? `<input class="input" type="number" step="any" min="0" inputmode="decimal" data-rr placeholder="Rate" value="${esc(r.rate == null ? '' : r.rate)}">` : '') +
    `<button class="btn btn-ghost sm" type="button" data-rmrow aria-label="Remove row">&times;</button>${f.rate ? '<small class="row-info" data-rinfo></small>' : ''}</div>`;
  const readRow = r => Object.assign({ itemId: $('[data-ri]', r).value, qty: $('[data-rq]', r).value === '' ? '' : Number($('[data-rq]', r).value) }, $('[data-rr]', r) ? { rate: $('[data-rr]', r).value === '' ? '' : Number($('[data-rr]', r).value) } : {});
  const fieldHtml = f => {
    const v = vals[f.name] == null ? '' : vals[f.name];
    const lbl = `<span class="lbl">${esc(f.label)}${f.required ? ' <span class="req">*</span>' : ''}</span>`;
    if (f.type === 'info') return `<div class="field wide" data-f="${f.name}"><div class="info-line" data-info="${f.name}"></div></div>`;
    if (f.type === 'rows') return `<div class="field wide" data-f="${f.name}">${lbl}<div class="rows" data-rows="${f.name}">${(Array.isArray(v) && v.length ? v : [{}]).map(r => rowHtml(f, r)).join('')}</div>` +
      `<button class="btn btn-ghost sm" type="button" data-addrow="${f.name}">${ic('plus')}${esc(f.addLabel || 'Add row')}</button>${f.addItem ? `<button class="btn-link" type="button" data-newitem="${f.name}">+ New item</button>` : ''}${f.hint ? `<small class="muted">${esc(f.hint)}</small>` : ''}</div>`;
    if (f.type === 'checkbox') return `<label class="field check ${f.wide ? 'wide' : ''}" data-f="${f.name}"><input type="checkbox" name="${f.name}" ${v === true || v === 'TRUE' ? 'checked' : ''}>${lbl}</label>`;
    let inp;
    if (f.type === 'select') inp = `<select class="input" name="${f.name}">${f.party ? partyHtml(f, v) : optHtml(f.optionsFn ? f.optionsFn(vals) : f.options, v, f.placeholder)}</select>` +
      (f.party && canAddParty() ? `<button class="btn-link" type="button" data-addparty="${f.name}">+ New party</button>` : '');
    else if (f.type === 'textarea') inp = `<textarea class="input" name="${f.name}" maxlength="500">${esc(v)}</textarea>`;
    else if (f.type === 'file' || f.type === 'files') {
      const multi = f.type === 'files';
      const saved = multi ? (Array.isArray(v) && v.length ? `<small class="muted">${v.length} saved: ${billChips(v)} Adding new photos will replace these.</small>` : '')
        : (v ? `<small><a href="${esc(v)}" target="_blank" rel="noopener">View saved photo</a></small>` : '');
      inp = `<div class="cam-field"><button class="btn ${f.camera ? 'btn-primary' : 'btn-ghost'}" type="button" data-cam="${f.name}">${ic('camera')}${f.camera ? 'Take photo' : 'Camera'}</button>` +
        (f.camera ? '' : `<input class="input" type="file" name="${f.name}" ${multi ? 'multiple ' : ''}accept="image/jpeg,image/png,application/pdf">`) +
        `</div><div class="cam-thumbs" data-thumbs="${f.name}"></div>${saved}`;
    }
    else inp = `<input class="input" type="${f.type || 'text'}" name="${f.name}" value="${esc(v)}" ${f.type === 'number' ? 'step="any" min="0" inputmode="decimal"' : ''} ${f.type === 'date' && f.maxToday ? `max="${today()}"` : ''} ${f.type === 'password' ? 'inputmode="numeric" autocomplete="new-password"' : ''} maxlength="${f.max || 200}">`;
    const tag = f.type === 'file' || f.type === 'files' || f.party ? 'div' : 'label';
    return `<${tag} class="field ${f.wide || f.type === 'textarea' || (tag === 'div' && !f.party) ? 'wide' : ''}" data-f="${f.name}">${lbl}${inp}${f.hint ? `<small class="muted">${esc(f.hint)}</small>` : ''}</${tag}>`;
  };

  const m = modal(o.title,
    (draft ? '<div class="note">Unsaved draft restored.</div>' : '') + `<form class="form-grid" novalidate>${o.fields.map(fieldHtml).join('')}</form>`,
    `<button class="btn btn-ghost" type="button" data-x="cancel">Cancel</button>` + buttons.map((b, i) => `<button class="btn ${b.primary ? 'btn-primary' : 'btn-ghost'}" type="button" data-b="${i}">${esc(b.label)}</button>`).join(''),
    o.cls);
  const form = $('form', m.el);

  const collect = () => {
    const out = {};
    o.fields.forEach(f => {
      if (f.type === 'info') return;
      if (f.type === 'rows') {
        out[f.name] = $$(`[data-rows="${f.name}"] .row-item`, form).map(readRow)
          .filter(x => x.itemId || (x.qty !== '' && !f.noQty) || (x.rate !== undefined && x.rate !== ''));
        return;
      }
      const el = form.elements[f.name];
      if (!el) return;
      if (f.type === 'checkbox') out[f.name] = el.checked;
      else if (f.type === 'file') out[f.name] = vals[f.name] || '';
      else if (f.type === 'files') out[f.name] = Array.isArray(vals[f.name]) ? vals[f.name] : [];
      else if (f.type === 'number') out[f.name] = el.value === '' ? '' : Number(el.value);
      else out[f.name] = el.value.trim();
    });
    return out;
  };
  const setValue = (name, v) => {
    const el = form.elements[name]; if (el) el.value = v == null ? '' : v;
    o.fields.filter(f => f.dependsOn === name).forEach(f => { form.elements[f.name].innerHTML = optHtml(f.optionsFn(collect()), '', f.placeholder); });
  };
  const sync = changed => {
    o.fields.filter(f => f.autoRate).forEach(f => {            // supplier / material picked → rate fills itself; a typed rate is left alone
      const rows = $$('[data-rows="' + f.name + '"] .row-item', form), val = n => (form.elements[n] ? form.elements[n].value : ''), v = { PartyID: val('PartyID') };
      if (changed === 'PartyID' && rows.length === 1 && !$('[data-ri]', rows[0]).value) $('[data-ri]', rows[0]).value = f.autoItem(v) || '';
      rows.forEach(r => {
        const id = $('[data-ri]', r).value, rr = $('[data-rr]', r), moved = !!rr.dataset.item && rr.dataset.item !== id;
        if (changed && id && (moved || ((changed === 'PartyID' || changed === '_item') && (rr.value === '' || rr.dataset.auto === '1')))) { const x = f.autoRate(id, v); rr.value = x; rr.dataset.auto = x ? '1' : ''; }
        rr.dataset.item = id;
      });
    });
    let v = collect();
    o.fields.forEach(f => {
      if (f.dependsOn && (!changed || changed === f.dependsOn)) {
        const el = form.elements[f.name], keep = changed ? '' : v[f.name];
        el.innerHTML = optHtml(f.optionsFn(v), keep, f.placeholder);
      }
    });
    if (changed && o.onChange) o.onChange(v, setValue, changed);
    v = collect();
    o.fields.forEach(f => {
      const wrap = $(`[data-f="${f.name}"]`, form);
      if (f.showIf || f.off) wrap.classList.toggle('hidden', !!f.off || !f.showIf(v));
      if (f.type === 'info') $('[data-info]', wrap).textContent = f.compute(v);
      if (f.rowInfo) $$('.row-item', wrap).forEach(r => { const i = $('[data-rinfo]', r), x = readRow(r); i.textContent = f.rowInfo(x, v); i.classList.toggle('txt-bad', !!(f.rowWarn && f.rowWarn(x, v))); });
    });
    if (dKey && changed) { try { localStorage.setItem(dKey, JSON.stringify({ v: v, rk: requestKey })); } catch (e) {} }
  };
  const evName = e => e.target.name || (e.target.matches('[data-ri]') ? '_item' : '_rows');
  form.addEventListener('input', e => { if (e.target.matches('[data-rr]')) e.target.dataset.auto = ''; sync(evName(e)); });
  form.addEventListener('change', e => sync(evName(e)));
  form.addEventListener('submit', e => e.preventDefault());
  const cam = {};                                   // photos taken with the in-app camera, per field
  const drawThumbs = name => {
    const host = $(`[data-thumbs="${name}"]`, form); if (!host) return;
    host.innerHTML = (cam[name] || []).map((fl, i) => `<span class="cam-thumb"><img src="${URL.createObjectURL(fl)}" alt="Photo ${i + 1}"><button type="button" data-rm="${name}|${i}" aria-label="Remove photo">&times;</button></span>`).join('');
  };
  form.addEventListener('click', async e => {
    const ar = e.target.closest('[data-addrow]');
    if (ar) { const fr = o.fields.find(x => x.name === ar.dataset.addrow); $(`[data-rows="${fr.name}"]`, form).insertAdjacentHTML('beforeend', rowHtml(fr, {})); return; }
    const np = e.target.closest('[data-addparty]');
    if (np) {
      const pf = o.fields.find(x => x.name === np.dataset.addparty);
      return quickPartyForm(pf.party, p => { form.elements[pf.name].innerHTML = partyHtml(pf, p.id); sync(pf.name); });
    }
    const rr = e.target.closest('[data-rmrow]');
    if (rr) { rr.closest('.row-item').remove(); sync('_rows'); return; }
    const ni = e.target.closest('[data-newitem]');
    if (ni) {
      const rf = o.fields.find(x => x.name === ni.dataset.newitem);
      return rf.addItem(id => {                       // new item → goes into the first empty row
        const host = $(`[data-rows="${rf.name}"]`, form);
        $$('[data-ri]', host).forEach(s => { s.innerHTML = optHtml(rf.options(), s.value, rf.placeholder); });
        let s = $$('[data-ri]', host).find(x => !x.value);
        if (!s) { host.insertAdjacentHTML('beforeend', rowHtml(rf, {})); s = $$('[data-ri]', host).pop(); }
        s.value = id; sync('_rows');
      });
    }
    const rm = e.target.closest('[data-rm]');
    if (rm) { const p = rm.dataset.rm.split('|'); cam[p[0]].splice(+p[1], 1); return drawThumbs(p[0]); }
    const b = e.target.closest('[data-cam]'); if (!b) return;
    const f = o.fields.find(x => x.name === b.dataset.cam), el = form.elements[f.name];
    const max = f.type === 'files' ? (f.maxFiles || 5) : 1;
    if (f.type === 'files' && (cam[f.name] || []).length + (el && el.files ? el.files.length : 0) >= max) return toast('Maximum ' + max + ' photos', false);
    try {
      const file = await openCamera(f.stamp ? f.stamp(collect()) : [o.title]);
      if (!file) return;
      cam[f.name] = f.type === 'file' ? [file] : (cam[f.name] || []).concat([file]);
      drawThumbs(f.name);
    } catch (x) { toast(x.message, false); }
  });
  sync(null);

  const cancel = () => { if (dKey) localStorage.removeItem(dKey); m.close(); };   // explicit cancel discards the draft
  $('[data-x=cancel]', m.el).onclick = cancel;
  $('.modal-x', m.el).onclick = cancel;

  let submitting = false;
  const submit = async btnIdx => {
    if (submitting) return;                       // double-submit guard
    const v = collect();
    let bad = null;
    o.fields.forEach(f => {
      const wrap = $(`[data-f="${f.name}"]`, form), hidden = wrap.classList.contains('hidden');
      let msg = null;
      if (!hidden && ['info', 'checkbox', 'file', 'files', 'rows'].indexOf(f.type) === -1) {
        if (f.required && (v[f.name] === '' || v[f.name] == null)) msg = f.label + ' is required';
        else if (f.type === 'number' && v[f.name] !== '' && (!isFinite(v[f.name]) || v[f.name] < 0)) msg = f.label + ' must be a valid number';
        else if (f.type === 'number' && f.positive && !(v[f.name] > 0)) msg = f.label + ' must be greater than zero';
      }
      const fel = form.elements[f.name], picked = (fel && fel.files ? fel.files.length : 0) + (cam[f.name] || []).length;
      if (!hidden && f.type === 'file' && f.required && !picked && !vals[f.name]) msg = f.label + ' is required';
      if (!hidden && f.type === 'files') {
        const n = picked || (vals[f.name] || []).length, max = f.maxFiles || 5;
        if (f.required && n < 1) msg = f.label + ' is required';
        else if (n > max) msg = 'Maximum ' + max + ' files allowed';
      }
      if (hidden && f.type !== 'info' && !(f.off && (!f.showIf || f.showIf(v)))) v[f.name] = f.type === 'checkbox' ? false : '';
      wrap.classList.toggle('invalid', !!msg);
      if (msg && !bad) bad = msg;
    });
    if (!bad && o.validate) bad = o.validate(v);
    if (bad) return toast(bad, false);
    submitting = true;
    const all = $$('[data-b]', m.el), btn = all[btnIdx];
    all.forEach(b => { b.disabled = true; }); busy(btn, true);
    try {
      for (const f of o.fields) {
        if (f.type !== 'file' && f.type !== 'files') continue;
        const el = form.elements[f.name];
        const files = (el && el.files ? Array.from(el.files) : []).concat(cam[f.name] || []);
        if (!files.length) continue;
        const urls = [];
        for (const file of files) urls.push(await uploadFile(file));
        v[f.name] = f.type === 'file' ? urls[0] : urls; vals[f.name] = v[f.name];
        if (el) el.value = '';
        cam[f.name] = []; drawThumbs(f.name);
      }
      if (o.fields.some(f => f.extra)) {                  // added fields travel separately and are saved in the ExtraData sheet
        const x = {}; o.fields.forEach(f => { if (f.extra) { x[f.extra] = v[f.name]; delete v[f.name]; } });
        XTRA = { form: o.form, v: x };
      }
      await o.onSubmit(v, buttons[btnIdx], requestKey);
      if (dKey) localStorage.removeItem(dKey);
      m.close();
    } catch (e) {
      toast(e.message, false);                    // form stays open with all data intact
    } finally { XTRA = null; submitting = false; busy(btn, false); all.forEach(b => { b.disabled = false; }); }
  };
  $$('[data-b]', m.el).forEach((b, i) => { b.onclick = () => submit(i); });
  return m;
}

/* =====================================================================
   5. TABLES — paginated list with search, filters, export
   col: { k, label, num, fmt(v,row) → text, html(v,row) → html }
   ===================================================================== */
function tableHtml(cols, rows, actions, foot) {
  return `<div class="tbl-wrap"><table class="tbl stack"><thead><tr>${cols.map(c => `<th class="${c.num ? 'num' : ''}">${esc(c.label)}</th>`).join('')}${actions ? '<th class="acts"></th>' : ''}</tr></thead>
    <tbody>${rows.map((row, i) => `<tr>${cols.map(c => `<td class="${c.num ? 'num' : ''}${c.wrap ? ' wrap' : ''}" data-label="${esc(c.label)}"><span class="cell">${c.html ? c.html(row[c.k], row) : esc(c.fmt ? c.fmt(row[c.k], row) : row[c.k])}</span></td>`).join('')}${actions ? `<td class="acts">${actions(row).map((a, j) => `<button class="btn-link ${a.danger ? 'danger' : ''}" type="button" data-i="${i}" data-j="${j}">${esc(a.label)}</button>`).join('')}</td>` : ''}</tr>`).join('')}</tbody>${foot || ''}</table></div>`;
}
function listView(host, o) {
  const st = { page: 1, q: '', filters: Object.assign({}, o.fixed || {}), from: '', to: '', rows: [] };
  host.innerHTML = `<div class="toolbar">
      <div class="search-box">${ic('search')}<input class="input search" type="search" placeholder="Search"></div>
      ${(o.filters || []).map(f => `<select class="input sm" data-filter="${f.k}"><option value="">${esc(f.label)}: All</option>${f.options.map(x => `<option>${esc(x)}</option>`).join('')}</select>`).join('')}
      ${o.dates ? '<label class="date-f">From<input class="input sm" type="date" data-d="from"></label><label class="date-f">To<input class="input sm" type="date" data-d="to"></label>' : ''}
      <span class="spacer"></span>
      ${o.canExport ? `<button class="btn btn-ghost" type="button" data-x="csv">${ic('download')}Export CSV</button><button class="btn btn-ghost" type="button" data-x="print">${ic('printer')}Print</button>` : ''}
      ${o.onAdd ? `<button class="btn btn-primary" type="button" data-x="add">${ic('plus')}${esc(o.addLabel || 'Add')}</button>` : ''}
    </div><div class="lv-body"></div>`;
  const body = $('.lv-body', host);
  const query = extra => Object.assign({ entity: o.entity, page: st.page, q: st.q, filters: st.filters, from: st.from, to: st.to }, extra || {});
  let seq = 0;
  function show(r, quiet) {
    st.rows = r.rows;
    body.classList.toggle('quiet', !!quiet);
    if (!r.rows.length) { body.innerHTML = emptyBox('No records found', st.q || st.from || st.to || Object.keys(st.filters).some(k => st.filters[k]) ? 'Try a different search or filter.' : (o.onAdd ? 'Use the button above to add the first one.' : '')); return; }
    const pages = Math.ceil(r.total / r.pageSize) || 1;
    body.innerHTML = tableHtml(o.cols.filter(c => !c.csvOnly), r.rows, o.actions) + `<div class="pager"><button class="btn btn-ghost" type="button" data-p="-1" ${r.page <= 1 ? 'disabled' : ''}>${ic('chevron-left')}Previous</button><span class="muted">Page ${r.page} of ${pages} · ${r.total} records</span><button class="btn btn-ghost" type="button" data-p="1" ${r.page >= pages ? 'disabled' : ''}>Next${ic('chevron-right')}</button></div>`;
  }
  async function load() {
    const my = ++seq, q = query(), hit = cached('list', q);
    if (hit) show(hit); else body.innerHTML = skeleton();        // recent data → shown instantly
    try {
      const r = await api('list', q);
      if (my !== seq || !host.isConnected) return;               // a newer search / page already started
      if (hit && JSON.stringify(hit) === JSON.stringify(r)) return;
      show(r, !!hit);
    } catch (e) { if (my === seq && !hit) body.innerHTML = errorBox(e.message); }
  }
  body.addEventListener('click', e => {
    if (e.target.closest('[data-retry]')) return load();
    const a = e.target.closest('[data-i]');
    if (a) { const row = st.rows[+a.dataset.i]; return o.actions(row)[+a.dataset.j].fn(row); }
    const p = e.target.closest('[data-p]');
    if (p) { st.page += +p.dataset.p; load(); }
  });
  let timer;
  $('.search', host).addEventListener('input', e => { clearTimeout(timer); timer = setTimeout(() => { st.q = e.target.value.trim(); st.page = 1; load(); }, 350); });
  $$('[data-filter]', host).forEach(el => { el.onchange = () => { st.filters[el.dataset.filter] = el.value; st.page = 1; load(); }; });
  $$('[data-d]', host).forEach(el => { el.onchange = () => { st[el.dataset.d] = el.value; st.page = 1; load(); }; });
  const add = $('[data-x=add]', host); if (add) add.onclick = () => o.onAdd();
  const pr = $('[data-x=print]', host); if (pr) pr.onclick = () => window.print();
  const csv = $('[data-x=csv]', host);
  if (csv) csv.onclick = async () => {
    busy(csv, true);
    try {
      const r = await api('list', query({ all: 1 }));
      exportCSV(o.entity, o.cols.map(c => c.label), r.rows.map(row => o.cols.map(c => (c.num || !c.fmt) ? row[c.k] : c.fmt(row[c.k], row))));
    } catch (e) { toast(e.message, false); } finally { busy(csv, false); }
  };
  load();
  return { reload: load };
}
function tabs(host, items) {
  host.innerHTML = `<div class="tabs">${items.map((t, i) => `<button class="tab" type="button" data-t="${i}">${esc(t.label)}</button>`).join('')}</div><div class="tab-body fade-in"></div>`;
  const body = $('.tab-body', host);
  const open = i => { $$('.tab', host).forEach((b, j) => b.classList.toggle('active', i === j)); body.innerHTML = ''; body.dataset.open = uid(); items[i].render(body); };
  $$('.tab', host).forEach((b, i) => { b.onclick = () => open(i); });
  if (items.length) open(0);
}
async function removeRow(action, payload, message, reload) {
  if (!(await confirmBox('Delete', message, { yes: 'Delete', danger: true }))) return;
  try { await api(action, payload); toast('Deleted'); await reload(); } catch (e) { toast(e.message, false); }
}

/* =====================================================================
   6. VIEWS
   ===================================================================== */
const VIEWS = {};

/* ---------------- Dashboard ---------------- */
let dashChart = null;
const compact = v => { v = Number(v) || 0; return v >= 1e7 ? '₹' + (v / 1e7).toFixed(1) + ' Cr' : v >= 1e5 ? '₹' + (v / 1e5).toFixed(1) + ' L' : v >= 1e3 ? '₹' + Math.round(v / 1e3) + 'K' : '₹' + v; };
const monthLabel = k => ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+k.slice(5) - 1] + ' ' + k.slice(2, 4);
function countUp(root) {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $$('[data-count]', root).forEach(el => {
    const end = Number(el.dataset.count), isMoney = el.dataset.fmt === 'money', show = v => { el.textContent = isMoney ? money(v) : String(v); };
    if (!end) return;
    const t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 750), e = 1 - Math.pow(1 - k, 3); if (k < 1) { show(Math.round(end * e)); requestAnimationFrame(step); } else show(end); };
    requestAnimationFrame(step);
  });
}
VIEWS.dashboard = async page => {
  // Show the last dashboard instantly (if recent), then refresh it quietly
  const hit = cached('dashboard');
  if (hit) renderDash(page, hit); else page.innerHTML = skeleton(5);
  const chartReady = loadChart();
  let d;
  try { d = await api('dashboard'); } catch (e) {
    if (hit) return;                                      // keep showing the last figures
    page.innerHTML = errorBox(e.message); $('[data-retry]', page).onclick = () => VIEWS.dashboard(page); return;
  }
  if (location.hash.slice(1) !== 'dashboard' || !page.isConnected) return;   // user moved to another page
  if (hit && JSON.stringify(hit) === JSON.stringify(d)) return;             // nothing changed
  if (!window.Chart) await Promise.race([chartReady, wait(1500)]);
  if (location.hash.slice(1) !== 'dashboard') return;                      // user moved away while the chart was loading
  renderDash(page, d, !!hit);
};
function renderDash(page, d, quiet) {
  S.pending = d.pending; buildNav();
  if (dashChart) { dashChart.destroy(); dashChart = null; }
  const kpi = (icon, label, value, sub, link, fmt) => `<div class="kpi ${link ? 'link' : ''}" ${link ? `data-go="${link}"` : ''}><span class="kpi-ic">${ic(icon)}</span><div class="k-label">${esc(label)}</div><div class="k-value" data-count="${Number(value) || 0}" data-fmt="${fmt || 'int'}">${esc(fmt === 'money' ? money(value) : value)}</div>${sub ? `<div class="k-sub">${esc(sub)}</div>` : ''}</div>`;
  const pkTotal = Object.keys(d.packageStatus).reduce((a, k) => a + d.packageStatus[k], 0);
  const pkSub = Object.keys(d.packageStatus).map(k => d.packageStatus[k] + ' ' + k.toLowerCase()).join(', ') || 'None created yet';
  const kApprovals = kpi('circle-check-big', 'Pending requests', d.pending, 'Waiting for your action', 'approvals');
  const kPackages = kpi('package', 'Work packages', pkTotal, pkSub, can('packages', 'view') ? 'packages' : '');
  if (d.limited) {
    page.innerHTML = `<div class="kpis">${kApprovals}${kPackages}</div>`;
  } else {
    const ringP = Math.max(0, Math.min(100, d.pct)), maxM = Math.max(1, ...d.months.map(m => m.amount));
    page.innerHTML = `
      ${d.alert ? `<div class="banner ${d.pct >= 100 ? 'bad' : ''}">${ic('alert')}${d.pct}% of the budget is used. It has crossed the ${d.alert}% alert level.</div>` : ''}
      <div class="dash-top">
        <div class="card hero">
          <div class="ring ${d.pct >= 100 ? 'over' : ''}"><svg viewBox="0 0 120 120"><circle class="track" cx="60" cy="60" r="52"/><circle class="val" cx="60" cy="60" r="52" style="stroke-dashoffset:${(327 * (1 - ringP / 100)).toFixed(1)}"/></svg>
            <div class="ring-txt"><b>${Math.round(d.pct)}%</b><span>budget used</span></div></div>
          <div class="hero-stats"><h3>Budget position</h3>
            <div class="stat-line"><span>Total budget</span><b data-count="${d.budget}" data-fmt="money">${money(d.budget)}</b></div>
            <div class="stat-line"><span>Actual cost</span><b data-count="${d.actual}" data-fmt="money">${money(d.actual)}</b></div>
            <div class="stat-line"><span>Balance</span><b style="${d.balance < 0 ? 'color:var(--bad)' : ''}">${money(d.balance)}</b></div>
            ${S.approval || d.awaitingApproval ? `<div class="stat-line"><span>Awaiting approval</span><b>${money(d.awaitingApproval)}</b></div>` : ''}
          </div>
        </div>
        <div class="kpis">
          ${kpi('hand-coins', 'Payables outstanding', d.payable, 'Bills and material not yet paid', can('parties', 'view') ? 'parties' : '', 'money')}
          ${kpi('banknote', 'Advance with parties', d.advances, 'Money given, bill not entered yet', can('parties', 'view') ? 'parties' : '', 'money')}
          ${kApprovals}${kPackages}
        </div>
      </div>
      <div class="grid2">
        <div class="card"><h3>Budget and actual cost by category</h3>${d.categories.length ? d.categories.map(c => {
          const p = c.budget > 0 ? c.actual / c.budget * 100 : (c.actual > 0 ? 100 : 0);
          return `<div class="bar-row"><div class="bar-top"><span>${esc(c.category)}</span><span class="muted">${money(c.actual)} of ${money(c.budget)}</span></div><div class="bar ${c.actual > c.budget ? 'over' : ''}"><i style="width:${Math.min(100, p).toFixed(1)}%"></i></div></div>`;
        }).join('') : '<p class="muted">Add BOQ items to see the budget here.</p>'}</div>
        <div class="card"><h3>Project cost, last 6 months</h3>${window.Chart ? '<div class="chart-box"><canvas id="monthChart"></canvas></div>' :
          `<div class="cols">${d.months.map(m => `<div class="col"><span>${m.amount ? compact(m.amount) : ''}</span><i style="height:${(m.amount / maxM * 100).toFixed(1)}%"></i><span>${esc(monthLabel(m.month))}</span></div>`).join('')}</div>`}</div>
      </div>
      <div class="grid2">
        <div class="card"><h3>Cash and bank balances</h3>${d.accounts.map(a => `<div class="list-row"><span>${esc(a.account)}</span><span class="num"><b>${money(a.balance)}</b></span></div>`).join('') || '<p class="muted">No accounts are set up yet.</p>'}</div>
        <div class="card"><h3>Recent expenses</h3>${d.recent.length ? d.recent.map(r => `<div class="list-row"><span>${esc(r.category)}<small>${esc(fmtDate(r.date))}${r.party ? ', ' + esc(r.party) : ''}</small></span><span class="num"><b>${money(r.total)}</b>${!S.approval && r.status === 'Approved' ? '' : badge(r.status)}</span></div>`).join('') : '<p class="muted">No expenses have been entered yet.</p>'}</div>
      </div>`;
    const cv = $('#monthChart', page);
    if (cv && window.Chart) {
      Chart.defaults.font.family = "'Inter', system-ui, sans-serif"; Chart.defaults.color = '#6e6c85';
      dashChart = new Chart(cv, {
        type: 'bar',
        data: { labels: d.months.map(m => monthLabel(m.month)), datasets: [{ data: d.months.map(m => m.amount), backgroundColor: '#5b4cf0', hoverBackgroundColor: '#4636d8', borderRadius: 8, maxBarThickness: 40 }] },
        options: { responsive: true, maintainAspectRatio: false, animation: { duration: 700 },
          plugins: { legend: { display: false }, tooltip: { displayColors: false, padding: 10, callbacks: { label: c => money(c.parsed.y) } } },
          scales: { x: { grid: { display: false }, border: { display: false } }, y: { beginAtZero: true, border: { display: false }, grid: { color: '#eceef5' }, ticks: { maxTicksLimit: 5, callback: v => compact(v) } } } }
      });
    }
  }
  if (quiet) page.classList.add('quiet'); else { page.classList.remove('quiet'); countUp(page); }
  $$('[data-go]', page).forEach(el => { if (el.dataset.go) el.onclick = () => { location.hash = el.dataset.go; }; });
}

/* ---------------- Project & locations ---------------- */
VIEWS.project = page => {
  const p = S.project || {}, edit = can('project', 'edit');
  const item = (l, v) => `<div><span>${esc(l)}</span><b>${esc(v === '' || v == null ? '—' : v)}</b></div>`;
  page.innerHTML = `
    <div class="card"><div class="card-head"><h3>Project Details</h3>${edit ? '<button class="btn btn-ghost" type="button" id="editProject">Edit</button>' : ''}</div>
      <div class="dl">${item('Project Name', p.ProjectName)}${item('Location', p.Location)}${item('Type', p.ProjectType)}${item('Status', p.Status)}
      ${item('Plot Area', p.PlotArea)}${item('Built-up Area', p.BuiltUpArea)}${item('Floors', p.Floors)}
      ${item('Planned Start', fmtDate(p.PlannedStart))}${item('Actual Start', fmtDate(p.ActualStart))}${item('Target Completion', fmtDate(p.TargetCompletion))}${item('Actual Completion', fmtDate(p.ActualCompletion))}
      ${S.me.hideAmounts ? '' : item('Initial Budget', money(p.InitialBudget)) + item('Contingency', money(p.Contingency))}${xFields('project').map(f => `<div><span>${esc(f.l)}</span><b>${xHtml(p.ProjectID, f)}</b></div>`).join('')}</div></div>
    <div class="card"><div class="card-head"><h3>Locations (Blocks / Floors / Zones)</h3>${edit ? `<button class="btn btn-primary" type="button" id="addLoc">${ic('plus')}Add Location</button>` : ''}</div><div id="locs"></div></div>`;
  const locForm = row => formModal({
    form: 'location', recId: row && row.LocationID, title: row ? 'Edit Location' : 'Add Location', values: row, editing: !!row,
    fields: [{ name: 'DisplayName', label: 'Display Name', required: true, wide: true, hint: 'Example: Block A – 2nd Floor' }, { name: 'Block', label: 'Block' }, { name: 'Floor', label: 'Floor' }, { name: 'Zone', label: 'Zone' }],
    onSubmit: async v => { await api('saveMaster', { entity: 'location', record: Object.assign({ LocationID: row ? row.LocationID : '' }, v) }); toast('Saved'); await refreshBoot(); VIEWS.project(page); }
  });
  const acts = edit ? row => [{ label: 'Edit', fn: locForm }, { label: 'Delete', danger: true, fn: r => removeRow('deleteMaster', { entity: 'location', id: r.LocationID }, 'Delete location "' + r.DisplayName + '"?', async () => { await refreshBoot(); VIEWS.project(page); }) }] : null;
  const locs = $('#locs', page);
  locs.innerHTML = S.locations.length ? tableHtml([{ k: 'DisplayName', label: 'Name' }, { k: 'Block', label: 'Block' }, { k: 'Floor', label: 'Floor' }, { k: 'Zone', label: 'Zone' }].concat(xCols('location', 'LocationID')), S.locations, acts) : '<p class="muted">No locations added yet.</p>';
  locs.onclick = e => { const a = e.target.closest('[data-i]'); if (a) acts(S.locations[+a.dataset.i])[+a.dataset.j].fn(S.locations[+a.dataset.i]); };
  if (edit) {
    $('#addLoc', page).onclick = () => locForm(null);
    $('#editProject', page).onclick = () => formModal({
      form: 'project', recId: p.ProjectID, title: 'Edit Project', values: p, editing: true,
      fields: [
        { name: 'ProjectName', label: 'Project Name', required: true, wide: true }, { name: 'Location', label: 'Site Address', wide: true },
        { name: 'ProjectType', label: 'Project Type', type: 'select', options: cfgVals('ProjectType') }, { name: 'Status', label: 'Status', type: 'select', options: cfgVals('ProjectStatus') },
        { name: 'PlotArea', label: 'Plot Area (sq.ft)', type: 'number' }, { name: 'BuiltUpArea', label: 'Built-up Area (sq.ft)', type: 'number' }, { name: 'Floors', label: 'Floors', type: 'number' },
        { name: 'PlannedStart', label: 'Planned Start', type: 'date' }, { name: 'ActualStart', label: 'Actual Start', type: 'date' }, { name: 'TargetCompletion', label: 'Target Completion', type: 'date' }, { name: 'ActualCompletion', label: 'Actual Completion', type: 'date' },
        { name: 'InitialBudget', label: 'Initial Approved Budget', type: 'number', hint: 'For reference. Working budget comes from BOQ items.' }, { name: 'Contingency', label: 'Contingency Amount', type: 'number' }
      ],
      onSubmit: async v => { await api('saveProject', { record: v }); toast('Project updated'); await refreshBoot(); VIEWS.project(page); }
    });
  }
};

/* ---------------- Work packages ---------------- */
VIEWS.packages = page => {
  const form = row => formModal({
    form: 'package', recId: row && row.PackageID, title: row ? 'Edit Work Package' : 'Add Work Package', values: row || { Status: cfgVals('PackageStatus')[0] || '' }, editing: !!row, draftKey: 'package',
    fields: [
      { name: 'Name', label: 'Package Name', required: true, wide: true, hint: 'Example: RCC Structure, Electrical, Flooring' },
      { name: 'Category', label: 'Budget Category', type: 'select', options: cfgVals('BudgetCategory'), required: true },
      { name: 'Mode', label: 'Execution Mode', type: 'select', options: S.packageModes, required: true },
      { name: 'LocationID', label: 'Location', type: 'select', options: S.locations.map(l => ({ v: l.LocationID, l: l.DisplayName })), placeholder: 'Whole site' },
      { name: 'Status', label: 'Status', type: 'select', options: cfgVals('PackageStatus') },
      { name: 'BudgetAmount', label: 'Package Budget', type: 'number' },
      { name: 'PlannedStart', label: 'Planned Start', type: 'date' }, { name: 'PlannedEnd', label: 'Planned End', type: 'date' },
      { name: 'Remarks', label: 'Remarks', type: 'textarea' }
    ],
    validate: v => (v.PlannedStart && v.PlannedEnd && v.PlannedEnd < v.PlannedStart) ? 'Planned End cannot be before Planned Start' : null,
    onSubmit: async v => { await api('saveMaster', { entity: 'package', record: Object.assign({ PackageID: row ? row.PackageID : '' }, v) }); toast('Saved'); await refreshBoot(); lv.reload(); }
  });
  const lv = listView(page, {
    entity: 'packages', canExport: can('packages', 'export'), addLabel: 'Add Work Package', onAdd: can('packages', 'create') ? () => form(null) : null,
    filters: [{ k: 'Mode', label: 'Mode', options: S.packageModes }, { k: 'Status', label: 'Status', options: cfgVals('PackageStatus') }],
    cols: [{ k: 'Name', label: 'Package' }, { k: 'Category', label: 'Category' }, { k: 'Mode', label: 'Mode' }, { k: 'LocationID', label: 'Location', fmt: v => locName(v) || 'Whole site' },
      { k: 'BudgetAmount', label: 'Budget', num: true, html: v => money(v) }, { k: 'PlannedStart', label: 'Start', fmt: fmtDate }, { k: 'PlannedEnd', label: 'End', fmt: fmtDate }, { k: 'Status', label: 'Status', html: badge }].concat(xCols('package', 'PackageID')),
    actions: row => [].concat(can('packages', 'edit') ? [{ label: 'Edit', fn: form }] : [], can('packages', 'delete') ? [{ label: 'Delete', danger: true, fn: r => removeRow('deleteMaster', { entity: 'package', id: r.PackageID }, 'Delete work package "' + r.Name + '"?', async () => { await refreshBoot(); lv.reload(); }) }] : [])
  });
};

/* ---------------- Budget & BOQ ---------------- */
function simpleTable(host, rows, cols, foot) { host.innerHTML = rows.length ? tableHtml(cols, rows, null, foot) : emptyBox('No records found'); }
VIEWS.budget = page => {
  const mcol = (k, label) => ({ k: k, label: label, num: true, html: v => money(v) });
  tabs(page, [
    { label: 'Summary', render: async host => {
      host.innerHTML = skeleton(4);
      const mine = host.dataset.open;
      try {
        const r = await api('report', { type: 'budget' });
        if (host.dataset.open !== mine) return;               // user switched to another tab while loading
        const sum = k => r.rows.reduce((a, x) => a + Number(x[k] || 0), 0);
        const cols = [{ k: 'Category', label: 'Category' }, mcol('BOQ', 'BOQ Amount'), mcol('Revisions', 'Revisions'), mcol('Budget', 'Budget'), mcol('Actual', 'Actual'), mcol('Balance', 'Balance'), { k: 'UsedPct', label: 'Used', num: true, fmt: v => v + '%' }];
        simpleTable(host, r.rows, cols, `<tfoot><tr><td>Total (contingency ${money(r.contingency)} extra)</td><td class="num">${money(sum('BOQ'))}</td><td class="num">${money(sum('Revisions'))}</td><td class="num">${money(sum('Budget'))}</td><td class="num">${money(sum('Actual'))}</td><td class="num">${money(sum('Balance'))}</td><td></td></tr></tfoot>`);
      } catch (e) { host.innerHTML = errorBox(e.message); }
    } },
    { label: 'BOQ Items', render: host => {
      const form = row => formModal({
        form: 'boq', recId: row && row.BOQID, title: row ? 'Edit BOQ Item' : 'Add BOQ Item', values: row, editing: !!row, draftKey: 'boq',
        fields: [
          { name: 'ItemCode', label: 'Item Code' }, { name: 'Category', label: 'Budget Category', type: 'select', options: cfgVals('BudgetCategory'), required: true },
          { name: 'Description', label: 'Description', type: 'textarea', required: true }, { name: 'Specification', label: 'Specification', wide: true },
          { name: 'Unit', label: 'Unit', type: 'select', options: cfgVals('Unit'), required: true }, { name: 'LocationID', label: 'Location', type: 'select', options: S.locations.map(l => ({ v: l.LocationID, l: l.DisplayName })), placeholder: 'Whole site' },
          { name: 'EstQty', label: 'Estimated Quantity', type: 'number', required: true }, { name: 'Rate', label: 'Rate', type: 'number', required: true },
          { name: 'calc', type: 'info', compute: v => 'Amount: ' + money((Number(v.EstQty) || 0) * (Number(v.Rate) || 0)) }
        ],
        onSubmit: async v => { await api('saveMaster', { entity: 'boq', record: Object.assign({ BOQID: row ? row.BOQID : '' }, v) }); toast('Saved'); lv.reload(); }
      });
      const lv = listView(host, {
        entity: 'boq', canExport: can('budget', 'export'), addLabel: 'Add BOQ Item', onAdd: can('budget', 'create') ? () => form(null) : null,
        filters: [{ k: 'Category', label: 'Category', options: cfgVals('BudgetCategory') }],
        cols: [{ k: 'ItemCode', label: 'Code' }, { k: 'Category', label: 'Category' }, { k: 'Description', label: 'Description', wrap: true }, { k: 'Unit', label: 'Unit' }, { k: 'EstQty', label: 'Qty', num: true }, mcol('Rate', 'Rate'), mcol('Amount', 'Amount')].concat(xCols('boq', 'BOQID')),
        actions: row => [].concat(can('budget', 'edit') ? [{ label: 'Edit', fn: form }] : [], can('budget', 'delete') ? [{ label: 'Delete', danger: true, fn: r => removeRow('deleteMaster', { entity: 'boq', id: r.BOQID }, 'Delete this BOQ item?', lv.reload) }] : [])
      });
    } },
    { label: 'Revisions', render: host => {
      const lv = listView(host, {
        entity: 'revisions', canExport: can('budget', 'export'), addLabel: 'Request Revision',
        onAdd: can('budget', 'edit') ? () => formModal({
          title: 'Request Budget Revision',
          fields: [{ name: 'Category', label: 'Budget Category', type: 'select', options: cfgVals('BudgetCategory'), required: true }, { name: 'NewAmount', label: 'New Budget for this Category', type: 'number', required: true },
            { name: 'Reason', label: 'Reason', type: 'textarea', required: true }],
          buttons: [{ label: !S.approval && S.me.isSystem ? 'Save' : 'Send for Approval', primary: true }],
          onSubmit: async v => { await api('requestRevision', v); toast(!S.approval && S.me.isSystem ? 'Budget revised' : 'Revision sent for approval'); await refreshBoot(); lv.reload(); }
        }) : null,
        filters: [{ k: 'Status', label: 'Status', options: ['Pending', 'Approved', 'Rejected'] }],
        cols: [{ k: 'RevisionNo', label: 'No.' }, { k: 'Category', label: 'Category' }, mcol('OldAmount', 'Old Budget'), mcol('NewAmount', 'New Budget'), { k: 'Reason', label: 'Reason', wrap: true },
          { k: 'RequestedBy', label: 'Requested By', fmt: userName }, { k: 'ApprovedBy', label: 'Action By', fmt: userName }, { k: 'Status', label: 'Status', html: badge }]
      });
    } }
  ]);
};

/* ---------------- Expenses ---------------- */
async function expenseForm(row, done) {
  await loadAdv();
  const payHere = !S.approval && can('payments', 'create'), sumOf = v => Math.round(((Number(v.BaseAmount) || 0) + (Number(v.TaxAmount) || 0)) * 100) / 100;
  const oldAdj = row ? Number(row.FromAdvance) || 0 : 0; if (oldAdj && ADV[row.PartyID] !== undefined) ADV[row.PartyID] += oldAdj; else if (oldAdj) ADV[row.PartyID] = oldAdj;      // editing frees what this bill had used
  const paidOf = v => (v.PayType === 'full' ? sumOf(v) : (v.PayType === 'part' ? Number(v.PayNow) || 0 : 0)), paid = v => v.PayType === 'full' || v.PayType === 'part';
  const subs = cat => (S.cfg.SubCategory || []).filter(s => !s.parent || s.parent === cat).map(s => s.value);
  formModal({
    form: 'expense', recId: row && row.ExpenseID, title: row ? 'Edit Expense ' + row.ExpenseID : 'New Expense', values: row || { ExpenseDate: today() }, editing: !!row, draftKey: 'expense',
    fields: [
      { name: 'ExpenseDate', label: 'Expense Date', type: 'date', required: true, maxToday: true },
      { name: 'Category', label: 'Category', type: 'select', options: cfgVals('BudgetCategory'), required: true },
      { name: 'SubCategory', label: 'Sub-category', type: 'select', dependsOn: 'Category', optionsFn: v => subs(v.Category) },
      { name: 'PackageID', label: 'Work Package', type: 'select', options: S.packages.map(p => ({ v: p.id, l: p.name })), placeholder: 'Not linked' },
      { name: 'LocationID', label: 'Location', type: 'select', options: S.locations.map(l => ({ v: l.LocationID, l: l.DisplayName })), placeholder: 'Whole site' },
      { name: 'PartyID', label: 'Party', type: 'select', party: 'Supplier', placeholder: 'No party' },
      { name: 'PaidTo', label: 'Paid To (if no party)', showIf: v => !v.PartyID },
      { name: 'Description', label: 'Description', type: 'textarea', required: true },
      { name: 'BaseAmount', label: 'Amount (before tax)', type: 'number', required: true, positive: true },
      { name: 'TaxAmount', label: 'Tax Amount', type: 'number' },
      { name: 'calc', type: 'info', compute: v => 'Total: ' + money((Number(v.BaseAmount) || 0) + (Number(v.TaxAmount) || 0)) },
      { name: 'InvoiceNo', label: 'Invoice / Bill No.', max: 60 }, { name: 'InvoiceDate', label: 'Invoice Date', type: 'date' },
      { name: 'BillLink', label: 'Bill / Receipt (photo or PDF)', type: 'file', wide: true, stamp: v => ['BILL · ' + (v.Category || ''), (v.InvoiceNo ? 'Inv ' + v.InvoiceNo : '') + (v.BaseAmount ? ' · ' + money(v.BaseAmount) : '')] }
    ].concat(S.approval ? [] : [advLine(v => sumOf(v) - paidOf(v))]).concat(payHere ? [
      { name: 'PayType', label: 'Payment', type: 'select', required: true, options: [{ v: 'full', l: 'Full amount paid now' }, { v: 'part', l: 'Part paid now' }, { v: 'later', l: 'Nothing paid now (credit / from advance)' }] },
      { name: 'PayNow', label: 'Amount paid now', type: 'number', required: true, positive: true, showIf: v => v.PayType === 'part' },
      { name: 'PayMode', label: 'Payment mode', type: 'select', required: true, options: cfgVals('PaymentMode'), showIf: paid },
      { name: 'PayAccount', label: 'Paid from account', type: 'select', required: true, options: cfgVals('Account'), showIf: paid },
      { name: 'PayRef', label: 'Reference / UTR / Cheque No.', max: 80, showIf: paid },
      { name: 'payInfo', type: 'info', showIf: v => !!v.PayType, compute: v => 'Paid now ' + money(paidOf(v)) + ' · Still to pay ' + money(leftOf(v, sumOf(v) - paidOf(v))) }
    ] : []),
    onChange: (v, set, changed) => { if (changed === 'PartyID' && payHere && !v.PayType && ADV[v.PartyID] > 0) set('PayType', 'later'); },
    buttons: S.approval ? [{ label: 'Save Draft', submit: false }, { label: 'Submit for Approval', primary: true, submit: true }] : [{ label: 'Save', primary: true, submit: true }],
    validate: v => v.ExpenseDate > today() ? 'Expense date cannot be in the future' : (v.PayType === 'part' && v.PayNow >= sumOf(v) ? 'Part payment must be less than the total ' + money(sumOf(v)) : null),
    onSubmit: async (v, btn, rk) => {
      const rec = { ExpenseID: row ? row.ExpenseID : '' };
      Object.keys(v).forEach(k => { if (!/^Pay(Type|Now|Mode|Account|Ref)$/.test(k)) rec[k] = v[k]; });
      const pay = payHere && paidOf(v) > 0 ? { Amount: paidOf(v), Mode: v.PayMode, Account: v.PayAccount, ReferenceNo: v.PayRef } : null;
      const res = await api('saveExpense', { record: rec, submit: btn.submit, pay: pay, requestKey: rk });
      toast(!S.approval ? savedMsg(pay ? 'Expense and payment saved' : 'Expense saved', res) : (btn.submit ? 'Expense submitted for approval' : 'Draft saved'));
      done();
    }
  });
}
VIEWS.expenses = page => {
  const editable = r => (S.approval ? r.ApprovalStatus === 'Draft' || r.ApprovalStatus === 'Rejected' : !(Number(r.PaidAmount) - (Number(r.FromAdvance) || 0) > 0.005)) && can('expenses', 'edit') && r.Source !== 'Wallet' && !r.PurchaseID;
  const lv = listView(page, {
    entity: 'expenses', dates: true, canExport: can('expenses', 'export'), addLabel: 'New Expense', onAdd: can('expenses', 'create') ? () => expenseForm(null, () => lv.reload()) : null,
    filters: (S.approval ? [{ k: 'ApprovalStatus', label: 'Approval', options: ['Draft', 'Submitted', 'Approved', 'Rejected'] }] : []).concat([{ k: 'PaymentStatus', label: 'Payment', options: ['Unpaid', 'Partially Paid', 'Paid'] }, { k: 'Category', label: 'Category', options: cfgVals('BudgetCategory') }]),
    cols: [
      { k: 'ExpenseID', label: 'Expense', html: (v, r) => `<b>${esc(v)}</b><small class="sub">${esc(fmtDate(r.ExpenseDate))}</small>` },
      { k: 'ExpenseDate', label: 'Date', csvOnly: true },
      { k: 'Category', label: 'Category', html: (v, r) => esc(v) + (r.SubCategory ? `<small class="sub">${esc(r.SubCategory)}</small>` : '') },
      { k: 'SubCategory', label: 'Sub-category', csvOnly: true },
      { k: 'Description', label: 'Description', wrap: true, html: (v, r) => esc(v) + qtyLine(r.Qty, r.Unit, r.Rate) + `<small class="sub">Entered by ${esc(userName(r.EnteredBy))}</small>` },
      { k: 'Qty', label: 'Qty', csvOnly: true }, { k: 'Unit', label: 'Unit', csvOnly: true }, { k: 'Rate', label: 'Rate', csvOnly: true }, { k: 'PurchaseID', label: 'Material Bill', csvOnly: true },
      { k: 'PartyName', label: 'Party', html: (v, r) => esc(v || '—') + (r.InvoiceNo ? `<small class="sub">Invoice ${esc(r.InvoiceNo)}</small>` : '') },
      { k: 'InvoiceNo', label: 'Invoice No.', csvOnly: true },
      { k: 'TotalAmount', label: 'Total', num: true, html: v => money(v) }, { k: 'PaidAmount', label: 'Paid', num: true, html: v => money(v) },
      { k: 'ApprovalStatus', label: 'Status', html: (v, r) => {
        const part = r.Source === 'Wallet' && v === 'Approved' && r.ApprovedAmount !== '' && Number(r.ApprovedAmount) < Number(r.TotalAmount) - 0.005;
        return `<span class="badges">${!S.approval && v === 'Approved' && !part ? '' : badge(part ? 'Partially Approved' : v)}${r.Source === 'Wallet' ? '<span class="badge">PM Wallet</span>' : (v === 'Approved' ? badge(r.PaymentStatus) : '')}</span>` +
          (Number(r.FromAdvance) > 0 ? `<small class="sub">${money(r.FromAdvance)} from advance</small>` : '') + (r.ApprovalNote ? `<small class="sub">${esc(r.ApprovalNote)}</small>` : (v === 'Rejected' && r.RejectReason ? `<small class="sub">${esc(r.RejectReason)}</small>` : ''));
      } },
      { k: 'PaymentStatus', label: 'Payment', csvOnly: true }, { k: 'RejectReason', label: 'Reject Reason', csvOnly: true },
      { k: 'EnteredBy', label: 'Entered by', fmt: userName, csvOnly: true }].concat(xCols(['expense', 'walletExpense', 'machinePay'], 'ExpenseID')),
    actions: r => {
      const a = [];
      if (r.BillLink) a.push({ label: 'Bill', fn: x => window.open(x.BillLink, '_blank', 'noopener') });
      if (editable(r)) a.push({ label: 'Edit', fn: x => expenseForm(x, () => lv.reload()) });
      if (r.ApprovalStatus === 'Approved' && r.PaymentStatus !== 'Paid' && can('payments', 'create')) a.push({ label: 'Pay', fn: x => paymentForm({ Type: 'Payment', RefID: x.ExpenseID }, () => lv.reload()) });
      if (S.approval && r.ApprovalStatus === 'Approved' && S.me.isSystem && (r.Source === 'Wallet' || !(Number(r.PaidAmount) > 0))) a.push({ label: 'Reopen', fn: async x => {
        const reason = await confirmBox('Reopen Expense', 'This sends ' + x.ExpenseID + (x.Source === 'Wallet' ? ' back to Approvals' : ' back for correction') + ' and removes it from actual cost.', { input: 'Reason', yes: 'Reopen' });
        if (!reason) return;
        try { await api('reopenExpense', { id: x.ExpenseID, reason: reason }); toast('Expense reopened'); lv.reload(); } catch (e) { toast(e.message, false); }
      } });
      if (S.approval ? r.ApprovalStatus !== 'Approved' && can('expenses', 'delete') : (r.Source === 'Wallet' ? S.me.isSystem : can('expenses', 'delete') && r.Source !== 'Advance' && !(Number(r.PaidAmount) - (Number(r.FromAdvance) || 0) > 0.005))) a.push({ label: 'Delete', danger: true, fn: x => removeRow('deleteExpense', { id: x.ExpenseID }, 'Delete expense ' + x.ExpenseID + '?', lv.reload) });
      return a;
    }
  });
};

/* ---- Qty × rate shown the same way everywhere ---- */
const qtyLine = (q, u, r) => (Number(q) > 0 && Number(r) > 0 ? `<small class="sub" style="display:block"><b>${esc(q)} ${esc(u)} × ${money(r)}</b></small>` : '');
const setDiff = l => (Number(l.set) > 0 && Number(l.rate) !== Number(l.set) ? ` <i class="${l.rate > l.set ? 'up' : 'down'}">Set rate ${money(l.set)}</i>` : '');
const billLines = b => `<div class="bl">${b.lines.map(l => `<div class="bl-row"><span>${esc(l.name)}<small>${esc(l.qty)} ${esc(l.unit)} × ${money(l.rate)}${setDiff(l)}${Number(l.last) > 0 && Number(l.rate) !== Number(l.last) ? ` <i class="${l.rate > l.last ? 'up' : 'down'}">${l.rate > l.last ? '▲' : '▼'} last ${money(l.last)}</i>` : ''}</small></span><b>${money(l.amount)}</b></div>`).join('')}
  ${b.tax ? `<div class="bl-row"><span>GST</span><b>${money(b.tax)}</b></div>` : ''}${b.other ? `<div class="bl-row"><span>Transport / loading</span><b>${money(b.other)}</b></div>` : ''}
  <div class="bl-row tot"><span>Bill total</span><b>${money(b.total)}</b></div></div>`;

/* ---------------- Approvals ---------------- */
VIEWS.approvals = async page => {
  page.innerHTML = skeleton(4);
  let r;
  try { r = await api('listApprovals'); } catch (e) { page.innerHTML = errorBox(e.message); $('[data-retry]', page).onclick = () => VIEWS.approvals(page); return; }
  S.pending = r.rows.filter(x => x.canAct).length; buildNav();
  if (!r.rows.length) { page.innerHTML = emptyBox('No pending requests', 'New requests will appear here.', 'circle-check-big'); return; }
  page.innerHTML = r.rows.map((a, i) => `<div class="card ap-card fade-in">
      <div class="ap-main"><b>${esc(a.title)}</b> <span class="badge info">${esc(a.type === 'Expense' ? (a.source === 'Wallet' ? 'PM Wallet · ' : '') + a.entityId : (a.type === 'FundRequest' ? 'Fund Request · ' + a.entityId : 'Budget'))}</span>
        ${a.bill ? billLines(a.bill) + `<div class="muted">${a.bill.id}${a.bill.paidOther > 0 ? ' · Paid earlier ' + money(a.bill.paidOther) : ''} · This payment <b>${money(a.amount)}</b>${a.bill.balance > 0 ? ' · Still to pay ' + money(a.bill.balance) : ' · Bill fully paid'}</div>` : `<div>${esc(a.detail)}${qtyLine(a.qty, a.unit, a.rate)}</div>`}
        <div class="muted">${esc(fmtDate(a.date))}${a.party ? ' · ' + esc(a.party) : ''}${a.invoiceNo ? ' · Invoice ' + esc(a.invoiceNo) : ''} · Requested by ${esc(a.requestedBy)}</div>
        ${a.type === 'BudgetRevision' ? `<div class="muted">Budget: ${money(a.oldAmount)} → ${money(a.newAmount)}</div>` : ''}
        ${a.type === 'Expense' ? billChips(a.billLinks || (a.billLink ? [a.billLink] : [])) : ''}</div>
      <div class="num"><div class="ap-amt">${money(a.amount)}</div>
        ${a.canAct ? `<div class="ap-acts"><button class="btn btn-danger" type="button" data-rej="${i}">Reject</button>${a.source === 'Wallet' || a.source === 'FundRequest' ? `<button class="btn btn-ghost" type="button" data-part="${i}">Partial</button>` : ''}<button class="btn btn-primary" type="button" data-app="${i}">Approve</button></div>` : `<span class="muted">${a.mine ? 'Waiting for approver' : 'Above your approval limit'}</span>`}</div>
    </div>`).join('');
  const act = async (a, decision, btn) => {
    let remarks = '';
    if (decision === 'reject') { remarks = await confirmBox('Reject', 'Reject this request?', { input: 'Reason', yes: 'Reject', danger: true }); if (!remarks) return; }
    busy(btn, true);
    try { await api('actApproval', { id: a.id, decision: decision, remarks: remarks }); toast(decision === 'approve' ? 'Approved' : 'Rejected'); VIEWS.approvals(page); }
    catch (e) { toast(e.message, false); busy(btn, false); }
  };
  $$('[data-app]', page).forEach(b => { b.onclick = () => { const a = r.rows[+b.dataset.app]; if (a.type === 'FundRequest') decide(a, 'approve'); else act(a, 'approve', b); }; });
  $$('[data-rej]', page).forEach(b => { b.onclick = () => act(r.rows[+b.dataset.rej], 'reject', b); });
  function decide(a, decision) {
    const fund = a.type === 'FundRequest', part = decision === 'partial';
    formModal({
      title: (part ? 'Partial Approve — ' : 'Approve — ') + a.entityId, cls: 'narrow',
      fields: [{ name: 'claim', type: 'info', compute: () => (fund ? 'Requested: ' : 'Claimed: ') + money(a.amount) }]
        .concat(part ? [{ name: 'approvedAmount', label: fund ? 'Amount to give' : 'Approved Amount', type: 'number', required: true, positive: true, wide: true }] : [])
        .concat(fund ? [{ name: 'mode', label: 'Payment Mode', type: 'select', required: true, options: cfgVals('PaymentMode'), wide: true }, accField('account')] : [])
        .concat([{ name: 'remarks', label: part ? 'Reason' : 'Remarks', type: 'textarea', required: part }]),
      buttons: [{ label: part ? 'Partial Approve' : 'Approve', primary: true }],
      validate: v => part && v.approvedAmount >= Number(a.amount) ? 'Amount must be less than ' + money(a.amount) : null,
      onSubmit: async v => {
        await api('actApproval', { id: a.id, decision: decision, approvedAmount: v.approvedAmount, mode: v.mode, account: v.account, remarks: v.remarks });
        toast(part ? 'Partially approved' : 'Approved'); VIEWS.approvals(page);
      }
    });
  }
  $$('[data-part]', page).forEach(b => { b.onclick = () => decide(r.rows[+b.dataset.part], 'partial'); });
};

/* ---------------- PM Wallet: owner gives fund → PM spends → owner approves ---------------- */
let walletPick = '';
const walletItems = cat => (S.cfg.SubCategory || []).filter(s => !s.parent || s.parent === cat).map(s => s.value);
const accField = name => ({ name: name, label: 'Paid from account', type: 'select', options: cfgVals('Account'), placeholder: 'Own money (not from these accounts)', wide: true });
const expAmt = v => (v.Basis === 'qty' ? Math.round((Number(v.Qty) || 0) * (Number(v.Rate) || 0) * 100) / 100 : Number(v.Amount) || 0);
const isPM = () => !S.me.isSystem && S.walletUsers.some(u => u.id === S.me.userId);
const canPayDirect = () => S.me.isSystem || (can('payments', 'create') && can('expenses', 'approve'));

/* ---------------- Material bills: what came, qty, rate, how much is paid ---------------- */
async function billForm(b, done) {
  let st;
  try { st = (await Promise.all([api('store', {}), loadAdv(), loadRates()]))[0]; } catch (e) { return toast(e.message, false); }
  if (b) { const u = b.payments.filter(p => p.from === 'From advance').reduce((a, p) => a + p.amount, 0); if (u) ADV[b.partyId] = (ADV[b.partyId] || 0) + u; }      // editing frees what this bill had used
  const items = st.items, find = id => items.find(i => i.id === id), n = x => Number(x) || 0, pm = isPM();
  const amt = r => Math.round(n(r.qty) * n(r.rate) * 100) / 100;
  const total = v => Math.round(((v.Lines || []).reduce((a, r) => a + amt(r), 0) + n(v.TaxAmount) + n(v.OtherAmount)) * 100) / 100;
  const own = b ? b.payments.filter(p => p.from === 'PM Wallet').reduce((a, p) => a + p.amount, 0) : 0;
  const paidOf = v => (!pm || v.PayType === 'later' ? 0 : (v.PayType === 'part' ? n(v.PayNow) : total(v)));
  formModal({
    form: 'bill', recId: b && b.id, title: b ? 'Edit Material Bill ' + b.id : 'New Material Bill', editing: !!b, draftKey: 'materialBill',
    values: b ? { PurchaseDate: b.date, PartyID: b.partyId, InvoiceNo: b.invoiceNo, LocationID: b.locationId, Lines: b.lines.map(l => ({ itemId: l.id, qty: l.qty, rate: l.rate })), TaxAmount: b.tax || '', OtherAmount: b.other || '',
      PayType: own <= 0 ? 'later' : (b.total - own > 0.005 ? 'part' : 'full'), PayNow: own || '', Photos: b.photos, Remarks: b.remarks } : { PurchaseDate: today(), PayType: '' },
    fields: [
      { name: 'PurchaseDate', label: 'Date', type: 'date', required: true, maxToday: true },
      { name: 'PartyID', label: 'Supplier', type: 'select', required: true, party: 'Supplier', only: true, placeholder: 'Select supplier' },
      { name: 'InvoiceNo', label: 'Bill / challan no.', max: 60 },
      { name: 'LocationID', label: 'For location', type: 'select', options: S.locations.map(l => ({ v: l.LocationID, l: l.DisplayName })), required: S.locations.length > 0 },
      { name: 'Lines', label: 'Material, quantity and rate', required: true, type: 'rows', rate: true, options: () => items.map(i => ({ v: i.id, l: i.name + ' (' + i.unit + ')' })), placeholder: 'Select material', addLabel: 'Material',
        addItem: cb => storeItemForm(null, (id, x) => { items.push({ id: id, name: x.Name, unit: x.Unit, stock: n(x.OpeningQty), lastRate: '' }); cb(id); }),
        autoRate: (item, v) => { const x = rateOf(v.PartyID, item); return x ? x.rate : ''; },
        autoItem: v => { const k = Object.keys(RATES[v.PartyID] || {}).filter(find); return k.length === 1 ? k[0] : ''; },
        rowWarn: (r, v) => { const x = rateOf(v.PartyID, r.itemId); return !!(x && x.set && r.rate > 0 && Number(r.rate) !== x.rate); },
        rowInfo: (r, v) => { const it = find(r.itemId), x = rateOf(v.PartyID, r.itemId); return it ? n(r.qty) + ' ' + it.unit + ' × ' + money(n(r.rate)) + ' = ' + money(amt(r)) + (x ? (x.set ? ' · Set rate ' : ' · Last rate of this supplier ') + money(x.rate) : (n(it.lastRate) ? ' · Last rate ' + money(it.lastRate) : '')) : ''; } },
      { name: 'TaxAmount', label: 'GST amount', type: 'number' },
      { name: 'OtherAmount', label: 'Transport / loading', type: 'number' }
    ].concat(pm ? [
      { name: 'PayType', label: 'Payment', type: 'select', required: true, options: [{ v: 'full', l: 'Full amount paid now' }, { v: 'part', l: 'Part paid now' }, { v: 'later', l: 'Nothing paid now (credit / from advance)' }] },
      { name: 'PayNow', label: 'Amount paid now', type: 'number', required: true, positive: true, showIf: v => v.PayType === 'part' }
    ] : []).concat([advLine(v => total(v) - paidOf(v))]).concat([
      { name: 'tot', type: 'info', compute: v => 'Bill total: ' + money(total(v)) + (pm && v.PayType ? ' · Paid now ' + money(paidOf(v)) + ' · Still to pay ' + money(leftOf(v, total(v) - paidOf(v))) : '') },
      { name: 'Photos', label: 'Bill / challan photos (1 to 5)', type: 'files', required: true, maxFiles: 5, wide: true, stamp: v => ['MATERIAL · ' + nameOf(S.parties, v.PartyID), (v.InvoiceNo ? 'Bill ' + v.InvoiceNo + ' · ' : '') + money(total(v)), locName(v.LocationID)] },
      { name: 'Remarks', label: 'Remarks', type: 'textarea' }
    ]),
    buttons: [{ label: 'Save', primary: true }],
    onChange: (v, set, changed) => { if (changed === 'PartyID' && pm && !v.PayType && ADV[v.PartyID] > 0) set('PayType', 'later'); },
    validate: v => {
      if (!v.Lines.length) return 'Add at least 1 material';
      for (const r of v.Lines) {
        if (!r.itemId) return 'Select the material';
        if (!(r.qty > 0)) return find(r.itemId).name + ': enter the quantity';
        if (!(r.rate > 0)) return find(r.itemId).name + ': enter the rate';
      }
      return v.PayType === 'part' && v.PayNow >= total(v) ? 'Part payment must be less than the bill total ' + money(total(v)) : null;
    },
    onSubmit: async (v, btn, rk) => {
      const pay = paidOf(v);
      const res = await api('savePurchase', { record: { replaceId: b ? b.id : '', PurchaseDate: v.PurchaseDate, PartyID: v.PartyID, InvoiceNo: v.InvoiceNo, LocationID: v.LocationID, Lines: v.Lines, TaxAmount: v.TaxAmount, OtherAmount: v.OtherAmount, Photos: v.Photos, Remarks: v.Remarks, Pay: pay }, requestKey: rk });
      toast(savedMsg(pay > 0 ? 'Bill saved, stock added, payment ' + (S.approval ? 'sent for approval' : 'recorded') : 'Bill saved and stock added', res)); done();
    }
  });
}
function billPayForm(b, done) {
  const pm = isPM();
  formModal({
    form: 'billPay', title: 'Pay — ' + b.party, values: { date: today(), amount: b.balance },
    fields: [
      { name: 'inf', type: 'info', compute: () => b.id + (b.invoiceNo ? ' · Bill ' + b.invoiceNo : '') + ' · ' + b.lines.map(l => l.name + ' ' + l.qty + ' ' + l.unit).join(', ') + ' · Total ' + money(b.total) + ' · Paid ' + money(b.paid) + ' · Balance ' + money(b.balance) },
      { name: 'date', label: 'Date', type: 'date', required: true, maxToday: true },
      { name: 'amount', label: 'Amount', type: 'number', required: true, positive: true }
    ].concat(pm ? [] : [
      { name: 'mode', label: 'Payment mode', type: 'select', required: true, options: cfgVals('PaymentMode') },
      { name: 'account', label: 'Paid from account', type: 'select', required: true, options: cfgVals('Account') },
      { name: 'referenceNo', label: 'Reference / UTR / Cheque No.', max: 80 }
    ]).concat([{ name: 'photos', label: 'Receipt photos (1 to 5)', type: 'files', required: true, maxFiles: 5, wide: true, stamp: v => ['PAYMENT · ' + b.party, b.id + (v.amount ? ' · ' + money(v.amount) : '')] }]),
    validate: v => (v.amount > b.balance + 0.005 ? 'Only ' + money(b.balance) + ' is left to pay' : null),
    buttons: [{ label: pm && S.approval ? 'Send for approval' : 'Save payment', primary: true }],
    onSubmit: async (v, btn, rk) => { await api('payPurchase', Object.assign({ id: b.id, requestKey: rk }, v)); toast(pm && S.approval ? 'Payment sent to the owners for approval' : 'Payment saved'); done(); }
  });
}
let billShow = 'all';
VIEWS.bills = async page => {
  const reload = () => VIEWS.bills(page);
  page.innerHTML = skeleton(5);
  let r;
  try { r = await api('purchases'); } catch (e) { page.innerHTML = errorBox(e.message); $('[data-retry]', page).onclick = reload; return; }
  if (location.hash.slice(1) !== 'bills' || !page.isConnected) return;
  const rows = r.rows.filter(x => billShow === 'all' || x.balance > 0.005), entry = canEntry();
  page.innerHTML = `<div class="toolbar"><select class="input sm" id="bShow">${[['all', 'All bills'], ['due', 'Unpaid only']].map(x => `<option value="${x[0]}" ${x[0] === billShow ? 'selected' : ''}>${x[1]}</option>`).join('')}</select>
      <b>To pay: ${money(r.due)}</b><span class="spacer"></span><button class="btn btn-ghost" id="bCsv" type="button">${ic('download')}CSV</button>${entry ? `<button class="btn btn-primary" id="bAdd" type="button">${ic('plus')}Material Bill</button>` : ''}</div>
    <div class="card"><div id="bRows"></div></div>`;
  const view = b => modal(b.id + ' — ' + b.party, `<p class="muted">${esc(fmtDate(b.date))}${b.invoiceNo ? ' · Bill ' + esc(b.invoiceNo) : ''}${b.location ? ' · ' + esc(b.location) : ''} · Entered by ${esc(b.by)}</p>${billLines(b)}
    <h3 class="bl-h">Payments</h3>${b.payments.length ? b.payments.map(p => `<div class="list-row"><span>${esc(p.id)} · ${esc(p.from)}<small>${esc(fmtDate(p.date))}</small>${xText('billPay', p.id)}${billChips(p.bills)}</span><span class="num"><b>${money(p.amount)}</b>${!S.approval && p.status === 'Approved' ? '' : badge(p.status)}</span></div>`).join('') : '<p class="muted">Not paid yet.</p>'}
    <div class="bl"><div class="bl-row tot"><span>Balance to pay</span><b>${money(b.balance)}</b></div></div>${b.remarks ? `<p>${esc(b.remarks)}</p>` : ''}${billChips(b.photos)}`);
  const acts = b => [{ label: 'Details', fn: view }].concat(b.balance > 0.005 && (isPM() || canPayDirect()) ? [{ label: 'Pay', fn: x => billPayForm(x, reload) }] : [], b.canEdit ? [{ label: 'Edit', fn: x => billForm(x, reload) }] : [],
    b.canDelete ? [{ label: 'Delete', danger: true, fn: x => removeRow('deletePurchase', { id: x.id }, 'Delete ' + x.id + '? Its stock' + (x.payments.length ? ' and payment' : '') + ' will also be removed.', reload) }] : []);
  const h = $('#bRows', page);
  h.innerHTML = rows.length ? tableHtml([
    { k: 'id', label: 'Bill', html: (v, x) => `<b>${esc(v)}</b><small class="sub">${esc(fmtDate(x.date))}${x.invoiceNo ? ' · ' + esc(x.invoiceNo) : ''}</small>` },
    { k: 'party', label: 'Supplier' },
    { k: 'lines', label: 'Material · qty × rate', wrap: true, html: v => v.map(l => `<div>${esc(l.name)} <small class="muted">${esc(l.qty)} ${esc(l.unit)} × ${money(l.rate)}</small>${Number(l.set) > 0 && l.rate > l.set ? ` <small class="txt-bad">Set rate ${money(l.set)}</small>` : ''}</div>`).join('') },
    { k: 'total', label: 'Total', num: true, html: v => money(v) },
    { k: 'paid', label: 'Paid', num: true, html: v => money(v) },
    { k: 'balance', label: 'Balance', num: true, html: v => `<b class="${v > 0.005 ? 'txt-bad' : ''}">${money(v)}</b>` },
    { k: 'status', label: 'Status', html: badge }
  ].concat(xCols('bill', 'id')), rows, acts) : emptyBox(billShow === 'due' ? 'Nothing is unpaid' : 'No material bills yet', entry && billShow === 'all' ? 'Use "+ Material Bill" when material arrives. Stock is added automatically.' : '', 'receipt');
  bindActs(h, rows, acts);
  $('#bShow', page).onchange = e => { billShow = e.target.value; reload(); };
  const add = $('#bAdd', page); if (add) add.onclick = () => billForm(null, reload);
  $('#bCsv', page).onclick = () => exportCSV('material_bills', ['Bill', 'Date', 'Supplier', 'Bill / challan no.', 'Location', 'Material', 'Qty', 'Unit', 'Rate', 'Amount', 'Bill total', 'Paid', 'Balance', 'Status', 'Entered by'].concat(xHead('bill')),
    [].concat(...rows.map(x => x.lines.map((l, i) => [x.id, x.date, x.party, x.invoiceNo, x.location, l.name, l.qty, l.unit, l.rate, l.amount].concat(i ? ['', '', ''] : [x.total, x.paid, x.balance], [x.status, x.by], xRow('bill', x.id))))));
};
// every item, the chosen category's items first
const allItems = cat => (S.cfg.SubCategory || []).slice().sort((a, b) => (cat ? (b.parent === cat) - (a.parent === cat) : 0)).map(s => ({ v: s.value, l: s.value + (s.parent ? ' (' + s.parent + ')' : '') }));
function walletExpenseForm(row, done, past) {
  formModal({
    form: row && row.machineId ? 'machinePay' : 'walletExpense', recId: row && row.id, title: row ? 'Edit Expense ' + row.id : 'Work / Other Expense',
    values: row ? { ExpenseDate: row.date, Amount: row.total, Category: row.category, SubCategory: row.subCategory, LocationID: row.locationId, PartyID: row.partyId, Basis: Number(row.qty) > 0 ? 'qty' : 'lump', Qty: row.qty, Unit: row.unit, Rate: row.rate, Description: row.description, BillLinks: row.bills } : { ExpenseDate: today(), Basis: 'qty' },
    editing: !!row, draftKey: 'walletExpense',
    fields: [
      { name: 'ExpenseDate', label: 'Date', type: 'date', required: true, maxToday: true },
      { name: 'PartyID', label: 'Paid To', type: 'select', required: true, party: 'Supplier', placeholder: 'Select party', hint: row && !row.partyId ? 'Entered earlier as: ' + row.paidTo : '' },
      { name: 'SubCategory', label: 'Item (what was it?)', type: 'select', dependsOn: 'Category', optionsFn: v => (v.Category ? walletItems(v.Category) : allItems()), placeholder: 'Select item' },
      { name: 'Category', label: 'Category (fills itself)', type: 'select', options: cfgVals('BudgetCategory'), required: true },
      { name: 'LocationID', label: 'Location', type: 'select', options: S.locations.map(l => ({ v: l.LocationID, l: l.DisplayName })), required: S.locations.length > 0 },
      { name: 'Basis', label: 'Paid by', type: 'select', required: true, options: [{ v: 'qty', l: 'Quantity × rate' }, { v: 'lump', l: 'Lump sum (no quantity)' }] },
      { name: 'Qty', label: 'Quantity', type: 'number', required: true, positive: true, showIf: v => v.Basis === 'qty' },
      { name: 'Unit', label: 'Unit', type: 'select', required: true, options: cfgVals('Unit'), showIf: v => v.Basis === 'qty' },
      { name: 'Rate', label: 'Rate (per unit)', type: 'number', required: true, positive: true, showIf: v => v.Basis === 'qty' },
      { name: 'Amount', label: 'Amount', type: 'number', required: true, positive: true, showIf: v => v.Basis === 'lump' },
      { name: 'amt', type: 'info', showIf: v => v.Basis === 'qty', compute: v => 'Amount: ' + money(expAmt(v)) },
      { name: 'Description', label: 'What was it for?', type: 'textarea', required: true, hint: 'e.g. 5 masons for boundary wall. For cement, steel and other material use "Material Bill".' },
      { name: 'BillLinks', label: row && row.machineId ? 'Bill / receipt photos (1 to 5)' : 'Bill photos (optional, up to 5)', type: 'files', required: !!(row && row.machineId), maxFiles: 5, wide: true, hint: 'Add a photo if you have a bill or slip.',
        stamp: v => ['BILL · ' + (v.SubCategory || v.Category || ''), nameOf(S.parties, v.PartyID) + (expAmt(v) ? ' · ' + money(expAmt(v)) : ''), locName(v.LocationID)] }
    ],
    onChange: (v, set, changed) => {                 // party picked → fill category, item and location from the last entry of that party
      if (changed === 'SubCategory' && v.SubCategory) {      // item picked → its category fills itself
        const m = (S.cfg.SubCategory || []).filter(s => s.value === v.SubCategory);
        if (m.length && !m.some(s => !s.parent || s.parent === v.Category)) { set('Category', m[0].parent); set('SubCategory', v.SubCategory); }
        return;
      }
      if (changed !== 'PartyID' || v.Category) return;
      const p = (past || []).find(x => x.partyId && x.partyId === v.PartyID && !x.machineId && !x.purchaseId); if (!p) return;
      set('Category', p.category); set('SubCategory', p.subCategory); if (!v.LocationID) set('LocationID', p.locationId);
    },
    buttons: [{ label: !S.approval ? 'Save' : (row ? 'Save & Resend' : 'Submit'), primary: true }],
    validate: v => v.ExpenseDate > today() ? 'Date cannot be in the future' : (walletItems(v.Category).length && !v.SubCategory ? 'Item is required' : null),
    onSubmit: async (v, btn, rk) => {
      await api('saveWalletExpense', { record: Object.assign({ ExpenseID: row ? row.id : '', MachineID: row ? row.machineId : '' }, v, { Amount: expAmt(v) }), requestKey: rk });
      toast(row ? 'Expense updated' : S.approval ? 'Expense submitted for approval' : 'Expense saved'); done();
    }
  });
}
function fundRequestForm(done) {
  formModal({
    form: 'fundRequest', title: 'Request Funds', values: {}, draftKey: 'fundRequest', cls: 'narrow',
    fields: [
      { name: 'Amount', label: 'Amount needed', type: 'number', required: true, positive: true, wide: true },
      { name: 'Purpose', label: 'Purpose', type: 'textarea', required: true }
    ],
    buttons: [{ label: 'Send Request', primary: true }],
    onSubmit: async (v, btn, rk) => { await api('requestFund', { record: v, requestKey: rk }); toast('Request sent to both owners'); done(); }
  });
}
function fundForm(userId, done) {
  formModal({
    form: 'fund', title: 'Give Funds to PM', values: { FundDate: today(), ReceivedBy: userId }, draftKey: 'fund',
    fields: [
      { name: 'ReceivedBy', label: 'Project Manager', type: 'select', required: true, options: S.walletUsers.map(u => ({ v: u.id, l: u.name })) },
      { name: 'FundDate', label: 'Date', type: 'date', required: true, maxToday: true },
      { name: 'Amount', label: 'Amount', type: 'number', required: true, positive: true },
      { name: 'Mode', label: 'Mode', type: 'select', required: true, options: cfgVals('PaymentMode') },
      accField('Account'),
      { name: 'Remarks', label: 'Remarks', type: 'textarea' },
      { name: 'by', type: 'info', compute: () => 'Given by: ' + S.me.name }
    ],
    buttons: [{ label: 'Save Fund', primary: true }],
    validate: v => v.FundDate > today() ? 'Date cannot be in the future' : null,
    onSubmit: async (v, btn, rk) => { await api('giveFund', { record: v, requestKey: rk }); toast('Fund saved'); done(); }
  });
}
VIEWS.wallet = async page => {
  const owner = can('wallet', 'approve'), spender = can('wallet', 'create') && !S.me.isSystem, reload = () => VIEWS.wallet(page);
  page.innerHTML = skeleton(5);
  let w;
  try { w = await api('wallet', { userId: walletPick }); }
  catch (e) { page.innerHTML = errorBox(e.message); $('[data-retry]', page).onclick = reload; return; }
  if (location.hash.slice(1) !== 'wallet' || !page.isConnected) return;
  if (!w.userId) { page.innerHTML = emptyBox('No project manager has wallet access yet', 'In Admin & Settings → Roles & Permissions, give the Project Manager role PM Wallet → View + Create.', 'hand-coins'); return; }
  walletPick = w.userId;
  const s = w.summary;
  const kpi = (icon, label, val, sub, cls) => `<div class="kpi ${cls || ''}"><span class="kpi-ic">${ic(icon)}</span><div class="k-label">${esc(label)}</div><div class="k-value">${money(val)}</div>${sub ? `<div class="k-sub">${esc(sub)}</div>` : ''}</div>`;
  page.innerHTML = `
    <div class="toolbar">
      ${owner && S.walletUsers.length > 1 ? `<select class="input sm" id="wPick">${optHtml(S.walletUsers.map(u => ({ v: u.id, l: u.name })), w.userId, 'Select PM')}</select>` : `<b>${esc(owner ? 'Wallet — ' + w.userName : 'My Wallet')}</b>`}
      <span class="spacer"></span>
      ${owner ? `<button class="btn btn-primary" id="wFund" type="button">${ic('banknote')}Give Funds</button>` : ''}
      ${spender ? `<button class="btn btn-ghost" id="wReq" type="button">${ic('hand-coins')}Request Funds</button><button class="btn btn-ghost" id="wAdd" type="button">${ic('plus')}Work / Other</button><button class="btn btn-primary" id="wBill" type="button">${ic('plus')}Material Bill</button>` : ''}
    </div>
    ${s.requestPending ? `<div class="banner">${ic('clock')}Fund request of ${money(s.requestPending)} is pending with the owners.</div>` : ''}
    <div class="kpis">
      ${kpi('hand-coins', 'Received', s.received, s.byOwner.map(o => o.name + ': ' + money(o.amount)).join(' · ') || 'No funds yet')}
      ${kpi('receipt', 'Spent', s.spent, s.count + ' entries')}
      ${kpi('wallet', 'Balance in hand', s.balance, s.balance < 0 ? 'Spent more than received' : '', s.balance < 0 ? 'neg' : '')}
      ${S.approval || s.pending ? kpi('clock', 'Pending approval', s.pending) : ''}
      ${S.approval ? kpi('circle-check-big', 'Approved', s.approved) : ''}
      ${S.approval || s.notApproved ? kpi('alert', 'Not approved', s.notApproved, 'Rejected + partial cuts', s.notApproved > 0 ? 'neg' : '') : ''}
    </div>
    <div class="card"><div class="card-head"><h3>Expenses</h3></div><div id="wExp"></div></div>
    <div class="card"><div class="card-head"><h3>Fund requests &amp; received</h3></div><div id="wFunds"></div></div>`;
  const wire = (host, rows, acts) => { host.onclick = e => { const a = e.target.closest('[data-i]'); if (a && acts) acts(rows[+a.dataset.i])[+a.dataset.j].fn(rows[+a.dataset.i]); }; };
  const showSt = S.approval || w.expenses.some(e => e.status !== 'Approved');      // status columns only when they say something
  const expActs = spender || S.me.isSystem ? r => [].concat(r.canEdit ? [{ label: 'Edit', fn: x => walletExpenseForm(x, reload) }] : [], r.canCancel ? [{ label: 'Cancel', danger: true, fn: x => removeRow('cancelBillPayment', { id: x.id }, 'Cancel this payment of ' + money(x.total) + '? The bill ' + x.purchaseId + ' and its stock stay; the amount becomes unpaid.', reload) }] : [],
    r.canDelete ? [{ label: 'Delete', danger: true, fn: x => removeRow('deleteExpense', { id: x.id }, 'Delete ' + x.id + ' of ' + money(x.total) + '? The amount goes back to the wallet balance.', reload) }] : []) : null;
  const expHost = $('#wExp', page);
  expHost.innerHTML = w.expenses.length ? tableHtml([
    { k: 'id', label: 'Expense', html: (v, r) => `<b>${esc(v)}</b><small class="sub">${esc(fmtDate(r.date))}</small>` },
    { k: 'category', label: 'Item / Paid to', html: (v, r) => esc(v) + (r.subCategory ? ' · ' + esc(r.subCategory) : '') + `<small class="sub">${esc(r.paidTo)}${r.locationId ? ' · ' + esc(locName(r.locationId)) : ''}</small>` },
    { k: 'description', label: 'Paid against', wrap: true, html: (v, r) => esc(v) + qtyLine(r.qty, r.unit, r.rate) },
    { k: 'total', label: 'Amount', num: true, html: v => money(v) },
    { k: 'approved', label: 'Approved', num: true, st: 1, html: v => (v === '' ? '—' : money(v)) },
    { k: 'status', label: 'Status', st: 1, html: (v, r) => badge(v) + (r.actionBy ? `<small class="sub">by ${esc(r.actionBy)}</small>` : '') + (r.note ? `<small class="sub">${esc(r.note)}</small>` : '') },
    { k: 'bills', label: 'Bills', html: v => billChips(v) }
  ].concat(xCols(['walletExpense', 'machinePay'], 'id')).filter(c => showSt || !c.st), w.expenses, expActs) : '<p class="muted">No expenses yet.</p>';
  wire(expHost, w.expenses, expActs);
  const fundActs = (S.me.isSystem || spender) ? r => [].concat(
    r.canCancel ? [{ label: 'Cancel', danger: true, fn: x => removeRow('deleteFund', { id: x.id }, 'Cancel fund request ' + x.id + ' of ' + money(x.requested) + '?', reload) }] : [],
    S.me.isSystem && r.givenBy !== 'Scrap sale' ? [{ label: 'Delete', danger: true, fn: x => removeRow('deleteFund', { id: x.id }, 'Delete fund entry ' + x.id + '?', reload) }] : []) : null;
  const fundHost = $('#wFunds', page);
  fundHost.innerHTML = w.funds.length ? tableHtml([
    { k: 'id', label: 'Fund', html: (v, r) => `<b>${esc(v)}</b><small class="sub">${esc(fmtDate(r.date))}</small>` },
    { k: 'purpose', label: 'Purpose', wrap: true },
    { k: 'requested', label: 'Requested', num: true, html: v => (v === '' ? '—' : money(v)) },
    { k: 'amount', label: 'Received', num: true, html: (v, r) => (r.status === 'Pending' || r.status === 'Rejected' ? '—' : money(v)) },
    { k: 'status', label: 'Status', html: (v, r) => badge(v) + (r.givenBy ? `<small class="sub">${v === 'Rejected' ? 'by ' : 'Given by: '}${esc(r.givenBy)}${r.mode ? ' · ' + esc(r.mode) : ''}</small>` : '') + (r.note ? `<small class="sub">${esc(r.note)}</small>` : '') }
  ].concat(xCols(['fund', 'fundRequest'], 'id')), w.funds, fundActs) : '<p class="muted">No funds received yet.</p>';
  wire(fundHost, w.funds, fundActs);
  const pick = $('#wPick', page); if (pick) pick.onchange = () => { walletPick = pick.value; reload(); };
  const fb = $('#wFund', page); if (fb) fb.onclick = () => fundForm(w.userId, reload);
  const ab = $('#wAdd', page); if (ab) ab.onclick = () => walletExpenseForm(null, reload, w.expenses);
  const mb = $('#wBill', page); if (mb) mb.onclick = () => billForm(null, reload);
  const rb = $('#wReq', page); if (rb) rb.onclick = () => (s.requestPending ? toast('Your previous request is still pending — wait for it to be approved, or cancel it', false) : fundRequestForm(reload));
};

/* ---------------- Machines: JCB hours (start/stop meter) · tractor trips ---------------- */
const MF = { machine: '', location: '', from: '', to: '' };
const machineItems = () => (S.cfg.SubCategory || []).filter(s => s.parent === 'Plant & Equipment').map(s => s.value);
const locOpts = () => S.locations.map(l => ({ v: l.LocationID, l: l.DisplayName }));
const unitOf = m => (m.type === 'Hours' ? 'hours' : 'trips');
function machineForm(m, done) {
  formModal({
    form: 'machine', recId: m && m.id, title: m ? 'Edit Machine' : 'Add Machine', editing: !!m,
    values: m ? { Name: m.name, Type: m.type, Item: m.item, PartyID: m.partyId, Rate: m.rate } : { Type: 'Hours' },
    fields: [
      { name: 'Name', label: 'Machine name', required: true, wide: true, hint: 'e.g. JCB 3DX, Tractor – Water Tanker' },
      { name: 'Type', label: 'Billed by', type: 'select', required: true, options: [{ v: 'Hours', l: 'Hours (meter + start/stop)' }, { v: 'Trips', l: 'Trips' }] },
      { name: 'Item', label: 'Expense item', type: 'select', required: true, options: machineItems() },
      { name: 'PartyID', label: 'Machine owner', type: 'select', required: true, party: 'Contractor', placeholder: 'Select party', hint: m && !m.partyId && m.ownerName ? 'Entered earlier as: ' + m.ownerName : '' },
      { name: 'Rate', label: 'Rate (per hour / per trip)', type: 'number', required: true, positive: true, hint: m ? 'A new rate applies to new entries only' : '' }
    ],
    onSubmit: async v => { await api('saveMachine', { record: Object.assign({ MachineID: m ? m.id : '' }, v) }); toast('Machine saved'); done(); }
  });
}
function machineStartForm(m, done) {
  formModal({
    form: 'machineStart', title: 'Start — ' + m.name, cls: 'narrow', values: {},
    fields: [
      { name: 'locationId', label: 'Location', type: 'select', options: locOpts(), required: S.locations.length > 0, wide: true },
      { name: 'reading', label: 'Meter reading (now)', type: 'number', required: true, wide: true },
      { name: 'photo', label: 'Meter photo', type: 'file', camera: true, required: true, wide: true, stamp: v => [m.name + ' · START', 'Meter: ' + (v.reading === '' ? '—' : v.reading), locName(v.locationId)] },
      { name: 'note', type: 'info', compute: () => 'Start time is saved automatically from the server.' }
    ],
    buttons: [{ label: 'Start', primary: true }],
    onSubmit: async (v, b, rk) => { await api('machineStart', { machineId: m.id, locationId: v.locationId, reading: v.reading, photo: v.photo, requestKey: rk }); toast(m.name + ' started'); done(); }
  });
}
function machineStopForm(m, done) {
  const r = m.running;
  formModal({
    form: 'machineStop', recId: m.running.logId, title: 'Stop — ' + m.name, cls: 'narrow', values: {},
    fields: [
      { name: 'info', type: 'info', compute: () => 'Start: ' + fmtDate(r.startAt) + ' · Reading ' + r.startReading },
      { name: 'reading', label: 'Meter reading (now)', type: 'number', required: true, wide: true },
      { name: 'photo', label: 'Meter photo', type: 'file', camera: true, required: true, wide: true, stamp: v => [m.name + ' · STOP', 'Meter: ' + (v.reading === '' ? '—' : v.reading), r.location] },
      { name: 'manual', label: 'Hours run (your count)', type: 'number', required: true, positive: true, wide: true }
    ],
    validate: v => (v.reading < Number(r.startReading) ? 'Stop reading cannot be less than the start reading (' + r.startReading + ')' : (v.manual > 24 ? 'Hours cannot be more than 24' : null)),
    buttons: [{ label: 'Stop', primary: true }],
    onSubmit: async v => {
      const res = await api('machineStop', { logId: r.logId, reading: v.reading, photo: v.photo, manual: v.manual });
      toast(res.flags ? m.name + ' stopped — mismatch found, flagged for the owner' : m.name + ' stopped', !res.flags); done();
    }
  });
}
function machineTripForm(m, done) {
  formModal({
    form: 'machineTrip', title: 'Trips — ' + m.name, cls: 'narrow', values: { date: today() },
    fields: [
      { name: 'date', label: 'Date', type: 'date', required: true, maxToday: true, wide: true },
      { name: 'locationId', label: 'Location', type: 'select', options: locOpts(), required: S.locations.length > 0, wide: true },
      { name: 'trips', label: 'Number of trips', type: 'number', required: true, positive: true, wide: true },
      { name: 'photo', label: 'Photo (slip / machine)', type: 'file', camera: true, required: true, wide: true, stamp: v => [m.name + ' · TRIPS: ' + (v.trips || '—'), locName(v.locationId)] },
      { name: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    buttons: [{ label: 'Save', primary: true }],
    onSubmit: async (v, b, rk) => { await api('machineTrip', { machineId: m.id, date: v.date, locationId: v.locationId, trips: v.trips, photo: v.photo, remarks: v.remarks, requestKey: rk }); toast('Trips saved'); done(); }
  });
}
function machinePayForm(m, done) {
  formModal({
    form: 'machinePay', title: 'Payment — ' + m.name,
    values: { ExpenseDate: today(), Amount: m.balance > 0 ? m.balance : '', PartyID: m.partyId, Description: 'Payment for ' + m.name + ' — ' + m.qty + ' ' + unitOf(m) },
    fields: [
      { name: 'calc', type: 'info', compute: () => m.qty + ' ' + unitOf(m) + ' · Payable ' + money(m.payable) + ' · Paid ' + money(m.paid) + ' · Balance ' + money(m.balance) },
      { name: 'ExpenseDate', label: 'Date', type: 'date', required: true, maxToday: true },
      { name: 'Amount', label: 'Amount', type: 'number', required: true, positive: true },
      { name: 'LocationID', label: 'Location', type: 'select', options: locOpts(), required: S.locations.length > 0 },
      { name: 'PartyID', label: 'Paid to', type: 'select', required: true, party: 'Contractor', placeholder: 'Select party', hint: !m.partyId && m.ownerName ? 'Machine owner: ' + m.ownerName : '' },
      { name: 'Description', label: 'Description', type: 'textarea', required: true },
      { name: 'BillLinks', label: 'Bill / receipt photos (1 to 5)', type: 'files', required: true, maxFiles: 5, wide: true, stamp: v => ['PAYMENT · ' + m.name, nameOf(S.parties, v.PartyID) + (v.Amount ? ' · ' + money(v.Amount) : '')] }
    ],
    buttons: [{ label: S.approval ? 'Submit for approval' : 'Save payment', primary: true }],
    validate: v => (v.Amount > m.balance + 0.005 ? 'Balance payable is only ' + money(m.balance) : null),
    onSubmit: async (v, b, rk) => {
      await api('saveWalletExpense', { record: Object.assign({ ExpenseID: '', MachineID: m.id, Category: 'Plant & Equipment', SubCategory: m.item }, v), requestKey: rk });
      toast(S.approval ? 'Payment sent to the owners for approval' : 'Payment saved'); done();
    }
  });
}
const photoChips = r => [[r.startPhoto, r.type === 'Hours' ? 'Start' : 'Photo'], [r.stopPhoto, 'Stop']].filter(p => p[0]).map(p => `<a class="bill-chip" href="${esc(p[0])}" target="_blank" rel="noopener">${p[1]}</a>`).join(' ');
VIEWS.machines = async page => {
  const owner = can('wallet', 'approve'), spender = can('wallet', 'create') && !S.me.isSystem, reload = () => VIEWS.machines(page);
  page.innerHTML = skeleton(5);
  let r;
  try { r = await api('machines', MF); } catch (e) { page.innerHTML = errorBox(e.message); $('[data-retry]', page).onclick = reload; return; }
  if (location.hash.slice(1) !== 'machines') return;
  const ms = r.machines, running = ms.filter(m => m.running);
  const card = (m, i) => `<div class="card mc">
      <div class="card-head"><h3>${esc(m.name)}</h3>${m.running ? '<span class="badge ok">Running</span>' : ''}</div>
      <div class="muted">${m.type === 'Hours' ? 'Hours' : 'Trips'} · ${money(m.rate)} / ${m.type === 'Hours' ? 'hour' : 'trip'}${m.ownerName ? ' · ' + esc(m.ownerName) : ''}${m.ownerPhone ? ' · ' + esc(m.ownerPhone) : ''}</div>
      ${xText('machine', m.id)}
      <div class="mc-stats">
        <div><span>${m.type === 'Hours' ? 'Hours (PM)' : 'Trips'}</span><b>${m.qty}</b></div>
        ${m.type === 'Hours' ? `<div><span>Meter hours</span><b>${m.meter}</b></div>` : ''}
        <div><span>Payable</span><b>${money(m.payable)}</b></div>
        <div><span>Paid${m.pending ? ' (incl. pending)' : ''}</span><b>${money(m.paid)}</b></div>
        <div><span>Balance</span><b class="${m.balance < 0 ? 'neg' : ''}">${money(m.balance)}</b></div>
      </div>
      ${m.flags ? `<div class="mc-flag">${ic('alert')}${m.flags} entries with mismatch — see the log below</div>` : ''}
      ${m.running ? `<div class="muted">Start: ${esc(fmtDate(m.running.startAt))} · Reading ${esc(m.running.startReading)}${m.running.location ? ' · ' + esc(m.running.location) : ''}</div>` : ''}
      <div class="mc-acts">
        ${spender && m.type === 'Hours' ? (m.running ? `<button class="btn btn-danger" type="button" data-mk="stop" data-mi="${i}">Stop</button>` : `<button class="btn btn-primary" type="button" data-mk="start" data-mi="${i}">Start</button>`) : ''}
        ${spender && m.type === 'Trips' ? `<button class="btn btn-primary" type="button" data-mk="trip" data-mi="${i}">${ic('plus')}Trips</button>` : ''}
        ${spender ? `<button class="btn btn-ghost" type="button" data-mk="pay" data-mi="${i}">Payment</button>` : ''}
        ${owner ? `<button class="btn btn-ghost" type="button" data-mk="edit" data-mi="${i}">Edit</button>` : ''}
      </div></div>`;
  page.innerHTML = `
    <div class="toolbar"><b>${owner ? 'Machines — hours, trips and payments' : 'Machines'}</b><span class="spacer"></span>${owner ? `<button class="btn btn-primary" id="mAdd" type="button">${ic('plus')}Machine</button>` : ''}</div>
    ${running.length ? `<div class="banner">${ic('clock')}Running now: ${running.map(m => esc(m.name) + ' (since ' + esc(String(fmtDate(m.running.startAt)).slice(11)) + ')').join(', ')}</div>` : ''}
    ${ms.length ? `<div class="mc-grid">${ms.map(card).join('')}</div>` : emptyBox('No machines yet', owner ? 'Use "+ Machine" to add a JCB / tractor.' : 'Ask the owner to add a machine.', 'truck')}
    <div class="card"><div class="card-head"><h3>Machine log</h3><button class="btn btn-ghost" id="mCsv" type="button">${ic('download')}CSV</button></div>
      <div class="toolbar">
        <select class="input sm" id="fM">${optHtml(ms.map(m => ({ v: m.id, l: m.name })), MF.machine, 'Machine: All')}</select>
        <select class="input sm" id="fL">${optHtml(locOpts(), MF.location, 'Location: All')}</select>
        <label class="date-f">From<input class="input sm" type="date" id="fF" value="${esc(MF.from)}"></label><label class="date-f">To<input class="input sm" type="date" id="fT" value="${esc(MF.to)}"></label>
      </div><div id="mLogs"></div></div>`;
  const cols = [
    { k: 'date', label: 'Date', html: (v, x) => `<b>${esc(fmtDate(v))}</b><small class="sub">${esc(x.by)}</small>` },
    { k: 'machine', label: 'Machine / Location', html: (v, x) => esc(v) + `<small class="sub">${esc(x.location || '—')}</small>` },
    { k: 'qty', label: 'PM hours / trips', num: true, html: (v, x) => (v === '' ? '—' : `<b>${esc(v)}</b>`) },
    { k: 'startReading', label: 'Meter reading', html: (v, x) => (x.type !== 'Hours' ? '—' : esc(v) + ' → ' + (x.status === 'Running' ? '<span class="badge ok">Running</span>' : esc(x.stopReading) + `<small class="sub">Meter ${esc(x.meter)}h · Clock ${esc(x.clock)}h</small>`)) },
    { k: 'startPhoto', label: 'Photos', html: (v, x) => photoChips(x) + xText(['machineStart', 'machineStop', 'machineTrip'], x.id) },
    { k: 'flags', label: 'Check', wrap: true, html: v => (v ? `<span class="badge bad">Mismatch</span><small class="sub flag-txt">${esc(v)}</small>` : '<span class="badge ok">OK</span>') }
  ];
  const acts = r.logs.some(x => x.canDelete) ? x => (x.canDelete ? [{ label: x.status === 'Running' && !S.me.isSystem ? 'Cancel' : 'Delete', danger: true, fn: y => removeRow('deleteMachineLog', { id: y.id }, (y.status === 'Running' ? 'Cancel this start entry?' : 'Delete log ' + y.id + '?'), reload) }] : []) : null;
  const host = $('#mLogs', page);
  host.innerHTML = r.logs.length ? tableHtml(cols, r.logs, acts) : '<p class="muted">No entries for this filter.</p>';
  host.onclick = e => { const a = e.target.closest('[data-i]'); if (a && acts) acts(r.logs[+a.dataset.i])[+a.dataset.j].fn(r.logs[+a.dataset.i]); };
  const grid = $('.mc-grid', page);
  if (grid) grid.onclick = e => {
    const b = e.target.closest('[data-mk]'); if (!b) return;
    const m = ms[+b.dataset.mi];
    ({ start: () => machineStartForm(m, reload), stop: () => machineStopForm(m, reload), trip: () => machineTripForm(m, reload), pay: () => machinePayForm(m, reload), edit: () => machineForm(m, reload) })[b.dataset.mk]();
  };
  const add = $('#mAdd', page); if (add) add.onclick = () => machineForm(null, reload);
  [['fM', 'machine'], ['fL', 'location'], ['fF', 'from'], ['fT', 'to']].forEach(p => { $('#' + p[0], page).onchange = e => { MF[p[1]] = e.target.value; reload(); }; });
  $('#mCsv', page).onclick = () => exportCSV('machine_log', ['Date', 'Machine', 'Location', 'Start reading', 'Stop reading', 'PM hours/trips', 'Meter hours', 'Clock hours', 'Status', 'Flags', 'Start time', 'Stop time', 'Entered by', 'Start/Trip photo', 'Stop photo'].concat(xHead(['machineStart', 'machineStop', 'machineTrip'])),
    r.logs.map(x => [x.date, x.machine, x.location, x.startReading, x.stopReading, x.qty, x.meter, x.clock, x.status, x.flags, x.startAt, x.stopAt, x.by, x.startPhoto, x.stopPhoto].concat(xRow(['machineStart', 'machineStop', 'machineTrip'], x.id))));
};

/* ---------------- Site store · Daily work · Scrap ---------------- */
const canEntry = () => S.me.isSystem || can('wallet', 'create') || can('wallet', 'approve');
const stockOpts = items => items.map(i => ({ v: i.id, l: i.name + ' (stock ' + i.stock + ' ' + i.unit + ')' }));
const bindActs = (host, rows, acts) => { host.onclick = e => { const a = e.target.closest('[data-i]'); if (a && acts) acts(rows[+a.dataset.i])[+a.dataset.j].fn(rows[+a.dataset.i]); }; };
const linkChip = (u, label) => (u ? `<a class="bill-chip" href="${esc(u)}" target="_blank" rel="noopener">${esc(label)}</a>` : '');

const SF = { item: '', from: '', to: '' };
function storeItemForm(it, done) {
  const locked = it && (it.inQty || it.outQty) && !S.me.isSystem;
  formModal({
    form: 'storeItem', recId: it && it.id, title: it ? 'Edit item' : 'New item', editing: !!it,
    values: it ? { Name: it.name, Unit: it.unit, OpeningQty: it.opening, MinStock: it.min || '', ExpItem: it.expItem } : {},
    fields: [
      { name: 'Name', label: 'Item name', required: true, wide: true, hint: 'e.g. Cement OPC 53, TMT 12mm, Red Bricks' },
      { name: 'Unit', label: 'Unit', type: 'select', required: true, options: cfgVals('Unit') },
      { name: 'ExpItem', label: 'Expense item (for reports)', type: 'select', required: true, options: (S.cfg.SubCategory || []).filter(s => s.parent).map(s => ({ v: s.parent + '|' + s.value, l: s.value + ' (' + s.parent + ')' })) },
      { name: 'OpeningQty', label: 'Opening stock', type: 'number', hint: locked ? 'Entries exist — only the owner can change the opening stock' : 'Quantity in the store right now' },
      { name: 'MinStock', label: 'Low stock alert', type: 'number', hint: 'Item turns red when stock falls to this level' }
    ],
    onSubmit: async v => { const r = await api('saveStoreItem', { record: Object.assign({ ItemID: it ? it.id : '' }, v) }); toast('Item saved'); done(r.id, v); }
  });
}
function storeTxnForm(type, items, done) {
  const isIn = type === 'IN', find = id => items.find(i => i.id === id);
  formModal({
    form: isIn ? 'stockIn' : 'stockOut', title: isIn ? 'Stock IN without bill' : 'Stock OUT', values: { TxnDate: today() }, draftKey: 'store' + type,
    fields: [
      { name: 'TxnDate', label: 'Date', type: 'date', required: true, maxToday: true },
      { name: 'ItemID', label: 'Item', type: 'select', required: true, options: stockOpts(items) },
      { name: 'Qty', label: 'Quantity', type: 'number', required: true, positive: true },
      isIn ? { name: 'PartyID', label: 'Supplier', type: 'select', required: true, party: 'Supplier', only: true, placeholder: 'Select supplier' }
        : { name: 'LocationID', label: 'Issued to (location)', type: 'select', options: locOpts(), required: S.locations.length > 0 },
      { name: 'Remarks', label: isIn ? 'Remarks' : 'Reason', type: 'textarea', required: !isIn }
    ].concat(isIn ? [{ name: 'Source', label: 'Challan no.', max: 120 }, { name: 'Photo', label: 'Challan / material photo', type: 'file', required: true, wide: true,
      stamp: v => { const it = find(v.ItemID); return ['STORE IN · ' + (it ? it.name : ''), (v.Qty || '') + ' ' + (it ? it.unit : '') + (v.PartyID ? ' · ' + nameOf(S.parties, v.PartyID) : '')]; } }] : []),
    validate: v => { const it = find(v.ItemID); return !isIn && it && v.Qty > it.stock ? 'Only ' + it.stock + ' ' + it.unit + ' in store' : null; },
    buttons: [{ label: 'Save', primary: true }],
    onSubmit: async (v, b, rk) => { await api('storeTxn', { record: Object.assign({ Type: type }, v), requestKey: rk }); toast(isIn ? 'Stock IN saved' : 'Stock OUT saved'); done(); }
  });
}
VIEWS.store = async page => {
  const entry = canEntry(), reload = () => VIEWS.store(page);
  page.innerHTML = skeleton(5);
  let r;
  try { r = await api('store', SF); } catch (e) { page.innerHTML = errorBox(e.message); $('[data-retry]', page).onclick = reload; return; }
  if (location.hash.slice(1) !== 'store') return;
  const low = r.items.filter(i => i.low);
  page.innerHTML = `
    <div class="toolbar"><b>Site store</b><span class="spacer"></span>${entry ? `<button class="btn btn-ghost" id="sItem" type="button">${ic('plus')}Item</button><button class="btn btn-ghost" id="sOut" type="button">Stock OUT</button><button class="btn btn-ghost" id="sIn" type="button">IN without bill</button><button class="btn btn-primary" id="sBill" type="button">${ic('plus')}Material Bill</button>` : ''}</div>
    ${low.length ? `<div class="banner bad">${ic('alert')}Low stock: ${low.map(i => esc(i.name) + ' (' + i.stock + ' ' + esc(i.unit) + ')').join(', ')}</div>` : ''}
    <div class="card"><div class="card-head"><h3>Stock</h3></div><div id="sItems"></div></div>
    <div class="card"><div class="card-head"><h3>IN / OUT ledger</h3><button class="btn btn-ghost" id="sCsv" type="button">${ic('download')}CSV</button></div>
      <div class="toolbar"><select class="input sm" id="sfI">${optHtml(r.items.map(i => ({ v: i.id, l: i.name })), SF.item, 'Item: All')}</select>
        <label class="date-f">From<input class="input sm" type="date" id="sfF" value="${esc(SF.from)}"></label><label class="date-f">To<input class="input sm" type="date" id="sfT" value="${esc(SF.to)}"></label></div>
      <div id="sTx"></div></div>`;
  const iActs = entry ? x => [{ label: 'Edit', fn: y => storeItemForm(y, reload) }].concat(S.me.isSystem && !(x.inQty || x.outQty) ? [{ label: 'Delete', danger: true, fn: y => removeRow('deleteStoreItem', { id: y.id }, 'Delete item ' + y.name + '?', reload) }] : []) : null;
  const ih = $('#sItems', page);
  ih.innerHTML = r.items.length ? tableHtml([
    { k: 'name', label: 'Item', html: v => `<b>${esc(v)}</b>` }, { k: 'unit', label: 'Unit' },
    { k: 'opening', label: 'Opening', num: true }, { k: 'inQty', label: 'IN', num: true }, { k: 'outQty', label: 'OUT', num: true },
    { k: 'stock', label: 'Current stock', num: true, html: (v, x) => `<b class="${x.low ? 'txt-bad' : ''}">${esc(v)}</b>` },
    { k: 'min', label: 'Alert at', num: true, html: v => (v ? esc(v) : '—') }
  ].concat(xCols('storeItem', 'id')), r.items, iActs) : emptyBox('Store is empty', entry ? 'Use "+ Item" to add items like cement and steel with their opening stock.' : 'No items yet.', 'warehouse');
  bindActs(ih, r.items, iActs);
  const tActs = r.txns.some(x => x.canDelete) ? x => (x.canDelete ? [{ label: 'Delete', danger: true, fn: y => removeRow('deleteStoreTxn', { id: y.id }, 'Delete entry ' + y.id + '?', reload) }] : []) : null;
  const th = $('#sTx', page);
  th.innerHTML = r.txns.length ? tableHtml([
    { k: 'date', label: 'Date', html: (v, x) => `<b>${esc(fmtDate(v))}</b><small class="sub">${esc(x.by)}</small>` },
    { k: 'item', label: 'Item' },
    { k: 'type', label: 'IN / OUT', html: v => `<span class="badge ${v === 'IN' ? 'ok' : 'info'}">${esc(v)}</span>` },
    { k: 'qty', label: 'Qty', num: true, html: (v, x) => `<b>${x.type === 'IN' ? '+' : '−'}${esc(v)}</b> ${esc(x.unit)}` },
    { k: 'rate', label: 'Rate', num: true, html: v => (Number(v) > 0 ? money(v) : '—') },
    { k: 'source', label: 'From / To', wrap: true, html: (v, x) => (x.type === 'IN' ? esc(v) : esc(x.location || '—')) + (x.refType === 'DailyWork' ? `<small class="sub">Daily work ${esc(x.refId)}: ${esc(x.remarks)}</small>` : (x.refType === 'Purchase' ? `<small class="sub">Material bill ${esc(x.refId)}</small>` : '') + (x.remarks ? `<small class="sub">${esc(x.remarks)}</small>` : '')) },
    { k: 'photo', label: 'Photo', html: v => linkChip(v, 'Challan') || '—' }
  ].concat(xCols(['stockIn', 'stockOut'], 'id')), r.txns, tActs) : '<p class="muted">No entries for this filter.</p>';
  bindActs(th, r.txns, tActs);
  const need = fn => () => (r.items.length ? fn() : toast('Add an item first using "+ Item"', false));
  const bI = $('#sItem', page); if (bI) bI.onclick = () => storeItemForm(null, reload);
  const bB = $('#sBill', page); if (bB) bB.onclick = () => billForm(null, reload);
  const bIn = $('#sIn', page); if (bIn) bIn.onclick = need(() => storeTxnForm('IN', r.items, reload));
  const bOut = $('#sOut', page); if (bOut) bOut.onclick = need(() => storeTxnForm('OUT', r.items, reload));
  [['sfI', 'item'], ['sfF', 'from'], ['sfT', 'to']].forEach(p => { $('#' + p[0], page).onchange = e => { SF[p[1]] = e.target.value; reload(); }; });
  $('#sCsv', page).onclick = () => exportCSV('store_ledger', ['Date', 'Item', 'Type', 'Qty', 'Unit', 'Rate', 'From (IN)', 'Location (OUT)', 'Reference', 'Remarks', 'Entered by', 'Photo'].concat(xHead(['stockIn', 'stockOut'])),
    r.txns.map(x => [x.date, x.item, x.type, x.qty, x.unit, x.rate, x.source, x.location, x.refId, x.remarks, x.by, x.photo].concat(xRow(['stockIn', 'stockOut'], x.id))));
};

const WF = { location: '', from: '', to: '' };
async function workForm(done) {
  let st;
  try { st = await api('store', {}); } catch (e) { return toast(e.message, false); }
  const items = st.items;
  formModal({
    form: 'dailyWork', title: 'Daily Work', values: { WorkDate: today() }, draftKey: 'dailyWork',
    fields: [
      { name: 'WorkDate', label: 'Date', type: 'date', required: true, maxToday: true },
      { name: 'LocationID', label: 'Location', type: 'select', options: locOpts(), required: S.locations.length > 0 },
      { name: 'Title', label: 'Work done', required: true, max: 150, wide: true, hint: 'e.g. Boundary wall brickwork, Column casting, Plaster' },
      { name: 'Description', label: 'Description', type: 'textarea', wide: true },
      { name: 'Materials', label: 'Material used (auto-deducted from store)', type: 'rows', options: () => stockOpts(items), placeholder: 'Select item', addLabel: 'Material', hint: items.length ? '' : 'No items in the store yet — add items in the Store tab first.' },
    ],
    validate: v => {
      const sum = {};
      for (const m of v.Materials) {
        if (!m.itemId) return 'Select the material item';
        if (!(m.qty > 0)) return 'Enter the material quantity';
        sum[m.itemId] = (sum[m.itemId] || 0) + m.qty;
      }
      for (const id in sum) { const it = items.find(i => i.id === id); if (it && sum[id] > it.stock) return it.name + ': only ' + it.stock + ' ' + it.unit + ' in store'; }
      return null;
    },
    buttons: [{ label: 'Save', primary: true }],
    onSubmit: async (v, b, rk) => { await api('saveDailyWork', { record: v, requestKey: rk }); toast('Daily work saved'); done(); }
  });
}
VIEWS.work = async page => {
  const entry = canEntry(), reload = () => VIEWS.work(page);
  page.innerHTML = skeleton(4);
  let r;
  try { r = await api('dailyWork', WF); } catch (e) { page.innerHTML = errorBox(e.message); $('[data-retry]', page).onclick = reload; return; }
  if (location.hash.slice(1) !== 'work') return;
  const card = (w, i) => `<div class="card dw">
      <div class="dw-head"><span><b>${esc(fmtDate(w.date))}</b> · ${esc(w.location || '—')}</span>${w.canDelete ? `<button class="btn-link danger" type="button" data-del="${i}">Delete</button>` : ''}</div>
      <h3>${esc(w.title)}</h3>
      ${w.description ? `<p class="muted dw-desc">${esc(w.description)}</p>` : ''}
      ${xText('dailyWork', w.id)}<div class="dw-meta"><span class="muted">by ${esc(w.by)}</span></div>
      ${w.materials.length ? `<div class="dw-chips">${w.materials.map(m => `<span class="mat-chip">${esc(m.name)}: ${esc(m.qty)} ${esc(m.unit)}</span>`).join('')}</div>` : ''}
    </div>`;
  page.innerHTML = `
    <div class="toolbar"><select class="input sm" id="wfL">${optHtml(locOpts(), WF.location, 'Location: All')}</select>
      <label class="date-f">From<input class="input sm" type="date" id="wfF" value="${esc(WF.from)}"></label><label class="date-f">To<input class="input sm" type="date" id="wfT" value="${esc(WF.to)}"></label>
      <span class="spacer"></span><button class="btn btn-ghost" id="wfCsv" type="button">${ic('download')}CSV</button>${entry ? `<button class="btn btn-primary" id="wfAdd" type="button">${ic('plus')}Daily Work</button>` : ''}</div>
    <div class="dw-list">${r.rows.length ? r.rows.map(card).join('') : emptyBox('No entries', entry ? 'Use "+ Daily Work" to record the day\'s work and material used.' : 'No work recorded yet.', 'clipboard')}</div>`;
  $$('[data-del]', page).forEach(b => { b.onclick = () => { const w = r.rows[+b.dataset.del]; removeRow('deleteDailyWork', { id: w.id }, 'Delete ' + w.id + '? Its material will be added back to the store.', reload); }; });
  const add = $('#wfAdd', page); if (add) add.onclick = () => workForm(reload);
  [['wfL', 'location'], ['wfF', 'from'], ['wfT', 'to']].forEach(p => { $('#' + p[0], page).onchange = e => { WF[p[1]] = e.target.value; reload(); }; });
  $('#wfCsv', page).onclick = () => exportCSV('daily_work', ['Date', 'Location', 'Work done', 'Description', 'Materials used', 'Entered by'].concat(xHead('dailyWork')),
    r.rows.map(w => [w.date, w.location, w.title, w.description, w.materials.map(m => m.name + ' ' + m.qty + ' ' + m.unit).join('; '), w.by].concat(xRow('dailyWork', w.id))));
};

const XF = { from: '', to: '' };
function scrapForm(done) {
  formModal({
    form: 'scrap', title: 'Scrap sale', values: { SaleDate: today() }, draftKey: 'scrap',
    fields: [
      { name: 'SaleDate', label: 'Date', type: 'date', required: true, maxToday: true },
      { name: 'Material', label: 'Scrap material', required: true, max: 100, hint: 'e.g. Steel cut pieces, Empty cement bags, Wood' },
      { name: 'Qty', label: 'Quantity', type: 'number', required: true, positive: true },
      { name: 'Unit', label: 'Unit', type: 'select', required: true, options: cfgVals('Unit') },
      { name: 'Rate', label: 'Rate (per unit)', type: 'number', required: true, positive: true },
      { name: 'amt', type: 'info', compute: v => 'Amount: ' + money((Number(v.Qty) || 0) * (Number(v.Rate) || 0)) + ' — added to the PM wallet as received' },
      { name: 'PartyID', label: 'Buyer (scrap dealer)', type: 'select', required: true, party: 'Other', placeholder: 'Select buyer' },
      { name: 'Mode', label: 'Payment mode', type: 'select', required: true, options: cfgVals('PaymentMode') },
      { name: 'Slip', label: 'Slip / weighbridge photo', type: 'file', required: true, wide: true,
        stamp: v => ['SCRAP · ' + (v.Material || ''), (v.Qty || '') + ' ' + (v.Unit || '') + ' × ' + (v.Rate || '') + (v.PartyID ? ' · ' + nameOf(S.parties, v.PartyID) : '')] },
      { name: 'Remarks', label: 'Remarks', type: 'textarea' }
    ],
    buttons: [{ label: 'Save', primary: true }],
    onSubmit: async (v, b, rk) => { await api('saveScrap', { record: v, requestKey: rk }); toast('Scrap sale saved — added to the wallet'); done(); }
  });
}
VIEWS.scrap = async page => {
  const entry = canEntry(), reload = () => VIEWS.scrap(page);
  page.innerHTML = skeleton(4);
  let r;
  try { r = await api('scrap', XF); } catch (e) { page.innerHTML = errorBox(e.message); $('[data-retry]', page).onclick = reload; return; }
  if (location.hash.slice(1) !== 'scrap') return;
  page.innerHTML = `
    <div class="toolbar"><label class="date-f">From<input class="input sm" type="date" id="xfF" value="${esc(XF.from)}"></label><label class="date-f">To<input class="input sm" type="date" id="xfT" value="${esc(XF.to)}"></label>
      <span class="spacer"></span><button class="btn btn-ghost" id="xfCsv" type="button">${ic('download')}CSV</button>${entry ? `<button class="btn btn-primary" id="xfAdd" type="button">${ic('plus')}Scrap sale</button>` : ''}</div>
    <div class="kpis"><div class="kpi"><span class="kpi-ic">${ic('recycle')}</span><div class="k-label">Scrap income</div><div class="k-value">${money(r.total)}</div><div class="k-sub">${r.rows.length} entries</div></div></div>
    <div class="card"><div id="xRows"></div></div>`;
  const acts = r.rows.some(x => x.canDelete) ? x => (x.canDelete ? [{ label: 'Delete', danger: true, fn: y => removeRow('deleteScrap', { id: y.id }, 'Delete ' + y.id + '? ' + money(y.amount) + ' will also be removed from the wallet.', reload) }] : []) : null;
  const h = $('#xRows', page);
  h.innerHTML = r.rows.length ? tableHtml([
    { k: 'date', label: 'Date', html: (v, x) => `<b>${esc(fmtDate(v))}</b><small class="sub">${esc(x.by)}</small>` },
    { k: 'material', label: 'Material', wrap: true, html: (v, x) => esc(v) + (x.remarks ? `<small class="sub">${esc(x.remarks)}</small>` : '') },
    { k: 'qty', label: 'Qty', num: true, html: (v, x) => esc(v) + ' ' + esc(x.unit) },
    { k: 'rate', label: 'Rate', num: true, html: v => money(v) },
    { k: 'amount', label: 'Amount', num: true, html: v => `<b>${money(v)}</b>` },
    { k: 'buyer', label: 'Buyer / mode', html: (v, x) => esc(v) + `<small class="sub">${esc(x.mode)}</small>` },
    { k: 'slip', label: 'Slip', html: v => linkChip(v, 'Slip') || '—' }
  ].concat(xCols('scrap', 'id')), r.rows, acts) : emptyBox('No scrap sales yet', entry ? 'Use "+ Scrap sale" to add an entry.' : '', 'recycle');
  bindActs(h, r.rows, acts);
  const add = $('#xfAdd', page); if (add) add.onclick = () => scrapForm(reload);
  [['xfF', 'from'], ['xfT', 'to']].forEach(p => { $('#' + p[0], page).onchange = e => { XF[p[1]] = e.target.value; reload(); }; });
  $('#xfCsv', page).onclick = () => exportCSV('scrap_sales', ['Date', 'Material', 'Qty', 'Unit', 'Rate', 'Amount', 'Buyer', 'Mode', 'Remarks', 'Entered by', 'Slip'].concat(xHead('scrap')),
    r.rows.map(x => [x.date, x.material, x.qty, x.unit, x.rate, x.amount, x.buyer, x.mode, x.remarks, x.by, x.slip].concat(xRow('scrap', x.id))));
};

/* ---------------- Parties ---------------- */
VIEWS.parties = page => {
  const form = row => formModal({
    form: 'party', recId: row && row.PartyID, title: row ? 'Edit Party' : 'Add Party', values: row, editing: !!row, draftKey: 'party',
    fields: [
      { name: 'PartyType', label: 'Party Type', type: 'select', options: cfgVals('PartyType'), required: true }, { name: 'Name', label: 'Name', required: true },
      { name: 'ContactPerson', label: 'Contact Person' }, { name: 'Phone', label: 'Phone', max: 20 },
      { name: 'Trade', label: 'Trade', type: 'select', options: cfgVals('Trade'), showIf: v => v.PartyType !== 'Supplier' }, { name: 'GSTIN', label: 'GSTIN', max: 20 },
      { name: 'Address', label: 'Address', type: 'textarea' },
      { name: 'PaymentTermsDays', label: 'Payment Terms (days)', type: 'number' }, { name: 'OpeningBalance', label: 'Opening Payable Balance', type: 'number' }
    ],
    onSubmit: async v => { await api('saveMaster', { entity: 'party', record: Object.assign({ PartyID: row ? row.PartyID : '' }, v) }); toast('Saved'); await refreshBoot(); lv.reload(); }
  });
  const ledger = async row => {
    const m = modal('Ledger — ' + row.Name, skeleton(4), '<button class="btn btn-ghost" type="button" data-x="csv">Export CSV</button>', 'wide');
    try {
      const r = await api('partyLedger', { id: row.PartyID });
r.rows = r.rows.filter(x => !x.note); 
      const cols = [{ k: 'date', label: 'Date', fmt: fmtDate }, { k: 'ref', label: 'Ref' }, { k: 'particulars', label: 'Particulars', wrap: true }, { k: 'credit', label: 'Bill', num: true, html: v => v ? money(v) : '' }, { k: 'debit', label: 'Paid', num: true, html: (v, x) => v ? money(v) : (x.note ? '<small class="muted">' + money(x.note) + ' adj.</small>' : '') }, { k: 'balance', label: 'Balance', num: true, html: v => money(v) }];
      $('.modal-body', m.el).innerHTML = `<div class="kpis"><div class="kpi"><div class="k-label">Opening</div><div class="k-value">${money(r.opening)}</div></div><div class="kpi"><div class="k-label">Outstanding</div><div class="k-value">${money(r.outstanding)}</div></div><div class="kpi"><div class="k-label">Advance Balance</div><div class="k-value">${money(r.advanceBal)}</div></div><div class="kpi"><div class="k-label">Net Payable</div><div class="k-value">${money(r.net)}</div></div></div>` +
        (r.rows.length ? tableHtml(cols, r.rows) : '<p class="muted">No transactions yet.</p>');
      $('[data-x=csv]', m.el).onclick = () => exportCSV('ledger_' + row.Name.replace(/\W+/g, '_'), ['Date', 'Ref', 'Particulars', 'Bill', 'Paid', 'Balance'], r.rows.map(x => [x.date, x.ref, x.particulars, x.credit, x.debit, x.balance]));
    } catch (e) { $('.modal-body', m.el).innerHTML = `<p class="err">${esc(e.message)}</p>`; }
  };
  const lv = listView(page, {
    entity: 'parties', canExport: can('parties', 'export'), addLabel: 'Add Party', onAdd: can('parties', 'create') ? () => form(null) : null,
    filters: [{ k: 'PartyType', label: 'Type', options: cfgVals('PartyType') }],
    cols: [{ k: 'Name', label: 'Name' }, { k: 'PartyType', label: 'Type' }, { k: 'Phone', label: 'Phone' },
      { k: 'MoneyGiven', label: 'Money given', num: true, html: v => money(v) }, { k: 'BillsTotal', label: 'Bills received', num: true, html: v => money(v) },
      { k: 'Outstanding', label: 'To pay', num: true, html: v => (Number(v) > 0 ? `<b class="txt-bad">${money(v)}</b>` : '—') }, { k: 'AdvanceBalance', label: 'Advance left', num: true, html: v => (Number(v) > 0 ? `<b>${money(v)}</b>` : '—') }].concat(xCols('party', 'PartyID')),
    actions: r => [].concat(S.me.hideAmounts ? [] : [{ label: 'Ledger', fn: ledger }], !S.me.hideAmounts && r.PartyType === 'Supplier' && (S.me.isSystem || can('wallet', 'approve')) ? [{ label: 'Rates', fn: ratesForm }] : [], can('parties', 'edit') ? [{ label: 'Edit', fn: form }] : [],
      can('parties', 'delete') ? [{ label: 'Delete', danger: true, fn: x => removeRow('deleteMaster', { entity: 'party', id: x.PartyID }, 'Delete party "' + x.Name + '"?', async () => { await refreshBoot(); lv.reload(); }) }] : [])
  });
};

/* ---------------- Payments ---------------- */
async function paymentForm(preset, done) {
  let pay;
  try { pay = (await api('payables')).rows; } catch (e) { return toast(e.message, false); }
  const exp = id => pay.find(p => p.id === id);
  const accounts = cfgVals('Account');
  formModal({
    form: 'payment', title: 'New Payment Entry', values: Object.assign({ PaymentDate: today(), Type: 'Advance', Amount: preset && preset.RefID && exp(preset.RefID) ? exp(preset.RefID).balance : '' }, preset || {}), draftKey: preset ? null : 'payment',
    fields: [
      { name: 'Type', label: 'Entry Type', type: 'select', options: [{ v: 'Advance', l: 'Payment to party (settles bills by itself)' }, { v: 'Payment', l: 'Payment against one expense' }, { v: 'Receipt', l: 'Receipt (funds received)' }, { v: 'Transfer', l: 'Transfer between accounts' }], required: true },
      { name: 'PaymentDate', label: 'Date', type: 'date', required: true, maxToday: true },
      { name: 'RefID', label: 'Expense to Pay', type: 'select', wide: true, required: true, showIf: v => v.Type === 'Payment', options: pay.map(p => ({ v: p.id, l: p.id + ' · ' + (p.party || 'No party') + ' · Balance ' + money(p.balance) })) },
      { name: 'info', type: 'info', showIf: v => v.Type === 'Payment' && !!exp(v.RefID), compute: v => { const e = exp(v.RefID); return e ? e.description + ' — Balance payable ' + money(e.balance) + (e.advanceBal > 0 ? ' · Advance available ' + money(e.advanceBal) : '') : ''; } },
      { name: 'PartyID', label: 'Party', type: 'select', required: true, showIf: v => v.Type === 'Advance', party: 'Contractor' },
      { name: 'Party', label: 'Received From', required: true, showIf: v => v.Type === 'Receipt' },
      { name: 'Amount', label: 'Amount', type: 'number', required: true, positive: true },
      { name: 'Mode', label: 'Payment Mode', type: 'select', required: true, showIf: v => v.Type !== 'Transfer', dependsOn: 'Type', optionsFn: v => cfgVals('PaymentMode').concat(v.Type === 'Payment' ? [S.adjMode] : []) },
      { name: 'Account', label: 'Account', type: 'select', required: true, options: accounts, showIf: v => v.Mode !== S.adjMode || v.Type !== 'Payment' },
      { name: 'ToAccount', label: 'To Account', type: 'select', required: true, options: accounts, showIf: v => v.Type === 'Transfer' },
      { name: 'ReferenceNo', label: 'Reference / UTR / Cheque No.', max: 80 }, { name: 'Remarks', label: 'Remarks', type: 'textarea' }
    ],
    onChange: (v, set, changed) => { if (changed === 'RefID' && exp(v.RefID)) set('Amount', exp(v.RefID).balance); },
    validate: v => {
      if (v.PaymentDate > today()) return 'Date cannot be in the future';
      const e = exp(v.RefID);
      if (v.Type === 'Payment' && e && v.Amount > e.balance + 0.005) return 'Amount is more than the balance payable (' + money(e.balance) + ')';
      if (v.Type === 'Payment' && e && v.Mode === S.adjMode && v.Amount > e.advanceBal + 0.005) return 'Advance available with this party is only ' + money(e.advanceBal);
      if (v.Type === 'Transfer' && v.Account === v.ToAccount) return 'From and To accounts must be different';
      return null;
    },
    onSubmit: async (v, btn, rk) => { const res = await api('savePayment', { record: v, requestKey: rk }); toast(savedMsg('Payment saved', res)); done(); }
  });
}
VIEWS.payments = page => {
  const lv = listView(page, {
    entity: 'payments', dates: true, canExport: can('payments', 'export'), addLabel: 'New Entry', onAdd: can('payments', 'create') ? () => paymentForm(null, () => lv.reload()) : null,
    filters: [{ k: 'Type', label: 'Type', options: S.paymentTypes }, { k: 'Account', label: 'Account', options: cfgVals('Account') }],
    cols: [{ k: 'PaymentID', label: 'ID' }, { k: 'PaymentDate', label: 'Date', fmt: fmtDate }, { k: 'Type', label: 'Type', fmt: (v, r) => (r.Mode === S.adjMode ? 'Bill settled from advance' : (v === 'Advance' ? 'Payment to party' : (v === 'Payment' ? 'Payment against bill' : v))) }, { k: 'PartyName', label: 'Party' }, { k: 'RefID', label: 'Against' },
      { k: 'Mode', label: 'Mode' }, { k: 'Account', label: 'Account', fmt: (v, r) => r.Type === 'Transfer' ? v + ' → ' + r.ToAccount : v }, { k: 'ReferenceNo', label: 'Reference' },
      { k: 'Amount', label: 'Amount', num: true, html: v => money(v) }, { k: 'EnteredBy', label: 'Entered By', fmt: userName }].concat(xCols('payment', 'PaymentID')),
    actions: r => can('payments', 'delete') && r.Mode !== S.adjMode ? [{ label: 'Delete', danger: true, fn: x => removeRow('deletePayment', { id: x.PaymentID }, 'Delete payment ' + x.PaymentID + ' of ' + money(x.Amount) + '? Bills paid with it become unpaid again.', lv.reload) }] : []
  });
};

/* ---------------- Reports ---------------- */
VIEWS.reports = page => {
  const types = [{ v: 'materials', l: 'Material Received (Qty & Rate)' }, { v: 'items', l: 'Item-wise Expense' }, { v: 'locations', l: 'Location-wise' }, { v: 'locationItems', l: 'Location × Material' }, { v: 'budget', l: 'Budget vs Actual' }, { v: 'packages', l: 'Work Package Cost' }, { v: 'outstanding', l: 'Party Outstanding & Ageing' }, { v: 'cashbook', l: 'Cash / Bank Book' }, { v: 'missingBills', l: 'Expenses Without Bill' }];
  page.innerHTML = `<div class="toolbar">
      <select class="input sm" id="rType">${types.map(t => `<option value="${t.v}">${esc(t.l)}</option>`).join('')}</select>
      <select class="input sm hidden" id="rAcc">${cfgVals('Account').map(a => `<option>${esc(a)}</option>`).join('')}</select>
      <select class="input sm hidden" id="rLoc"><option value="">Location: All</option>${S.locations.map(l => `<option value="${esc(l.LocationID)}">${esc(l.DisplayName)}</option>`).join('')}</select>
      <select class="input sm hidden" id="rCat"><option value="">Category: All</option>${cfgVals('BudgetCategory').map(c => `<option>${esc(c)}</option>`).join('')}</select>
      <input class="input sm hidden" type="date" id="rFrom" title="From date"><input class="input sm hidden" type="date" id="rTo" title="To date">
      <span class="spacer"></span>
      ${can('reports', 'export') ? `<button class="btn btn-ghost" type="button" id="rCsv">${ic('download')}Export CSV</button><button class="btn btn-ghost" type="button" id="rPrint">${ic('printer')}Print</button>` : ''}
    </div><div id="rBody"></div>`;
  const body = $('#rBody', page);
  let last = { rows: [], keys: [] };
  const label = k => k.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, '–').replace(' Pct', ' %');
  const run = async () => {
    const type = $('#rType', page).value, cash = type === 'cashbook', det = ['items', 'locations', 'locationItems', 'materials'].indexOf(type) > -1;
    $('#rAcc', page).classList.toggle('hidden', !cash);
    ['rFrom', 'rTo'].forEach(id => $('#' + id, page).classList.toggle('hidden', !(cash || det)));
    ['rLoc', 'rCat'].forEach(id => $('#' + id, page).classList.toggle('hidden', !det || (id === 'rCat' && type === 'materials')));
    body.innerHTML = skeleton(5);
    try {
      const r = await api('report', { type: type, account: $('#rAcc', page).value, from: $('#rFrom', page).value, to: $('#rTo', page).value, location: $('#rLoc', page).value, category: $('#rCat', page).value });
      if (!S.approval && r.rows.length && 'NotApproved' in r.rows[0] && !r.rows.some(x => x.Pending || x.NotApproved)) r.rows = r.rows.map(x => {
        const o = {}; Object.keys(x).forEach(k => { if (['Approved', 'Pending', 'NotApproved'].indexOf(k) === -1) o[k === 'Claim' ? 'Amount' : k] = x[k]; }); return o;      // one amount is enough without approvals
      });
      const keys = r.rows.length ? Object.keys(r.rows[0]) : [];
      last = { rows: r.rows, keys: keys, type: type };
      const isNum = k => typeof r.rows[0][k] === 'number';
      const cols = keys.map(k => isNum(k) ? { k: k, label: label(k), num: true, html: v => k === 'UsedPct' ? esc(v) + '%' : (k === 'Entries' || k === 'Qty' ? esc(v) : money(v)) } : { k: k, label: label(k), wrap: /^(Description|Particulars)$/.test(k), fmt: /date/i.test(k) ? fmtDate : null });
      const foot = keys.length && !cash ? `<tfoot><tr>${keys.map((k, i) => i === 0 ? '<td>Total</td>' : (isNum(k) && ['UsedPct', 'Qty', 'AvgRate', 'LastRate'].indexOf(k) === -1 ? `<td class="num">${k === 'Entries' ? r.rows.reduce((a, x) => a + x[k], 0) : money(r.rows.reduce((a, x) => a + x[k], 0))}</td>` : '<td></td>')).join('')}</tr></tfoot>` : '';
      body.innerHTML = (cash ? `<div class="kpis"><div class="kpi"><div class="k-label">Opening Balance</div><div class="k-value">${money(r.opening)}</div></div><div class="kpi"><div class="k-label">Closing Balance</div><div class="k-value">${money(r.closing)}</div></div></div>` : '') +
        (r.rows.length ? tableHtml(cols, r.rows, null, foot) : emptyBox('No data for this report', '', 'chart-column'));
    } catch (e) { body.innerHTML = errorBox(e.message); }
  };
  body.addEventListener('click', e => { if (e.target.closest('[data-retry]')) run(); });
  ['rType', 'rAcc', 'rFrom', 'rTo', 'rLoc', 'rCat'].forEach(id => { $('#' + id, page).onchange = run; });
  if (can('reports', 'export')) {
    $('#rCsv', page).onclick = () => last.rows.length ? exportCSV('report_' + last.type, last.keys.map(label), last.rows.map(r => last.keys.map(k => r[k]))) : toast('Nothing to export', false);
    $('#rPrint', page).onclick = () => window.print();
  }
  run();
};

/* ---------------- Admin: users, roles, settings, audit ---------------- */
/* ---- App setup without code: forms, rules, menu, branding ---- */
async function saveApp(key, value, msg) { await api('saveApp', { key: key, value: value }); await refreshBoot(); toast(msg || 'Saved'); }
async function saveBtn(btn, fn) { busy(btn, true); try { await fn(); } catch (e) { toast(e.message, false); } finally { if (btn.isConnected) busy(btn, false); } }
let setupForm = 'bill';
function setupForms(host, edit) {
  const defs = formDef(setupForm), c = formCfg(setupForm), dis = edit ? '' : 'disabled', typeName = t => (FIELD_TYPES.find(x => x.v === t) || {}).l;
  const row = d => {
    const m = c.f[d.n] || {}, lock = d.k === 'L', req = m.r === undefined ? d.k === 'P' : !!m.r;
    return `<tr data-n="${d.n}"><td data-label="Field name"><input class="input" maxlength="60" aria-label="Field name" value="${esc(m.l || d.l)}" data-was="${esc(d.l)}" ${dis}></td>
      <td data-label="Show">${lock || d.k === 'R' ? '<span class="badge">Always</span>' : `<input type="checkbox" data-c="show" aria-label="Show" ${m.h ? '' : 'checked'} ${dis}>`}</td>
      <td data-label="Required">${lock ? '<span class="badge">Always</span>' : `<input type="checkbox" data-c="req" data-was="${d.k === 'P' ? 1 : 0}" aria-label="Required" ${req ? 'checked' : ''} ${dis}>`}</td><td></td></tr>`;
  };
  host.innerHTML = `<div class="toolbar"><select class="input sm" id="sfPick" style="max-width:280px">${Object.keys(FORM_DEFS).map(k => `<option value="${k}" ${k === setupForm ? 'selected' : ''}>${esc(FORM_DEFS[k][0])}</option>`).join('')}</select><span class="spacer"></span>
      ${edit ? `<button class="btn btn-ghost" type="button" id="sfAdd">${ic('plus')}Add field</button><button class="btn btn-primary" type="button" id="sfSave">Save</button>` : ''}</div>
    <p class="muted">"Always" means the calculation needs this field. You can change only its name.</p>
    <div class="tbl-wrap"><table class="tbl setup"><thead><tr><th>Field name</th><th>Show</th><th>Required</th><th></th></tr></thead><tbody id="sfStd">${defs.map(row).join('')}</tbody>
      <tbody>${c.x.map((x, i) => `<tr><td data-label="Field name"><b>${esc(x.l)}</b><small class="sub">Added field · ${esc(typeName(x.t))}${x.o ? ': ' + esc(x.o.join(', ')) : ''}</small></td><td data-label="Show"><span class="badge ok">Yes</span></td><td data-label="Required">${x.r ? 'Yes' : 'No'}</td>
        <td class="acts">${edit ? `<button class="btn-link" type="button" data-xe="${i}">Edit</button><button class="btn-link danger" type="button" data-xd="${i}">Remove</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
  $('#sfPick', host).onchange = e => { setupForm = e.target.value; setupForms(host, edit); };
  if (!edit) return;
  const gather = () => {                       // only what differs from the original is stored
    const f = {};
    $$('#sfStd tr', host).forEach(tr => {
      const t = $('.input', tr), sh = $('[data-c=show]', tr), rq = $('[data-c=req]', tr), m = {}, v = t.value.trim();
      if (v && v !== t.dataset.was) m.l = v;
      if (sh && !sh.checked) m.h = 1;
      if (rq && !m.h && rq.checked !== (rq.dataset.was === '1')) m.r = rq.checked ? 1 : 0;
      if (Object.keys(m).length) f[tr.dataset.n] = m;
    });
    return f;
  };
  const save = async (x, msg) => { await saveApp('form:' + setupForm, { f: gather(), x: x }, msg); if (host.isConnected) setupForms(host, edit); };
  $('#sfSave', host).onclick = e => saveBtn(e.currentTarget, () => save(c.x, 'Form saved'));
  $('#sfStd', host).onchange = e => {            // a hidden field cannot be required
    const tr = e.target.closest('tr'), sh = $('[data-c=show]', tr), rq = $('[data-c=req]', tr);
    if (!sh || !rq) return;
    if (e.target === sh && !sh.checked) rq.checked = false;
    if (e.target === rq && rq.checked) sh.checked = true;
  };
  const field = i => {
    const x = i < 0 ? null : c.x[i];
    formModal({
      title: x ? 'Edit field' : 'Add field — ' + FORM_DEFS[setupForm][0], cls: 'narrow', editing: !!x, values: x ? { l: x.l, t: x.t, o: (x.o || []).join('\n'), r: !!x.r } : { t: 'text' },
      fields: [{ name: 'l', label: 'Field name', required: true, wide: true, max: 60, hint: 'e.g. Vehicle no., Driver name' },
        x ? { name: 'ti', type: 'info', compute: () => 'Type: ' + typeName(x.t) } : { name: 't', label: 'Type', type: 'select', required: true, wide: true, options: FIELD_TYPES },
        { name: 'o', label: 'Choices (one per line)', type: 'textarea', required: true, showIf: v => (x ? x.t : v.t) === 'select' },
        { name: 'r', label: 'Required', type: 'checkbox' }],
      onSubmit: async v => {
        const n = { id: x ? x.id : 'f' + uid(), l: v.l, t: x ? x.t : v.t, r: v.r ? 1 : 0 };
        if (n.t === 'select') n.o = v.o.split(/\n/).map(s => s.trim()).filter(Boolean);
        const all = c.x.slice(); if (x) all[i] = n; else all.push(n);
        await save(all, x ? 'Field saved' : 'Field added to the form');
      }
    });
  };
  $('#sfAdd', host).onclick = () => field(-1);
  $$('[data-xe]', host).forEach(b => { b.onclick = () => field(+b.dataset.xe); });
  $$('[data-xd]', host).forEach(b => { b.onclick = async () => {
    const x = c.x[+b.dataset.xd];
    if (!(await confirmBox('Remove field', 'Remove "' + x.l + '" from the form? Values saved so far stay in the ExtraData sheet.', { yes: 'Remove', danger: true }))) return;
    try { await save(c.x.filter(y => y !== x), 'Field removed'); } catch (e) { toast(e.message, false); }
  }; });
}
function setupRules(host, edit) {
  const r = S.app.rules || {}, val = (k, d) => (r[k] === undefined ? d : r[k]), dis = edit ? '' : 'disabled';
  const num = (id, label, v, hint) => `<label class="field"><span class="lbl">${label}</span><input class="input" type="number" min="0" step="any" inputmode="decimal" id="${id}" value="${esc(v)}" ${dis}><small class="muted">${hint}</small></label>`;
  host.innerHTML = `<div class="card"><div class="form-grid">
      <label class="field"><span class="lbl">Expense approval</span><select class="input" id="ruA" ${dis}><option value="0">Off: entry counts at once</option><option value="1" ${S.approval ? 'selected' : ''}>On: owner approves first</option></select><small class="muted">Applies to new entries. Old entries stay as they are.</small></label>
      ${num('ruD', 'PM can edit own entry for (days)', val('pmEditDays', 0), '0 = same day only. 2 = up to 2 days later.')}
      ${num('ruF', 'Machine mismatch alert (hours)', val('flagHours', 1), 'Flag when PM hours and meter differ by more than this')}
      ${num('ruM', 'Machine running too long (hours)', val('maxRunHours', 14), 'Flag when it was probably not stopped on time')}
    </div>${edit ? '<div class="setup-foot"><button class="btn btn-primary" type="button" id="ruSave">Save</button></div>' : ''}</div>
    <p class="muted">Photo required or not is set in Forms, for each form.</p>`;
  if (edit) $('#ruSave', host).onclick = e => saveBtn(e.currentTarget, async () => {
    await saveApp('rules', { approval: +$('#ruA', host).value, pmEditDays: $('#ruD', host).value, flagHours: $('#ruF', host).value, maxRunHours: $('#ruM', host).value }, 'Rules saved');
  });
}
function setupMenu(host, edit) {
  let list = navAll().map(n => ({ id: n.id, was: n.label, l: navLabel(n), h: !!menuCfg(n.id).h }));
  const dis = edit ? '' : 'disabled';
  const draw = () => {
    host.innerHTML = `<div class="toolbar"><span class="muted">Hidden pages disappear for everyone. Their data stays.</span><span class="spacer"></span>${edit ? '<button class="btn btn-primary" type="button" id="mnSave">Save</button>' : ''}</div>
      <div class="tbl-wrap"><table class="tbl setup"><thead><tr><th>Page name</th><th>Show</th><th>Order</th></tr></thead><tbody>${list.map((m, i) => `<tr data-i="${i}"><td data-label="Page name"><input class="input" maxlength="30" aria-label="Page name" value="${esc(m.l)}" ${dis}></td>
        <td data-label="Show">${m.id === 'admin' ? '<span class="badge">Always</span>' : `<input type="checkbox" aria-label="Show" ${m.h ? '' : 'checked'} ${dis}>`}</td>
        <td data-label="Order">${edit ? `<button class="btn btn-ghost sm" type="button" data-mv="-1" aria-label="Move up" ${i ? '' : 'disabled'}>↑</button> <button class="btn btn-ghost sm" type="button" data-mv="1" aria-label="Move down" ${i < list.length - 1 ? '' : 'disabled'}>↓</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
    if (!edit) return;
    const read = () => $$('tbody tr', host).forEach((tr, i) => { const cb = $('[type=checkbox]', tr); list[i].l = $('.input', tr).value.trim() || list[i].was; list[i].h = !!cb && !cb.checked; });
    $$('[data-mv]', host).forEach(b => { b.onclick = () => { read(); const i = +b.closest('tr').dataset.i, j = i + Number(b.dataset.mv), t = list[i]; list[i] = list[j]; list[j] = t; draw(); }; });
    $('#mnSave', host).onclick = e => saveBtn(e.currentTarget, async () => {
      read(); const v = {};
      list.forEach((m, i) => { v[m.id] = Object.assign({ s: i }, m.l !== m.was ? { l: m.l } : {}, m.h ? { h: 1 } : {}); });
      await saveApp('menu', v, 'Menu saved');
    });
  };
  draw();
}
async function smallLogo(file) {                  // shrunk until it fits in one cell of the settings sheet
  const url = URL.createObjectURL(file), img = new Image();
  try { await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('This image could not be read. Use a PNG or JPG file.')); img.src = url; }); }
  finally { URL.revokeObjectURL(url); }
  for (const px of [112, 88, 72, 56, 44, 32]) for (const type of ['image/webp', 'image/png', 'image/jpeg']) {
    const k = px / Math.max(img.width, img.height), cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(img.width * k)); cv.height = Math.max(1, Math.round(img.height * k));
    const c = cv.getContext('2d'); if (type === 'image/jpeg') { c.fillStyle = '#ffffff'; c.fillRect(0, 0, cv.width, cv.height); }
    c.drawImage(img, 0, 0, cv.width, cv.height);
    const d = cv.toDataURL(type, 0.85);
    if (encodeURIComponent(d).length < 5200) return d;
  }
  throw new Error('This logo has too much detail. Try a simpler image.');
}
function setupBrand(host, edit) {
  const b = S.app.brand || {}, dis = edit ? '' : 'disabled'; let logo = b.logo || '';
  host.innerHTML = `<div class="card"><div class="form-grid">
      <label class="field"><span class="lbl">App name</span><input class="input" id="brN" maxlength="40" value="${esc(appName())}" ${dis}></label>
      <label class="field"><span class="lbl">Colour</span><input class="input" type="color" id="brC" value="${esc(b.color || '#5b4cf0')}" ${dis}></label>
      <div class="field wide"><span class="lbl">Logo</span><div class="brand-logo"><span id="brP"></span>${edit ? '<input class="input" type="file" id="brL" aria-label="Logo" accept="image/png,image/jpeg,image/webp"><button class="btn btn-ghost sm" type="button" id="brX">Remove logo</button>' : ''}</div><small class="muted">A square PNG looks best.</small></div>
    </div>${edit ? '<div class="setup-foot"><button class="btn btn-ghost" type="button" id="brR">Back to original</button><button class="btn btn-primary" type="button" id="brS">Save</button></div>' : ''}</div>`;
  const pv = () => { $('#brP', host).innerHTML = logo ? `<img src="${esc(logo)}" alt="Logo">` : '<span class="muted">No logo</span>'; };
  pv(); if (!edit) return;
  $('#brL', host).onchange = async e => { const f = e.target.files[0]; if (!f) return; try { logo = await smallLogo(f); pv(); } catch (x) { toast(x.message, false); } e.target.value = ''; };
  $('#brX', host).onclick = () => { logo = ''; pv(); };
  const put = v => saveApp('brand', v, 'Branding saved');
  $('#brS', host).onclick = e => saveBtn(e.currentTarget, () => { const n = $('#brN', host).value.trim(), c = $('#brC', host).value; return put({ name: n === CONFIG.APP_NAME ? '' : n, color: c === '#5b4cf0' ? '' : c, logo: logo }); });
  $('#brR', host).onclick = e => saveBtn(e.currentTarget, async () => { await put({}); if (host.isConnected) setupBrand(host, edit); });
}
const CFG_TYPES = {
  BudgetCategory: { label: 'Budget / Expense Categories' },
  SubCategory: { label: 'Expense Sub-categories', parent: 'BudgetCategory' },
  Unit: { label: 'Units' }, PaymentMode: { label: 'Payment Modes' },
  Account: { label: 'Cash & Bank Accounts', extra: 'Opening Balance', extraType: 'number' },
  PartyType: { label: 'Party Types' }, Trade: { label: 'Trades' },
  ProjectType: { label: 'Project Types' }, ProjectStatus: { label: 'Project Statuses' }, PackageStatus: { label: 'Work Package Statuses' },
  BudgetAlert: { label: 'Budget Alert Levels (%)' },
  Module: { label: 'Modules (Stage 2 and 3)', extra: 'Status', extraOptions: ['ON', 'OFF'], fixed: true }
};
function roleEditor(row, allRoles, done) {
  const sysRole = row && (row.IsSystem === true || row.IsSystem === 'TRUE');
  let perms = {};
  if (row) { try { perms = JSON.parse(row.Permissions || '{}'); } catch (e) {} }
  const actions = ['view', 'create', 'edit', 'delete', 'approve', 'export'];
  const matrix = p => `<div class="tbl-wrap"><table class="tbl matrix"><thead><tr><th>Module</th>${actions.map(a => `<th>${a[0].toUpperCase() + a.slice(1)}</th>`).join('')}</tr></thead><tbody>${S.modules.map(m => `<tr><td>${esc(m.label)}</td>${actions.map(a => `<td>${m.actions.indexOf(a) > -1 ? `<input type="checkbox" data-m="${m.id}" data-a="${a}" ${sysRole || (p[m.id] || []).indexOf(a) > -1 ? 'checked' : ''} ${sysRole ? 'disabled' : ''}>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const m = modal(row ? 'Edit Role' : 'New Role', `
    ${sysRole ? '<div class="note">This is the system administrator role. It always has full access, so permissions cannot be changed.</div>' : ''}
    <div class="form-grid">
      <label class="field"><span class="lbl">Role Name <span class="req">*</span></span><input class="input" id="rName" maxlength="60" value="${esc(row ? row.RoleName : '')}" ${sysRole ? 'disabled' : ''}></label>
      <label class="field"><span class="lbl">Approval Limit (₹)</span><input class="input" id="rLimit" type="number" min="0" step="any" value="${esc(row ? row.ApprovalLimit : '')}" ${sysRole ? 'disabled' : ''}><small class="muted">Blank = cannot approve. Needs the Approve permission too.</small></label>
      <label class="field wide"><span class="lbl">Description</span><input class="input" id="rDesc" maxlength="200" value="${esc(row ? row.Description : '')}"></label>
      <label class="field check"><input type="checkbox" id="rOwn" ${row && (row.OwnOnly === true || row.OwnOnly === 'TRUE') ? 'checked' : ''} ${sysRole ? 'disabled' : ''}><span class="lbl">Own entries only (expenses and payments)</span></label>
      <label class="field check"><input type="checkbox" id="rHide" ${row && (row.HideAmounts === true || row.HideAmounts === 'TRUE') ? 'checked' : ''} ${sysRole ? 'disabled' : ''}><span class="lbl">Hide amounts, ledgers and reports</span></label>
      ${!row ? `<label class="field wide"><span class="lbl">Copy permissions from</span><select class="input" id="rCopy">${optHtml(allRoles.map(r => ({ v: r.RoleID, l: r.RoleName })), '', 'Start blank')}</select></label>` : ''}
    </div><h3 style="margin-top:16px">Permissions</h3><div id="rMatrix">${matrix(perms)}</div>`,
    '<button class="btn btn-ghost" type="button" data-x="cancel">Cancel</button><button class="btn btn-primary" type="button" data-x="save">Save Role</button>', 'wide');
  $('[data-x=cancel]', m.el).onclick = m.close;
  const copy = $('#rCopy', m.el);
  if (copy) copy.onchange = () => { const src = allRoles.find(r => r.RoleID === copy.value); let p = {}; if (src) { try { p = JSON.parse(src.Permissions || '{}'); } catch (e) {} } $('#rMatrix', m.el).innerHTML = matrix(p); };
  // ticking any action also ticks View; unticking View clears the row
  $('#rMatrix', m.el).addEventListener('change', e => {
    const t = e.target; if (!t.dataset.m) return;
    const rowBoxes = $$(`[data-m="${t.dataset.m}"]`, m.el), view = rowBoxes.find(b => b.dataset.a === 'view');
    if (t.dataset.a !== 'view' && t.checked) view.checked = true;
    if (t.dataset.a === 'view' && !t.checked) rowBoxes.forEach(b => { b.checked = false; });
  });
  const save = $('[data-x=save]', m.el);
  save.onclick = async () => {
    const name = $('#rName', m.el).value.trim();
    if (!name) return toast('Role name is required', false);
    const p = {};
    $$('[data-m]', m.el).forEach(b => { if (b.checked) (p[b.dataset.m] = p[b.dataset.m] || []).push(b.dataset.a); });
    busy(save, true);
    try {
      await api('saveRole', { record: { RoleID: row ? row.RoleID : '', RoleName: name, Description: $('#rDesc', m.el).value.trim(), ApprovalLimit: $('#rLimit', m.el).value, OwnOnly: $('#rOwn', m.el).checked, HideAmounts: $('#rHide', m.el).checked, Permissions: p } });
      toast('Role saved'); m.close(); await refreshBoot(); done();
    } catch (e) { toast(e.message, false); busy(save, false); }
  };
}
VIEWS.admin = page => {
  const edit = can('admin', 'edit'), items = [];
  let roleCache = [];
  const loadRoles = async () => { roleCache = (await api('list', { entity: 'roles', all: 0, page: 1 })).rows; return roleCache; };
  if (can('admin', 'view')) {
    items.push({ label: 'Users', render: async host => {
      host.innerHTML = skeleton(3);
      const mine = host.dataset.open;
      try { await loadRoles(); } catch (e) { if (host.dataset.open === mine) host.innerHTML = errorBox(e.message); return; }
      if (host.dataset.open !== mine) return;                 // user switched to another tab while loading
      const roleName = id => { const r = roleCache.find(x => x.RoleID === id); return r ? r.RoleName : id; };
      const form = row => formModal({
        title: row ? 'Edit User' : 'Add User', values: row ? Object.assign({}, row, { Active: isOn(row.Active) }) : { Active: true }, editing: !!row,
        fields: [
          { name: 'Name', label: 'Full Name', required: true }, { name: 'Phone', label: 'Login ID (mobile number)', required: true, max: 30 },
          { name: 'RoleID', label: 'Role', type: 'select', required: true, options: roleCache.map(r => ({ v: r.RoleID, l: r.RoleName })) },
          { name: 'ApprovalLimitOverride', label: 'Approval Limit Override (₹)', type: 'number', hint: 'Blank = use the limit of the role' },
          { name: 'Pin', label: row ? 'Reset PIN' : 'PIN', type: 'password', required: !row, max: 8, hint: row ? 'Leave blank to keep the current PIN' : '4 to 8 digits' },
          { name: 'Active', label: 'Active (can sign in)', type: 'checkbox' }
        ],
        validate: v => (v.Pin && !/^\d{4,8}$/.test(v.Pin)) ? 'PIN must be 4 to 8 digits' : null,
        onSubmit: async v => { await api('saveUser', { record: Object.assign({ UserID: row ? row.UserID : '' }, v) }); toast('User saved'); await refreshBoot(); lv.reload(); }
      });
      const lv = listView(host, {
        entity: 'users', addLabel: 'Add User', onAdd: edit ? () => form(null) : null,
        cols: [{ k: 'Name', label: 'Name' }, { k: 'Phone', label: 'Login ID' }, { k: 'RoleID', label: 'Role', fmt: roleName }, { k: 'ApprovalLimitOverride', label: 'Limit Override', num: true, html: v => v === '' ? '' : money(v) },
          { k: 'Active', label: 'Status', html: v => isOn(v) ? '<span class="badge ok">Active</span>' : '<span class="badge bad">Inactive</span>' }, { k: 'LastLogin', label: 'Last Login', fmt: fmtDate }],
        actions: r => edit ? [{ label: 'Edit', fn: form }] : []
      });
    } });
    items.push({ label: 'Roles & Permissions', render: host => {
      const open = async row => { try { await loadRoles(); } catch (e) { return toast(e.message, false); } roleEditor(row, roleCache, () => lv.reload()); };
      const lv = listView(host, {
        entity: 'roles', addLabel: 'New Role', onAdd: edit ? () => open(null) : null,
        cols: [{ k: 'RoleName', label: 'Role', html: (v, r) => esc(v) + (r.IsSystem === true || r.IsSystem === 'TRUE' ? ' <span class="badge info">System</span>' : '') }, { k: 'Description', label: 'Description', wrap: true },
          { k: 'ApprovalLimit', label: 'Approval Limit', num: true, html: (v, r) => (r.IsSystem === true || r.IsSystem === 'TRUE') ? 'Unlimited' : (v === '' ? '—' : money(v)) },
          { k: 'OwnOnly', label: 'Own Entries Only', fmt: v => (v === true || v === 'TRUE') ? 'Yes' : 'No' }, { k: 'HideAmounts', label: 'Amounts Hidden', fmt: v => (v === true || v === 'TRUE') ? 'Yes' : 'No' }],
        actions: r => edit ? [{ label: 'Edit', fn: open }].concat((r.IsSystem === true || r.IsSystem === 'TRUE') ? [] : [{ label: 'Delete', danger: true, fn: x => removeRow('deleteRole', { id: x.RoleID }, 'Delete role "' + x.RoleName + '"?', lv.reload) }]) : []
      });
    } });
    items.push({ label: 'Settings', render: host => {
      let type = 'BudgetCategory';
      const draw = () => {
        const meta = CFG_TYPES[type], list = S.cfg[type] || [];
        const cols = [{ k: 'value', label: 'Value' }].concat(meta.parent ? [{ k: 'parent', label: 'Category' }] : [], meta.extra ? [{ k: 'extra', label: meta.extra, num: meta.extraType === 'number', html: v => meta.extraType === 'number' ? money(v || 0) : badge(v === 'ON' ? 'Active' : v) }] : [], [{ k: 'sort', label: 'Order', num: true }]);
        const form = row => formModal({
          title: (row ? 'Edit' : 'Add') + ' — ' + meta.label, values: row ? { Value: row.value, Parent: row.parent, Extra: row.extra, SortOrder: row.sort } : { SortOrder: list.length + 1, Extra: meta.extraOptions ? meta.extraOptions[0] : '' }, editing: !!row,
          fields: [].concat(
            row ? [{ name: 'vinfo', type: 'info', compute: () => row.value }] : [{ name: 'Value', label: 'Value', required: true, wide: true, type: type === 'BudgetAlert' ? 'number' : 'text' }],
            meta.parent ? [{ name: 'Parent', label: 'Category', type: 'select', options: cfgVals(meta.parent), placeholder: 'All categories' }] : [],
            meta.extra ? [meta.extraOptions ? { name: 'Extra', label: meta.extra, type: 'select', options: meta.extraOptions, required: true } : { name: 'Extra', label: meta.extra, type: meta.extraType || 'text' }] : [],
            [{ name: 'SortOrder', label: 'Display Order', type: 'number' }]),
          onSubmit: async v => {
            await api('saveMaster', { entity: 'config', record: { ConfigID: row ? row.id : '', Type: type, Value: row ? row.value : String(v.Value), Parent: v.Parent || '', Extra: v.Extra === undefined ? '' : String(v.Extra), SortOrder: v.SortOrder } });
            toast('Saved'); await refreshBoot(); draw();
          }
        });
        const acts = edit ? r => [{ label: 'Edit', fn: form }].concat(meta.fixed ? [] : [{ label: 'Delete', danger: true, fn: x => removeRow('deleteMaster', { entity: 'config', id: x.id }, 'Delete "' + x.value + '"? Existing records keep the old value.', async () => { await refreshBoot(); draw(); }) }]) : null;
        host.innerHTML = `<div class="toolbar"><select class="input sm" id="cfgType" style="max-width:280px">${Object.keys(CFG_TYPES).map(k => `<option value="${k}" ${k === type ? 'selected' : ''}>${esc(CFG_TYPES[k].label)}</option>`).join('')}</select><span class="spacer"></span>${edit && !meta.fixed ? `<button class="btn btn-primary" type="button" id="cfgAdd">${ic('plus')}Add</button>` : ''}</div>
          ${type === 'Module' ? '<div class="note">These switches are stored now and take effect when the Contractor, Material and Labour modules are added.</div>' : ''}
          <div id="cfgList">${list.length ? tableHtml(cols, list, acts) : emptyBox('No values yet')}</div>`;
        $('#cfgType', host).onchange = e => { type = e.target.value; draw(); };
        const add = $('#cfgAdd', host); if (add) add.onclick = () => form(null);
        $('#cfgList', host).onclick = e => { const a = e.target.closest('[data-i]'); if (a && acts) acts(list[+a.dataset.i])[+a.dataset.j].fn(list[+a.dataset.i]); };
      };
      draw();
    } });
    items.push({ label: 'Forms', render: host => setupForms(host, edit) }, { label: 'Rules', render: host => setupRules(host, edit) }, { label: 'Menu', render: host => setupMenu(host, edit) }, { label: 'Branding', render: host => setupBrand(host, edit) });
  }
  if (can('audit', 'view')) {
    items.push({ label: 'Audit Log', render: host => {
      const pretty = s => { try { return JSON.stringify(JSON.parse(s), null, 2); } catch (e) { return s || '—'; } };
      listView(host, {
        entity: 'audit', dates: true, canExport: can('audit', 'export'),
        filters: [{ k: 'Action', label: 'Action', options: ['Create', 'Edit', 'Delete', 'Approve', 'Partial Approve', 'Reject', 'Reopen', 'Cancel', 'Login'] }],
        cols: [{ k: 'Timestamp', label: 'When', fmt: v => fmtDate(v) + String(v).slice(16) }, { k: 'UserName', label: 'User' }, { k: 'Role', label: 'Role' }, { k: 'Action', label: 'Action' }, { k: 'Entity', label: 'Record Type' }, { k: 'EntityID', label: 'Record ID' }],
        actions: r => (r.OldValue || r.NewValue) ? [{ label: 'Details', fn: x => modal('Change Details — ' + x.EntityID, `<b>Before</b><pre class="json">${esc(pretty(x.OldValue))}</pre><b>After</b><pre class="json">${esc(pretty(x.NewValue))}</pre>`) }] : []
      });
    } });
  }
  tabs(page, items);
};

/* =====================================================================
   7. INIT
   ===================================================================== */
function changePin() {
  formModal({
    title: 'Change PIN', cls: 'narrow',
    fields: [{ name: 'oldPin', label: 'Current PIN', type: 'password', required: true, wide: true, max: 8 }, { name: 'newPin', label: 'New PIN (4 to 8 digits)', type: 'password', required: true, wide: true, max: 8 }, { name: 'again', label: 'Confirm New PIN', type: 'password', required: true, wide: true, max: 8 }],
    buttons: [{ label: 'Change PIN', primary: true }],
    validate: v => !/^\d{4,8}$/.test(v.newPin) ? 'New PIN must be 4 to 8 digits' : (v.newPin !== v.again ? 'New PIN and confirmation do not match' : null),
    onSubmit: async v => { const r = await api('changePin', { oldPin: v.oldPin, newPin: v.newPin }); if (r.token) { S.token = r.token; localStorage.setItem(CONFIG.TOKEN_KEY, r.token); } toast('PIN changed'); }
  });
}
/* ---- Touch feedback: soft ripple on buttons & tabs ---- */
document.addEventListener('pointerdown', e => {
  if (e.button !== 0 || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  const b = e.target.closest('.btn, .tab, .side-btn, .btn-link, .icon-btn');
  if (!b || b.disabled) return;
  const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2;
  const i = document.createElement('i');
  i.className = 'ripple';
  i.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
  b.appendChild(i);
  setTimeout(() => i.remove(), 650);
}, { passive: true });

document.addEventListener('DOMContentLoaded', () => {
  let brand0 = {}; try { brand0 = JSON.parse(localStorage.getItem('brand') || '{}') || {}; } catch (e) {}
  applyBrand(brand0);
  $('#pinBtn').innerHTML = ic('key-round') + 'Change PIN';
  $('#logoutBtn').innerHTML = ic('log-out') + 'Sign out';
  $('#menuBtn').innerHTML = ic('menu');
  $('#todayChip').innerHTML = ic('clock') + esc(new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }));
  $('#loginForm').addEventListener('submit', doLogin);
  $('#logoutBtn').onclick = () => logout(false);
  $('#pinBtn').onclick = changePin;
  $('#menuBtn').onclick = () => { $('#sidebar').classList.add('open'); $('#scrim').classList.add('show'); };
  $('#scrim').onclick = closeMenu;
  window.addEventListener('hashchange', route);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  S.token = localStorage.getItem(CONFIG.TOKEN_KEY);
  if (S.token) startApp(); else showOnly('loginView');
});
