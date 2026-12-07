/* =====================================================================
   บ้านเรา — เว็บแอปคุมบ้าน (ไม่มีล็อกอิน ใช้ลิงก์ส่วนตัว .../#k=รหัส)
   ===================================================================== */
'use strict';

// ---------- ตั้งค่า ----------
const API = 'https://baanrao-api.jirayut-fungklin.workers.dev';
const HOME_LAT = 13.43, HOME_LON = 101.02; // อมตะนคร ชลบุรี (สภาพอากาศนอกบ้าน)
const POLL_MS = 10000;

// ลิงก์เปิดแอป Xiaomi Home
// Opens the Xiaomi Home page in Google Play, which has an "Open" button (a web page can't start this app directly)
const MI_ANDROID = 'intent://#Intent;package=com.xiaomi.smarthome;S.browser_fallback_url=' +
  encodeURIComponent('https://play.google.com/store/apps/details?id=com.xiaomi.smarthome') + ';end';
const MI_IOS = 'https://apps.apple.com/app/id957323480';

// ---------- ไอคอน ----------
const I = {
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
  fan: 'M12 10c0-4 1-7 4-7 2 0 2 3 0 5l-2 2M14 12c4 0 7 1 7 4 0 2-3 2-5 0l-2-2M12 14c0 4-1 7-4 7-2 0-2-3 0-5l2-2M10 12c-4 0-7-1-7-4 0-2 3-2 5 0l2 2',
  pet: 'M12 11c-3 0-6 4-6 7a3 3 0 0 0 3 3c1.5 0 2-1 3-1s1.5 1 3 1a3 3 0 0 0 3-3c0-3-3-7-6-7zM7 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  cam: 'M3 7h13v10H3zM16 11l5-3v8l-5-3',
  chev: 'M9 6l6 6-6 6',
  back: 'M15 6l-6 6 6 6',
  power: 'M12 3v9M6.3 6.3a8 8 0 1 0 11.4 0',
  sliders: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4',
  home: 'M3 11l9-7 9 7M5 10v10h14V10',
  share: 'M12 3v12M8 7l4-4 4 4M5 12v8h14v-8',
  dots: 'M12 5h.01M12 12h.01M12 19h.01',
};
const svg = (d, s = 22, w = 2) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

// ---------- อุปกรณ์ ----------
// kind: switch (Zigbee), bulb (หลอด BT), ir, xfan, feeder
const ROOMS = ['ห้องนอน', 'นั่งเล่น', 'โซนครัว'];
const DEV = [
  { id: 'bh', room: 0, name: 'ไฟหัวเตียง', kind: 'switch', dev: 'bed', code: 'switch_1', icon: I.bulb },
  { id: 'bd', room: 0, name: 'ไฟห้องนอน', kind: 'switch', dev: 'bed', code: 'switch_2', icon: I.bulb },
  { id: 'lv', room: 1, name: 'ไฟห้องนั่งเล่น', kind: 'switch', dev: 'living', code: 'switch_1', icon: I.bulb },
  { id: 'b1', room: 1, name: 'โคมไฟโต๊ะคอม', kind: 'bulb', dev: 'tvlamp', code: 'switch_led', icon: I.bulb },
  { id: 'b2', room: 1, name: 'โคมไฟตั้งพื้น', kind: 'bulb', dev: 'floorlamp', code: 'switch_led', icon: I.bulb },
  { id: 'xf', room: 1, name: 'พัดลม Xiaomi', kind: 'xfan', icon: I.fan },
  { id: 'ir', room: 1, name: 'พัดลม IR', kind: 'ir', icon: I.fan },
  { id: 'pf', room: 1, name: 'ให้อาหารแมว', kind: 'feeder', dev: 'feeder', icon: I.pet },
  { id: 'bc', room: 2, name: 'ระเบียง', kind: 'switch', dev: 'kitchen', code: 'switch_1', icon: I.bulb },
  { id: 'kc', room: 2, name: 'ห้องครัว', kind: 'switch', dev: 'kitchen', code: 'switch_2', icon: I.bulb },
  { id: 'bt', room: 2, name: 'ห้องน้ำ', kind: 'switch', dev: 'kitchen', code: 'switch_3', icon: I.bulb },
];
const BY_ID = Object.fromEntries(DEV.map((d) => [d.id, d]));
const isLight = (d) => d.kind === 'switch' || d.kind === 'bulb';

const CAMS = [
  { name: 'กล้องห้องนั่งเล่น' },
  { name: 'กล้องห้องครัว' },
];

// ผังห้อง isometric — ภาพและพิกัดหมุดมาจาก plan.js
const PINS = [
  { id: 'lv', name: 'ไฟนั่งเล่น' },
  { id: 'b1', name: 'โคมโต๊ะคอม' },
  { id: 'b2', name: 'โคมตั้งพื้น' },
  { id: 'ir', name: 'พัดลม IR' },
  { id: 'pf', name: 'อาหารแมว' },
  { id: 'xf', name: 'พัดลม Xiaomi' },
  { cam: 0, name: 'กล้องนั่งเล่น', icon: I.cam },
  { id: 'bt', name: 'ไฟห้องน้ำ' },
  { id: 'kc', name: 'ไฟครัว' },
  { cam: 1, name: 'กล้องครัว', icon: I.cam },
  { id: 'bd', name: 'ไฟห้องนอน' },
  { id: 'bh', name: 'ไฟหัวเตียง' },
  { id: 'bc', name: 'ไฟระเบียง' },
];

const FAN_MODES = [['normal', 'ปกติ'], ['nature', 'ธรรมชาติ'], ['sleep', 'นอนหลับ']];
const FAN_SPEEDS = [25, 50, 75, 100];
const IR_LABEL = {
  power: 'เปิด / ปิด', 'On/Off': 'เปิด / ปิด',
  'Fan speed up': 'แรงขึ้น', 'Fan speed down': 'เบาลง',
  'Swing horizontal': 'ส่ายซ้าย-ขวา', 'Swing vertical': 'ส่ายขึ้น-ลง',
  fan_speed: 'ระดับลม', Speed: 'ระดับลม',
};

// ---------- สภาพแวดล้อม ----------
const IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const IS_STANDALONE = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

const store = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} },
};

function readKey() {
  const m = location.hash.match(/k=([A-Za-z0-9_-]{16,})/);
  if (m) { store.set('bk', m[1]); return m[1]; }
  return store.get('bk') || '';
}
const KEY = readKey();

// Android ใช้ manifest (ติดตั้งเป็นแอป) — iPhone ไม่ใส่ เพื่อให้ไอคอนจำลิงก์ที่มีรหัสไว้
if (!IS_IOS) {
  const l = document.createElement('link');
  l.rel = 'manifest';
  l.href = 'manifest.webmanifest';
  document.head.appendChild(l);
}

// ---------- สถานะ ----------
const S = {
  view: 'home',
  mode: store.get('mode') === 'plan' ? 'plan' : 'list',
  room: Number(store.get('room') || 1),
  conn: 'wait',
  dev: {},
  bridge: null,
  weather: null,
  feedLog: null,
  irKeys: null,
  pend: {},
  last: 0,
  feedN: 2,
  feedArmed: false,
  feedSent: false,
  fanBusy: false,
};

// ---------- ตัวช่วย ----------
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const hhmm = (t) => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };

function whenText(t) {
  const d = new Date(t), now = new Date();
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 86400000);
  const pre = diff === 0 ? 'วันนี้' : diff === 1 ? 'เมื่อวาน' : d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
  return pre + ' ' + hhmm(t);
}

let toastTimer = 0;
function toast(msg, ms = 2600) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, ms);
}

const ERR_TEXT = {
  esp_offline: 'รีโมตข้างเตียงไม่ได้เชื่อมต่อ',
  esp_timeout: 'รีโมตข้างเตียงไม่ตอบ ลองใหม่อีกครั้ง',
  fan_no_reply: 'พัดลม Xiaomi ไม่ตอบ (ปิดปลั๊กหรือหลุด Wi-Fi อยู่หรือเปล่า)',
  fan_not_setup: 'ยังไม่ได้ตั้งค่าพัดลมในรีโมต',
  relay_failed: 'ส่งคำสั่งไม่ได้ ลองใหม่อีกครั้ง',
  bad_key: 'ลิงก์ไม่ถูกต้อง หรือรหัสถูกเปลี่ยนแล้ว',
  network: 'เชื่อมต่อไม่ได้ ตรวจเน็ตแล้วลองใหม่',
};
const errText = (e) => (ERR_TEXT[e && e.message] || 'สั่งไม่สำเร็จ ลองใหม่อีกครั้ง') + (e && e.status ? ` (รหัส ${e.status})` : '');

async function api(path, body, waitMs = 12000) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), waitMs);
  let res;
  try {
    res = await fetch(API + path, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'X-Key': KEY, 'Content-Type': 'application/json' } : { 'X-Key': KEY },
      body: body ? JSON.stringify(body) : undefined,
      signal: ctl.signal,
      cache: 'no-store',
    });
  } catch (_) {
    throw new Error('network');
  } finally {
    clearTimeout(timer);
  }
  const data = await res.json().catch(() => ({ ok: false, error: 'bad_response' }));
  if (res.status === 401) { S.conn = 'badkey'; render(); }
  if (!data.ok) {
    const err = new Error(data.error || 'error');
    if (data.status) err.status = data.status;
    throw err;
  }
  return data;
}

// ---------- อ่านสถานะอุปกรณ์ ----------
function status(d) { return (S.dev[d.dev] && S.dev[d.dev].status) || null; }
function online(d) {
  if (d.kind === 'xfan') return !!(S.bridge && S.bridge.esp && S.bridge.esp.online);
  if (!d.dev) return true;
  const x = S.dev[d.dev];
  return !x || x.online !== false;
}
function isOn(d) {
  const p = S.pend[d.id];
  if (p && p.until > Date.now()) return p.val;
  const st = status(d);
  return !!(st && st[d.code]);
}
const lightsOn = () => DEV.filter((d) => isLight(d) && isOn(d));

// ---------- โหลดข้อมูล ----------
let refreshing = false;
async function refresh() {
  if (!KEY || refreshing || S.conn === 'badkey') return;
  refreshing = true;
  const [st, br] = await Promise.allSettled([api('/api/status'), api('/api/bridge')]);
  refreshing = false;
  if (S.conn === 'badkey') return;
  if (st.status === 'fulfilled') {
    S.dev = st.value.devices || {};
    S.conn = 'ok';
    S.last = Date.now();
  } else {
    S.conn = 'err';
  }
  if (br.status === 'fulfilled') S.bridge = br.value;
  const now = Date.now();
  for (const k of Object.keys(S.pend)) if (S.pend[k].until < now) delete S.pend[k];
  render();
}

async function loadWeather() {
  try {
    const q = `latitude=${HOME_LAT}&longitude=${HOME_LON}&timezone=Asia%2FBangkok`;
    const [w, a] = await Promise.all([
      fetch(`https://api.open-meteo.com/v1/forecast?${q}&current=temperature_2m,weather_code`).then((r) => r.json()),
      fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&current=pm2_5`).then((r) => r.json()).catch(() => null),
    ]);
    S.weather = {
      t: w.current && w.current.temperature_2m,
      code: w.current && w.current.weather_code,
      pm: a && a.current ? a.current.pm2_5 : null,
    };
    render();
  } catch (_) {}
}

async function loadFeedLog() {
  try {
    const r = await api('/api/feed/log?days=3');
    S.feedLog = r.logs || [];
    render();
  } catch (_) {}
}

function weatherText(c) {
  if (c == null) return '';
  if (c === 0) return 'ฟ้าใส';
  if (c <= 2) return 'มีเมฆบางส่วน';
  if (c === 3) return 'เมฆมาก';
  if (c === 45 || c === 48) return 'หมอก';
  if (c >= 51 && c <= 57) return 'ฝนปรอย';
  if (c >= 61 && c <= 67) return 'ฝนตก';
  if (c >= 80 && c <= 82) return 'ฝนตกเป็นช่วง';
  if (c >= 95) return 'พายุฝนฟ้าคะนอง';
  return '';
}
function pmColor(v) {
  if (v <= 15) return '#BFE6F5';
  if (v <= 25) return '#C8EBC4';
  if (v <= 37.5) return '#FBEA9A';
  if (v <= 75) return '#FFC98F';
  return '#F5A3A3';
}

// ---------- คำสั่ง ----------
function setLocal(d, code, value) {
  if (!S.dev[d.dev]) S.dev[d.dev] = { online: true, status: {} };
  if (!S.dev[d.dev].status) S.dev[d.dev].status = {};
  S.dev[d.dev].status[code] = value;
}

let lateRefresh = 0;
function refreshSoon(ms = 2500) {
  clearTimeout(lateRefresh);
  lateRefresh = setTimeout(refresh, ms);
}

async function toggle(d) {
  if (!online(d)) { toast(d.name + ' ออฟไลน์อยู่'); return; }
  const val = !isOn(d);
  S.pend[d.id] = { val, until: Date.now() + 8000 };
  render();
  try {
    await api('/api/cmd', { dev: d.dev, commands: [{ code: d.code, value: val }] });
    setLocal(d, d.code, val);
    refreshSoon();
  } catch (e) {
    delete S.pend[d.id];
    render();
    toast(d.name + ': ' + errText(e));
  }
}

async function allOff() {
  const on = lightsOn();
  if (!on.length) { toast('ไฟปิดหมดแล้ว'); return; }
  const byDev = {};
  for (const d of on) {
    S.pend[d.id] = { val: false, until: Date.now() + 8000 };
    (byDev[d.dev] = byDev[d.dev] || []).push({ code: d.code, value: false });
  }
  render();
  const res = await Promise.allSettled(Object.entries(byDev).map(([dev, commands]) => api('/api/cmd', { dev, commands })));
  const fail = res.filter((r) => r.status === 'rejected').length;
  if (fail) {
    for (const d of on) delete S.pend[d.id];
    toast('ปิดไม่ครบ ' + fail + ' อุปกรณ์ ลองใหม่อีกครั้ง');
    refresh();
  } else {
    toast('ปิดไฟทั้งหมดแล้ว');
    refreshSoon();
  }
}

// ---------- หน้าจอ: หน้าหลัก ----------
function vHeader() {
  const n = lightsOn().length;
  const pill = S.conn === 'ok' ? ['ok', 'เชื่อมต่อแล้ว'] : S.conn === 'err' ? ['err', 'ออฟไลน์'] : ['wait', 'กำลังเชื่อม…'];
  const date = new Date().toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long' });
  return `<header class="top">
    <div class="top-l">
      <div class="date">${esc(date)}</div>
      <h1>บ้านเรา</h1>
      <div class="summary">${S.conn === 'ok' ? (n ? `ไฟเปิดอยู่ ${n} ดวง` : 'ไฟปิดหมดแล้ว') : '&nbsp;'}</div>
    </div>
    <div class="pill ${pill[0]}"><i></i>${pill[1]}</div>
  </header>`;
}

function vInfo() {
  const t = S.bridge && S.bridge.temp;
  const fresh = t && t.ts && Date.now() - t.ts < 20 * 60000; // the remote reports every 5 minutes
  const inside = fresh && t.t != null
    ? `${Number(t.t).toFixed(1)}°${t.h != null ? ` <small>${Math.round(t.h)}%</small>` : ''}`
    : '—';
  const w = S.weather;
  const wt = w ? weatherText(w.code) : '';
  const outside = w && w.t != null
    ? `${Math.round(w.t)}°${w.pm != null ? ` <span class="pm" style="background:${pmColor(w.pm)}">PM2.5 ${Math.round(w.pm)}</span>` : ''}`
    : '—';
  return `<div class="grid2">
    <div class="info"><div class="lbl">ในห้อง${fresh ? '' : ' · รอรีโมต'}</div><div class="val">${inside}</div></div>
    <div class="info"><div class="lbl">นอกบ้าน${wt ? ' · ' + esc(wt) : ''}</div><div class="val">${outside}</div></div>
  </div>`;
}

function vModeSeg() {
  return `<div class="seg" role="group" aria-label="มุมมอง">
    <button type="button" data-act="mode" data-v="list" aria-pressed="${S.mode === 'list'}">รายการ</button>
    <button type="button" data-act="mode" data-v="plan" aria-pressed="${S.mode === 'plan'}">ผังห้อง</button>
  </div>`;
}

function tileSub(d) {
  if (d.kind === 'xfan') {
    const b = S.bridge;
    if (!b || !b.esp || !b.esp.online) return 'รีโมตข้างเตียงไม่เชื่อม';
    const f = b.fan;
    if (f && f.online === false) return 'พัดลมไม่ตอบ';
    if (!f || f.power == null) return 'แตะเพื่อสั่ง';
    if (!f.power) return 'ปิดอยู่';
    const m = FAN_MODES.find((x) => x[0] === f.mode);
    return ['เปิด', m && m[1], f.level != null && f.level + '%'].filter(Boolean).join(' · ');
  }
  if (d.kind === 'feeder') {
    const rep = (S.feedLog || []).find((l) => l.code === 'feed_report');
    if (!online(d)) return 'ออฟไลน์';
    return rep ? `ล่าสุด ${hhmm(rep.time)} · ${rep.value} ส่วน` : 'แตะเพื่อให้อาหาร';
  }
  if (d.kind === 'ir') return 'รีโมตพัดลม';
  return '';
}

function vTile(d) {
  if (isLight(d)) {
    const alive = online(d), on = alive && isOn(d);
    const cls = !alive ? 'off-line' : on ? 'on' : '';
    let sub = !alive ? 'ออฟไลน์' : on ? 'เปิด' : 'ปิด';
    if (on && d.kind === 'bulb') {
      const st = status(d);
      if (st && st.bright_value != null) sub += ' · ' + brightPct(st.bright_value) + '%';
    }
    const adj = d.kind === 'bulb' && alive
      ? `<button type="button" class="adj" data-act="bulb" data-id="${d.id}" aria-label="ปรับแสง ${esc(d.name)}">${svg(I.sliders, 20)}</button>`
      : '';
    return `<div class="tile-wrap${on ? ' is-on' : ''}">
      <button type="button" class="tile ${cls}" data-act="toggle" data-id="${d.id}" aria-pressed="${on}">
        <span class="ic">${svg(d.icon)}</span>
        <span><span class="nm">${esc(d.name)}</span><span class="sub">${sub}</span></span>
      </button>${adj}
    </div>`;
  }
  const target = d.kind === 'ir' ? 'data-act="irSheet"' : `data-act="go" data-v="${d.kind === 'xfan' ? 'fan' : 'feeder'}"`;
  return `<div class="tile-wrap">
    <button type="button" class="tile" ${target}>
      <span class="row"><span class="ic">${svg(d.icon)}</span><span style="color:var(--faint)">${svg(I.chev, 18)}</span></span>
      <span><span class="nm">${esc(d.name)}</span><span class="sub">${esc(tileSub(d))}</span></span>
    </button>
  </div>`;
}

function vCams() {
  return `<section style="display:flex;flex-direction:column;gap:10px">
    <h2 class="sec">กล้อง</h2>
    <div class="grid2">${CAMS.map((c, i) => `
      <button type="button" class="cam" style="border:0;text-align:left" data-act="cam" data-v="${i}">
        <span class="scr">${svg(I.cam, 28)}</span>
        <span class="nm">${esc(c.name)}</span>
        <span class="go">เปิดใน Xiaomi Home ↗</span>
      </button>`).join('')}
    </div>
  </section>`;
}

function vList() {
  const tabs = ROOMS.map((r, i) =>
    `<button type="button" data-act="room" data-v="${i}" aria-pressed="${i === S.room}">${r}</button>`).join('');
  const tiles = DEV.filter((d) => d.room === S.room).map(vTile).join('');
  return `<div class="seg" role="group" aria-label="ห้อง">${tabs}</div>
    <div class="tiles">${tiles}</div>
    ${vCams()}`;
}

function vPlan() {
  const pins = PINS.map((p) => {
    const xy = PLAN_PINS[p.cam != null ? 'cam' + p.cam : p.id];
    const pos = `left:${xy[0]}%;top:${xy[1]}%`;
    if (p.cam != null) {
      return `<button type="button" class="pin lnk" style="${pos}" data-act="cam" data-v="${p.cam}" aria-label="${esc(p.name)}"><span class="dot">${svg(p.icon, 16)}</span></button>`;
    }
    const d = BY_ID[p.id];
    if (isLight(d)) {
      const alive = online(d), on = alive && isOn(d);
      return `<button type="button" class="pin${on ? ' on' : ''}${alive ? '' : ' dead'}" style="${pos}" data-act="toggle" data-id="${d.id}" aria-pressed="${on}" aria-label="${esc(p.name)}"><span class="dot">${svg(d.icon, 16)}</span></button>`;
    }
    const target = d.kind === 'ir' ? 'data-act="irSheet"' : `data-act="go" data-v="${d.kind === 'xfan' ? 'fan' : 'feeder'}"`;
    return `<button type="button" class="pin lnk" style="${pos}" ${target} aria-label="${esc(p.name)}"><span class="dot">${svg(d.icon, 16)}</span></button>`;
  }).join('');
  return `<div class="plan-top"><button type="button" class="dark-btn" data-act="allOff">ปิดไฟทั้งหมด</button></div>
    <div class="plan iso" id="isoPlan" style="aspect-ratio:${PLAN_RATIO}">${pins}</div>
    <div class="legend">
      <span><i style="background:var(--on)"></i>เปิดอยู่</span>
      <span><i style="background:var(--card);box-shadow:inset 0 0 0 2px var(--faint)"></i>ปิด</span>
      <span>แตะไฟเพื่อเปิดปิด · แตะพัดลม แมว กล้อง เพื่อเปิดหน้าของมัน</span>
    </div>`;
}

// ภาพผังสร้างครั้งเดียว แล้วย้ายเข้าหน้าทุกครั้งที่วาดใหม่ (ไม่ต้องแปลง SVG ใหม่ทุก 10 วินาที)
let planNode = null;
function mountPlan() {
  const box = document.getElementById('isoPlan');
  if (!box) return;
  if (!planNode) {
    const t = document.createElement('div');
    t.innerHTML = PLAN_SVG;
    planNode = t.firstElementChild;
  }
  box.prepend(planNode);
  const lit = {};
  for (const id of Object.keys(PLAN_LIGHT_ROOM)) {
    const d = BY_ID[id];
    const on = online(d) && isOn(d);
    let k = on ? 1 : 0;
    if (on && d.kind === 'bulb') {
      const st = status(d);
      if (st && st.bright_value != null) k = 0.35 + 0.65 * brightPct(st.bright_value) / 100;
    }
    if (on) lit[PLAN_LIGHT_ROOM[id]] = true;
    planNode.querySelectorAll(`[data-l="${id}"]`).forEach((g) => { g.style.opacity = k; });
  }
  for (const r of ['bath', 'living', 'kitchen', 'bed', 'front']) box.classList.toggle('lit-' + r, !!lit[r]);
  planNode.querySelectorAll('.nm').forEach((m) => m.setAttribute('fill', lit[m.dataset.r] ? '#5c5c5c' : '#fff'));
}

// ---------- ธีมตามเวลา: 06:30–17:59 สว่าง, 18:00–06:29 มืด ----------
function applyTheme() {
  const n = new Date(), m = n.getHours() * 60 + n.getMinutes();
  const night = m < 390 || m >= 1080;
  document.documentElement.classList.toggle('night', night);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', night ? '#12141B' : '#F3F4F7');
}
applyTheme();

function vFoot() {
  return `<footer class="foot">
    <button type="button" class="plain-btn" data-act="refresh">${S.last ? 'อัปเดตล่าสุด ' + hhmm(S.last) + ' · ' : ''}แตะเพื่อรีเฟรช</button>
    ${IS_STANDALONE ? '' : '<button type="button" class="link-btn" data-act="go" data-v="setup">วิธีเพิ่มไว้หน้าจอโฮม</button>'}
  </footer>`;
}

function vHome() {
  return vHeader() + vInfo() + vModeSeg() + (S.mode === 'plan' ? vPlan() : vList()) + vFoot();
}

// ---------- หน้าจอ: พัดลม Xiaomi ----------
function vBar(title) {
  return `<div class="bar"><button type="button" class="icon-btn" data-act="back" aria-label="กลับหน้าหลัก">${svg(I.back)}</button><h1>${esc(title)}</h1></div>`;
}

function vFan() {
  const b = S.bridge || {};
  const alive = !!(b.esp && b.esp.online);
  const f = b.fan || {};
  const on = !!f.power;
  const dis = !alive || S.fanBusy ? 'disabled' : '';
  const modes = FAN_MODES.map(([k, l]) =>
    `<button type="button" class="opt${on && f.mode === k ? ' sel' : ''}" data-act="xfan" data-k="mode" data-v="${k}" ${dis}>${l}</button>`).join('');
  const speeds = FAN_SPEEDS.map((v) =>
    `<button type="button" class="opt${on && f.level === v ? ' sel' : ''}" data-act="xfan" data-k="level" data-v="${v}" ${dis}>${v}%</button>`).join('');
  return vBar('พัดลม Xiaomi') + `
    ${alive ? '' : '<div class="note bad">รีโมตข้างเตียงไม่ได้เชื่อมต่ออยู่ ตอนนี้จึงสั่งพัดลมตัวนี้ไม่ได้</div>'}
    ${alive && f.online === false ? '<div class="note bad">พัดลมไม่ตอบรีโมต · เช็กว่าพัดลมเสียบปลั๊กและต่อ Wi-Fi อยู่</div>' : ''}
    <button type="button" class="big-power${on ? ' on' : ''}" data-act="xfan" data-k="power" data-v="${!on}" aria-pressed="${on}" ${dis}>
      ${svg(I.power, 44)}<span>${S.fanBusy ? 'กำลังสั่ง…' : on ? 'เปิดอยู่ · แตะเพื่อปิด' : 'ปิดอยู่ · แตะเพื่อเปิด'}</span>
    </button>
    <div class="card"><h2>โหมด</h2><div class="opts c3">${modes}</div></div>
    <div class="card"><div class="head-row"><h2>ความแรง</h2><b>${on && f.level != null ? f.level + '%' : '—'}</b></div><div class="opts c4">${speeds}</div></div>
    <div class="note warn">สั่งผ่านรีโมตข้างเตียงที่บ้าน ถ้ารีโมตปิดอยู่หรือเน็ตบ้านล่ม หน้านี้จะสั่งไม่ได้ · อยู่นอกบ้านอาจช้าไม่กี่วินาที</div>`;
}

async function xfan(k, v) {
  const body = {};
  if (k === 'power') body.power = v === 'true';
  else if (k === 'mode') { body.mode = v; body.power = true; }
  else if (k === 'level') { body.level = Number(v); body.power = true; }
  S.fanBusy = true;
  render();
  try {
    // 1) the Worker signs the command  2) this phone sends it to ntfy (its own IP)  3) wait for the remote's answer
    const cmd = await api('/api/xfan', body);
    let sent;
    try {
      sent = await fetch(cmd.relay.url, { method: 'POST', body: cmd.relay.body });
    } catch (_) {
      throw new Error('network');
    }
    if (!sent.ok) { const e = new Error('relay_failed'); e.status = sent.status; throw e; }
    const r = await api('/api/xfan/wait', { id: cmd.id }, 20000);
    if (!S.bridge) S.bridge = {};
    S.bridge.fan = r.fan;
  } catch (e) {
    toast(errText(e));
  }
  S.fanBusy = false;
  render();
}

// ---------- หน้าจอ: ให้อาหารแมว ----------
function vFeeder() {
  const d = BY_ID.pf;
  const st = status(d) || {};
  const alive = online(d);
  const reps = (S.feedLog || []).filter((l) => l.code === 'feed_report').slice(0, 5);
  const logs = S.feedLog == null
    ? '<div class="muted">กำลังโหลด…</div>'
    : reps.length
      ? reps.map((l, i) => {
          const bad = Number(l.value) === 0;
          return `<div class="log${bad ? ' bad' : i === 0 ? ' first' : ''}"><span>${whenText(l.time)}</span><b>${l.value} ส่วน${bad ? ' · อาจติด' : ''}</b></div>`;
        }).join('')
      : '<div class="muted">ยังไม่มีประวัติใน 3 วันนี้</div>';
  const stateMap = { standby: 'พร้อม', feeding: 'กำลังให้อาหาร', done: 'ให้อาหารเสร็จแล้ว' };
  const sw = (code, label, hint) => `<div class="sw"><span class="t"><b>${label}</b><small>${hint}</small></span>
    <button type="button" class="toggle" role="switch" aria-checked="${!!st[code]}" aria-label="${label}" data-act="feederSw" data-code="${code}" ${alive ? '' : 'disabled'}></button></div>`;
  return vBar('ให้อาหารแมว') + `
    ${alive ? '' : '<div class="note bad">เครื่องให้อาหารออฟไลน์อยู่</div>'}
    <div class="card feed-box">
      <div class="muted">จำนวนที่จะให้</div>
      <div class="stepper">
        <button type="button" data-act="feedN" data-v="-1" aria-label="ลดจำนวน">−</button>
        <div class="n"><b>${S.feedN}</b><span>ส่วน</span></div>
        <button type="button" data-act="feedN" data-v="1" aria-label="เพิ่มจำนวน">+</button>
      </div>
      <button type="button" class="feed-btn${S.feedArmed ? ' armed' : ''}" data-act="feed" ${alive ? '' : 'disabled'}>${S.feedArmed ? 'แตะอีกครั้งเพื่อยืนยัน' : 'ให้อาหาร ' + S.feedN + ' ส่วน'}</button>
      ${S.feedSent ? '<div class="ok-msg">ส่งคำสั่งแล้ว · รอเครื่องรายงานผล</div>' : ''}
    </div>
    <div class="card"><h2>ให้อาหารล่าสุด</h2>${logs}</div>
    <div class="card sw-list">
      ${sw('light', 'ไฟเครื่อง', 'ไฟสถานะบนตัวเครื่อง')}
      ${sw('slow_feed', 'ให้ช้า', 'ปล่อยอาหารทีละส่วน')}
    </div>
    <div class="foot">สถานะ: ${esc(stateMap[st.feed_state] || st.feed_state || '—')} · ตั้งตารางให้อาหารในแอป Smart Life</div>`;
}

let armTimer = 0;
async function feed() {
  if (!S.feedArmed) {
    S.feedArmed = true;
    S.feedSent = false;
    clearTimeout(armTimer);
    armTimer = setTimeout(() => { S.feedArmed = false; render(); }, 4000);
    render();
    return;
  }
  clearTimeout(armTimer);
  S.feedArmed = false;
  render();
  try {
    await api('/api/feed', { portions: S.feedN });
    S.feedSent = true;
    render();
    setTimeout(loadFeedLog, 8000);
  } catch (e) {
    toast(errText(e));
  }
}

async function feederSw(code) {
  const d = BY_ID.pf;
  const st = status(d) || {};
  const val = !st[code];
  setLocal(d, code, val);
  render();
  try {
    await api('/api/cmd', { dev: 'feeder', commands: [{ code, value: val }] });
  } catch (e) {
    setLocal(d, code, !val);
    render();
    toast(errText(e));
  }
}

// ---------- หน้าจอ: ติดตั้งบนหน้าจอโฮม ----------
function vSetup() {
  const steps = IS_IOS
    ? [`กดปุ่ม <b>แชร์</b> ${svg(I.share, 20)} ด้านล่างของ Safari`, 'เลื่อนลง แล้วเลือก <b>เพิ่มไปยังหน้าจอโฮม</b>', 'กด <b>เพิ่ม</b> มุมขวาบน เสร็จแล้ว']
    : [`กดปุ่ม <b>เมนู</b> ${svg(I.dots, 20, 3)} มุมขวาบนของ Chrome`, 'เลือก <b>เพิ่มลงในหน้าจอหลัก</b> หรือ <b>ติดตั้งแอป</b>', 'กด <b>ติดตั้ง</b> หรือ <b>เพิ่ม</b> เสร็จแล้ว'];
  return `<div class="setup" style="display:flex;flex-direction:column;gap:20px">
    <img class="app-ic" src="icons/icon-192.png" alt="">
    <div style="display:flex;flex-direction:column;gap:6px">
      <h1 style="font-size:26px;font-weight:700">เพิ่ม "บ้านเรา" ไว้หน้าจอ</h1>
      <p>ทำครั้งเดียว แล้วกดไอคอนเปิดได้เหมือนแอปทั่วไป ไม่ต้องล็อกอิน</p>
    </div>
    <div class="steps">${steps.map((s, i) => `<div class="step"><span class="no">${i + 1}</span><span>${s}</span></div>`).join('')}</div>
    <div class="note good" style="font-size:14px">ลิงก์นี้เป็นกุญแจบ้าน อย่าส่งต่อให้คนอื่น ถ้าหลุดไป เปลี่ยนรหัสใหม่ได้ทันที</div>
    <button type="button" class="primary" data-act="setupDone">เข้าใจแล้ว ไปหน้าหลัก</button>
  </div>`;
}

// ---------- หน้าจอ: ไม่มีรหัส / รหัสผิด ----------
function vNoKey(bad) {
  return `<div class="center">
    <img class="app-ic" src="icons/icon-192.png" alt="">
    <h1 style="font-size:24px;font-weight:700">${bad ? 'ลิงก์นี้ใช้ไม่ได้แล้ว' : 'ต้องเปิดจากลิงก์ส่วนตัว'}</h1>
    <p class="muted" style="line-height:1.6">${bad
      ? 'รหัสบ้านอาจถูกเปลี่ยนไปแล้ว ขอลิงก์ใหม่ หรือสแกน QR จากรีโมตข้างเตียง แล้วเปิดลิงก์นั้นอีกครั้ง'
      : 'เปิดหน้านี้จากลิงก์ที่ได้รับ หรือสแกน QR จากรีโมตข้างเตียง'}</p>
  </div>`;
}

// ---------- แผ่นเลื่อนขึ้น: ปรับหลอดไฟ / รีโมต IR ----------
const brightPct = (v) => Math.max(1, Math.round((Number(v) - 10) / 990 * 100));

function openSheet(title, html) {
  $('#sheetTitle').textContent = title;
  $('#sheetBody').innerHTML = html;
  $('#sheetWrap').hidden = false;
}
function closeSheet() {
  $('#sheetWrap').hidden = true;
  $('#sheetBody').innerHTML = '';
  S.sheet = null;
}

function bulbSheet(id) {
  const d = BY_ID[id];
  const st = status(d) || {};
  const on = isOn(d);
  const b = st.bright_value != null ? st.bright_value : 500;
  const t = st.temp_value != null ? st.temp_value : 500;
  S.sheet = { kind: 'bulb', id };
  openSheet(d.name, `
    <button type="button" class="big-power${on ? ' on' : ''}" style="min-height:96px" data-act="sheetToggle" data-id="${id}" aria-pressed="${on}">
      ${svg(I.power, 32)}<span style="font-size:17px">${on ? 'เปิดอยู่ · แตะเพื่อปิด' : 'ปิดอยู่ · แตะเพื่อเปิด'}</span>
    </button>
    <div class="card">
      <div class="head-row"><h2>ความสว่าง</h2><b id="brPct">${brightPct(b)}%</b></div>
      <input class="range" type="range" min="10" max="1000" step="10" value="${b}" data-ch="bright" data-id="${id}" aria-label="ความสว่าง">
    </div>
    <div class="card">
      <h2>โทนแสง</h2>
      <input class="range" type="range" min="0" max="1000" step="10" value="${t}" data-ch="temp" data-id="${id}" aria-label="โทนแสง">
      <div class="scale"><span>อุ่น (เหลือง)</span><span>เย็น (ขาว)</span></div>
    </div>`);
}

async function bulbSet(d, code, value) {
  const cmds = [{ code: 'switch_led', value: true }, { code: 'work_mode', value: 'white' }, { code, value }];
  setLocal(d, 'switch_led', true);
  setLocal(d, code, value);
  S.pend[d.id] = { val: true, until: Date.now() + 8000 };
  render();
  try {
    await api('/api/cmd', { dev: d.dev, commands: cmds });
    refreshSoon(3000);
  } catch (e) {
    toast(d.name + ': ' + errText(e));
  }
}

async function irSheet() {
  S.sheet = { kind: 'ir' };
  openSheet('พัดลม IR', '<div class="muted">กำลังโหลดปุ่ม…</div>');
  if (!S.irKeys) {
    try {
      S.irKeys = (await api('/api/ir/keys')).keys || [];
    } catch (e) {
      if (S.sheet && S.sheet.kind === 'ir') $('#sheetBody').innerHTML = `<div class="note bad">${errText(e)}</div>`;
      return;
    }
  }
  if (!S.sheet || S.sheet.kind !== 'ir') return;
  const label = (k) => IR_LABEL[k.key] || IR_LABEL[k.name] || k.name || k.key;
  const power = S.irKeys.find((k) => k.key === 'power');
  const others = S.irKeys.filter((k) => k !== power);
  $('#sheetBody').innerHTML = `
    ${power ? `<button type="button" class="ir-power" data-act="ir" data-key="${esc(power.key)}">${svg(I.power, 22)} ${esc(label(power))}</button>` : ''}
    <div class="opts c2">${others.map((k) => `<button type="button" class="opt" style="min-height:56px" data-act="ir" data-key="${esc(k.key)}">${esc(label(k))}</button>`).join('')}</div>
    <div class="note warn">พัดลม IR ไม่ส่งสถานะกลับ หน้านี้จึงบอกไม่ได้ว่าพัดลมเปิดอยู่หรือไม่ ให้ดูที่ตัวพัดลม</div>`;
}

async function irSend(key, btn) {
  if (btn) btn.disabled = true;
  try {
    await api('/api/ir', { key });
    toast('ส่งคำสั่งแล้ว', 1400);
  } catch (e) {
    toast(errText(e));
  }
  if (btn) btn.disabled = false;
}

function openCam() {
  location.href = IS_IOS ? MI_IOS : MI_ANDROID;
}

// ---------- นำทาง ----------
function go(view) {
  if (view === S.view) return;
  S.view = view;
  S.feedArmed = false;
  S.feedSent = false;
  S.setupPushed = view === 'setup';
  history.pushState({ v: view }, '', location.href);
  if (view === 'feeder') loadFeedLog();
  render();
  window.scrollTo(0, 0);
}
window.addEventListener('popstate', (e) => {
  closeSheet();
  S.view = (e.state && e.state.v) || 'home';
  render();
});

// ---------- วาดหน้าจอ ----------
function render() {
  const app = $('#app');
  let html;
  if (!KEY) html = vNoKey(false);
  else if (S.conn === 'badkey') html = vNoKey(true);
  else if (S.view === 'fan') html = vFan();
  else if (S.view === 'feeder') html = vFeeder();
  else if (S.view === 'setup') html = vSetup();
  else html = vHome();
  app.innerHTML = html;
  mountPlan();
}

// ---------- รับการแตะ ----------
const ACT = {
  toggle: (el) => toggle(BY_ID[el.dataset.id]),
  sheetToggle: async (el) => {
    const d = BY_ID[el.dataset.id];
    await toggle(d);
    if (S.sheet && S.sheet.id === d.id) bulbSheet(d.id);
  },
  bulb: (el) => bulbSheet(el.dataset.id),
  irSheet: () => irSheet(),
  ir: (el) => irSend(el.dataset.key, el),
  go: (el) => go(el.dataset.v),
  back: () => history.back(),
  mode: (el) => { S.mode = el.dataset.v; store.set('mode', S.mode); render(); },
  room: (el) => { S.room = Number(el.dataset.v); store.set('room', S.room); render(); },
  allOff: () => allOff(),
  refresh: () => { refresh(); loadWeather(); },
  cam: () => openCam(),
  xfan: (el) => xfan(el.dataset.k, el.dataset.v),
  feedN: (el) => { S.feedN = Math.min(12, Math.max(1, S.feedN + Number(el.dataset.v))); S.feedArmed = false; S.feedSent = false; render(); },
  feed: () => feed(),
  feederSw: (el) => feederSw(el.dataset.code),
  closeSheet: () => closeSheet(),
  setupDone: () => {
    store.set('setupSeen', '1');
    if (S.setupPushed) { S.setupPushed = false; history.back(); return; }
    S.view = 'home';
    history.replaceState({ v: 'home' }, '', location.href);
    render();
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = ACT[el.dataset.act];
  if (fn) fn(el, e);
});

document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset && el.dataset.ch === 'bright') {
    const p = $('#brPct');
    if (p) p.textContent = brightPct(el.value) + '%';
  }
});

document.addEventListener('change', (e) => {
  const el = e.target;
  if (!el.dataset || !el.dataset.ch) return;
  const d = BY_ID[el.dataset.id];
  if (el.dataset.ch === 'bright') bulbSet(d, 'bright_value', Number(el.value));
  if (el.dataset.ch === 'temp') bulbSet(d, 'temp_value', Number(el.value));
});

// ---------- เริ่มทำงาน ----------
(function start() {
  const firstSetup = KEY && !IS_STANDALONE && !store.get('setupSeen');
  S.view = firstSetup ? 'setup' : 'home';
  history.replaceState({ v: S.view }, '', location.href);
  render();
  if (!KEY) return;
  refresh();
  loadWeather();
  loadFeedLog();
  setInterval(() => { if (!document.hidden) refresh(); }, POLL_MS);
  setInterval(applyTheme, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) applyTheme(); });
  setInterval(() => { if (!document.hidden) loadWeather(); }, 30 * 60000);
  setInterval(() => { if (!document.hidden) loadFeedLog(); }, 10 * 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
})();
