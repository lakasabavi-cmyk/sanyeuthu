/* ★ Máy chủ trọng tài Đấu trường (Cloudflare Worker)
   - POST /api/pets/sync   ghi sổ linh thú (đã kiểm luật + giới hạn tăng trưởng)
   - GET  /api/pets        đọc sổ linh thú của mình
   - GET  /api/room/<mã>   WebSocket vào phòng đấu (Durable Object ArenaRoom)
   Trận đấu chỉ dùng chỉ số trong sổ, do máy chủ tự tính; máy khách chỉ gửi mã linh thú,
   bộ chiêu, mắt trận và lựa chọn chiêu khi đấu tay.
   Biến môi trường: SUPABASE_URL, SUPABASE_ANON_KEY (vars) · SUPABASE_SERVICE_KEY (secret)
   DEV_FAKE = "1" để thử ở máy (wrangler dev): mã đăng nhập dạng "dev:<tên>", sổ lưu trong Durable Object. */
import E from '../sim/arena-engine.js';
import S from '../js/skills.js';
import {checkPet, checkGrowth, checkNew, cleanSkills, checkTeam} from './rules.js';

E.setSkills(S.SKILL_CATEGORIES);

const json = (o, status) => new Response(JSON.stringify(o), {status: status || 200, headers: {'content-type': 'application/json; charset=utf-8'}});

/* ---------- Đăng nhập ---------- */
async function userOf(env, token) {
  if (!token) return null;
  if (env.DEV_FAKE === '1' && token.startsWith('dev:')) return {id: 'dev-' + token.slice(4).replace(/[^\w-]/g, '').slice(0, 24)};
  const r = await fetch(env.SUPABASE_URL + '/auth/v1/user', {headers: {apikey: env.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token}});
  if (!r.ok) return null;
  const u = await r.json();
  return u && u.id ? {id: u.id, email: u.email} : null;
}
/* Game chạy ở GitHub Pages, trọng tài ở workers.dev → cho phép gọi chéo từ các tên miền của game */
const ORIGINS = ['https://lakasabavi-cmyk.github.io', 'http://localhost:5177', 'http://localhost:8787', 'http://127.0.0.1:5177'];
function withCors(req, res) {
  const o = req.headers.get('origin');
  if (!o || ORIGINS.indexOf(o) < 0 || res.status === 101) return res;
  const h = new Headers(res.headers);
  h.set('Access-Control-Allow-Origin', o); h.set('Vary', 'Origin');
  h.set('Access-Control-Allow-Headers', 'authorization, content-type'); h.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  h.set('Access-Control-Max-Age', '86400');
  return new Response(res.body, {status: res.status, headers: h});
}
function bearer(req) { const h = req.headers.get('authorization') || ''; return h.startsWith('Bearer ') ? h.slice(7) : null; }

/* ---------- Kho sổ linh thú: Supabase (thật) hoặc Durable Object (thử ở máy) ---------- */
function store(env) { return env.DEV_FAKE === '1' ? devStore(env) : supaStore(env); }
function supaStore(env) {
  const key = (env.SUPABASE_SERVICE_KEY || '').trim();
  if (!key) throw new Error('Máy chủ chưa có khóa SUPABASE_SERVICE_KEY (Cloudflare → Settings → Variables, kiểu Secret)');
  /* Khóa kiểu mới sb_secret_… chỉ gửi qua apikey; khóa kiểu cũ (JWT service_role) gửi cả Authorization */
  const H = {apikey: key, 'content-type': 'application/json'};
  if (!key.startsWith('sb_')) H.Authorization = 'Bearer ' + key;
  else if (key.startsWith('sb_publishable_')) throw new Error('SUPABASE_SERVICE_KEY đang là khóa publishable — cần khóa secret (sb_secret_…) hoặc service_role');
  const fail = async (what, r) => { throw new Error(what + ' lỗi ' + r.status + ': ' + (await r.text()).slice(0, 160)); };
  const rest = env.SUPABASE_URL + '/rest/v1/';
  return {
    async pets(uid) {
      const r = await fetch(rest + 'pet_ledger?select=*&user_id=eq.' + encodeURIComponent(uid), {headers: H});
      if (!r.ok) await fail('đọc sổ', r);
      return r.json();
    },
    async put(rows) {
      if (!rows.length) return;
      const r = await fetch(rest + 'pet_ledger?on_conflict=user_id,pet_uid', {method: 'POST', headers: Object.assign({Prefer: 'resolution=merge-duplicates'}, H), body: JSON.stringify(rows)});
      if (!r.ok) await fail('ghi sổ', r);
    },
    async flag(rows) { if (rows.length) await fetch(rest + 'pet_flags', {method: 'POST', headers: H, body: JSON.stringify(rows)}); },
    async match(row) { await fetch(rest + 'arena_matches', {method: 'POST', headers: H, body: JSON.stringify(row)}); }
  };
}
function devStore(env) {
  const stub = env.DEV_LEDGER.get(env.DEV_LEDGER.idFromName('dev'));
  const call = async (op, args) => (await stub.fetch('https://dev/' + op, {method: 'POST', body: JSON.stringify(args)})).json();
  return {
    pets: (uid) => call('pets', {uid}),
    put: (rows) => call('put', {rows}),
    flag: (rows) => call('flag', {rows}),
    match: (row) => call('match', {row})
  };
}
export class DevLedger {
  constructor(ctx) { this.ctx = ctx; }
  async fetch(req) {
    const op = new URL(req.url).pathname.slice(1), a = await req.json(), st = this.ctx.storage;
    if (op === 'pets') { const m = await st.list({prefix: 'pet:' + a.uid + ':'}); return json([...m.values()]); }
    if (op === 'put') { for (const r of a.rows) await st.put('pet:' + r.user_id + ':' + r.pet_uid, r); return json({ok: true}); }
    if (op === 'flag') { for (const r of a.rows) await st.put('flag:' + Date.now() + ':' + Math.random(), r); return json({ok: true}); }
    if (op === 'match') { await st.put('match:' + Date.now(), a.row); return json({ok: true}); }
    return json({error: 'op'}, 400);
  }
}

/* ---------- Ghi sổ ---------- */
async function syncPets(env, user, body) {
  const list = Array.isArray(body && body.pets) ? body.pets.slice(0, 200) : [];
  const db = store(env), now = Date.now(), iso = new Date(now).toISOString();
  const old = {};
  let topLv = null;
  (await db.pets(user.id)).forEach((r) => {
    old[r.pet_uid] = r;
    if (!r.pet_uid.startsWith('sample-')) topLv = Math.max(topLv || 0, r.lv);
  });
  const real = env.DEV_FAKE !== '1';
  const put = [], flags = [], accepted = [], rejected = [];
  /* Con đã có trong sổ xét trước, để cấp cao nhất cập nhật rồi mới xét con mới */
  list.sort((a, b) => (old[String(b && b.uid)] ? 1 : 0) - (old[String(a && a.uid)] ? 1 : 0));
  for (const raw of list) {
    const p = {uid: String(raw.uid || ''), name: String(raw.name || '').slice(0, 40), el: raw.el, rarity: raw.rarity, lv: raw.lv,
               stats: raw.stats && S.STAT_KEYS.reduce((o, k) => { o[k] = raw.stats[k]; return o; }, {})};
    const prev = old[p.uid];
    if (real && p.uid.startsWith('sample-')) { rejected.push({uid: p.uid, reason: 'linh thú mẫu chỉ dùng khi thử ở máy'}); continue; }
    /* Sai trần tuyệt đối: game không bao giờ tạo ra → tính nghi vấn (3 lần thì khóa đấu).
       Sai tốc độ tăng trưởng / linh thú mới bất thường: chỉ từ chối, sổ giữ bản cũ, không tính nghi vấn. */
    const bad = checkPet(p);
    const why = bad || checkGrowth(prev, p, now) || (prev ? null : checkNew(p, topLv));
    if (why) {
      rejected.push({uid: p.uid, reason: why});
      flags.push({user_id: user.id, pet_uid: p.uid, reason: why, data: raw});
      if (prev && bad) put.push(Object.assign({}, prev, {suspect: (prev.suspect || 0) + 1}));
      continue;
    }
    accepted.push(p.uid);
    if (prev) topLv = Math.max(topLv || 0, p.lv);
    put.push({user_id: user.id, pet_uid: p.uid, name: p.name, el: p.el, rarity: p.rarity, lv: p.lv, stats: p.stats,
              base_lv: prev ? prev.base_lv : p.lv, base_at: prev ? prev.base_at : iso,
              first_seen: prev ? prev.first_seen : iso, updated_at: iso, suspect: prev ? prev.suspect || 0 : 0});
  }
  await db.put(put); await db.flag(flags);
  return {accepted, rejected};
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      if (req.method === 'OPTIONS') return withCors(req, new Response(null, {status: 204}));
      return withCors(req, await this.api(req, env, url));
    }
    return env.ASSETS.fetch(req);
  },
  async api(req, env, url) {
    const path = url.pathname;
    try {
      if (path === '/api/pets/sync' && req.method === 'POST') {
        const user = await userOf(env, bearer(req));
        if (!user) return json({error: 'Chưa đăng nhập'}, 401);
        return json(await syncPets(env, user, await req.json()));
      }
      if (path === '/api/pets' && req.method === 'GET') {
        const user = await userOf(env, bearer(req));
        if (!user) return json({error: 'Chưa đăng nhập'}, 401);
        return json(await store(env).pets(user.id));
      }
      const m = path.match(/^\/api\/room\/(\d{6})$/);
      if (m) {
        if (req.headers.get('upgrade') !== 'websocket') return json({error: 'Cần WebSocket'}, 426);
        const o = req.headers.get('origin');
        if (o && ORIGINS.indexOf(o) < 0 && o !== url.origin) return json({error: 'Tên miền không được phép'}, 403);
        return env.ARENA_ROOM.get(env.ARENA_ROOM.idFromName(m[1])).fetch(req);
      }
      return json({error: 'Không có'}, 404);
    } catch (e) {
      return json({error: String(e && e.message || e)}, 500);
    }
  }
};

/* ---------- Phòng đấu: trọng tài chạy trận ---------- */
const PICK_MS = 14000;   /* quá giờ chọn chiêu (máy khách tự chọn sau 8 giây; đây là dự phòng khi rớt mạng) */
export class ArenaRoom {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.seats = [null, null]; this.mode = 'dd'; this.match = null; this.timer = 0; }
  async fetch(req) {
    const pair = new WebSocketPair(), client = pair[0], ws = pair[1];
    ws.accept();
    const code = new URL(req.url).pathname.split('/').pop();
    ws.addEventListener('message', (ev) => { this.onMsg(ws, ev.data, code).catch((e) => this.send(ws, {t: 'err', msg: String(e && e.message || e)})); });
    ws.addEventListener('close', () => this.onClose(ws));
    ws.addEventListener('error', () => this.onClose(ws));
    return new Response(null, {status: 101, webSocket: client});
  }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch (e) {} }
  each(fn) { this.seats.forEach((p, i) => { if (p && p.ws) fn(p, i); }); }
  seatOf(ws) { return this.seats.findIndex((p) => p && p.ws === ws); }
  room() {
    const players = this.seats.map((p, i) => p ? {seat: i, name: p.name, ready: !!p.ready, online: !!p.ws} : null);
    this.each((p, i) => this.send(p.ws, {t: 'room', seat: i, mode: this.mode, players, playing: !!this.match}));
  }
  onClose(ws) {
    const i = this.seatOf(ws); if (i < 0) return;
    this.seats[i].ws = null;
    if (!this.match) this.seats[i] = null;
    this.room();
  }
  async onMsg(ws, data, code) {
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    let seat = this.seatOf(ws);
    if (m.t === 'hello') {
      const user = await userOf(this.env, m.token);
      if (!user) return this.send(ws, {t: 'err', msg: 'Đăng nhập không hợp lệ'});
      let i = this.seats.findIndex((p) => p && p.uid === user.id);          /* vào lại phòng */
      if (i < 0) i = this.seats.findIndex((p) => !p);
      if (i < 0) return this.send(ws, {t: 'err', msg: 'Phòng đã đủ 2 người'});
      const old = this.seats[i];
      this.seats[i] = Object.assign(old || {}, {ws, uid: user.id, name: String(m.name || 'Người chơi').slice(0, 16)});
      this.code = code;
      return this.room();
    }
    if (seat < 0) return this.send(ws, {t: 'err', msg: 'Chưa chào phòng'});
    const me = this.seats[seat];
    if (m.t === 'mode') {
      if (seat !== 0 || this.match) return;
      if (['dd', 'td', 'nh'].indexOf(m.mode) < 0) return;
      this.mode = m.mode; this.seats.forEach((p) => { if (p) p.ready = null; });
      return this.room();
    }
    if (m.t === 'ready') {
      if (this.match) return this.send(ws, {t: 'err', msg: 'Trận đang diễn ra'});
      if (m.mode !== this.mode) return this.send(ws, {t: 'err', msg: 'Chủ phòng đã đổi chế độ, kiểm tra lại đội'});
      const ledger = {};
      (await store(this.env).pets(me.uid)).forEach((r) => { ledger[r.pet_uid] = r; });
      const req = Array.isArray(m.pets) ? m.pets.slice(0, 5) : [];
      const team = [];
      for (const x of req) {
        const r = ledger[x && x.uid];
        if (!r) return this.send(ws, {t: 'err', msg: 'Linh thú "' + (x && x.uid) + '" chưa có trong sổ. Ghi sổ trước.'});
        if (this.env.DEV_FAKE !== '1' && r.pet_uid.startsWith('sample-')) return this.send(ws, {t: 'err', msg: 'Linh thú mẫu không được đấu thật'});
        if ((r.suspect || 0) >= 3) return this.send(ws, {t: 'err', msg: (r.name || r.pet_uid) + ' bị khóa đấu vì chỉ số bất thường'});
        team.push({uid: r.pet_uid, name: r.name, el: r.el, lv: r.lv, st: r.stats, skills: cleanSkills(r.el, x.skills)});
      }
      const why = checkTeam(this.mode, team);
      if (why) return this.send(ws, {t: 'err', msg: why});
      const eye = Number.isInteger(m.eye) && m.eye >= 0 && m.eye < 5 ? m.eye : 0;
      me.ready = {name: me.name, team, eye, manual: this.mode === 'dd' && !!m.manual};
      this.room();
      if (this.seats[0] && this.seats[1] && this.seats[0].ready && this.seats[1].ready) this.start();
      return;
    }
    if (m.t === 'choice') {
      const st = this.match && this.match.st;
      if (!st || !st.wait || st.wait.side !== seat) return;
      E.run(st, m.id || undefined);
      return this.push();
    }
  }
  start() {
    const a = this.seats[0].ready, b = this.seats[1].ready;
    const seed = crypto.getRandomValues(new Uint32Array(1))[0] % 999983 + 1;
    const pub = (r) => ({name: r.name, eye: r.eye, team: r.team.map((p) => ({name: p.name, el: p.el, lv: p.lv, skills: p.skills, st: p.st}))});
    const base = {t: 'start', mode: this.mode, a: pub(a), b: pub(b)};
    this.match = {seed, mode: this.mode};
    if (this.mode === 'dd') {
      const st = E.start(a.team, b.team, {seed, log: true, manual: [a.manual, b.manual]});
      this.match.st = st; this.match.sent = 0; this.match.seq = 0;
      E.run(st);
      this.each((p, i) => this.send(p.ws, Object.assign({seat: i, max: [st.teams[0][0].maxHp, st.teams[1][0].maxHp]}, base)));
      this.push();
    } else if (this.mode === 'td') {
      const duels = [], w = [0, 0];
      for (let k = 0; k < 3 && w[0] < 2 && w[1] < 2; k++) {
        const r = E.battle([a.team[k]], [b.team[k]], {seed: seed * 31 + k, log: true});
        w[r.win]++; duels.push({log: r.log, win: r.win, max: [r.teams[0][0].maxHp, r.teams[1][0].maxHp]});
      }
      this.each((p, i) => this.send(p.ws, Object.assign({seat: i, duels}, base)));
      this.finish(w[0] > w[1] ? 0 : 1);
    } else {
      const r = E.battle(a.team, b.team, {mode5: true, eyes: [a.eye, b.eye], seed, log: true});
      this.each((p, i) => this.send(p.ws, Object.assign({seat: i, log: r.log, win: r.win}, base)));
      this.finish(r.win);
    }
  }
  push() {
    const mt = this.match, st = mt && mt.st; if (!st) return;
    const evs = st.log.slice(mt.sent); mt.sent = st.log.length;
    const w = st.wait ? {side: st.wait.side, el: st.wait.u.el, choices: st.wait.choices} : null;
    this.each((p) => this.send(p.ws, {t: 'chunk', seq: ++mt.seq, evs, wait: w, done: st.done, win: st.win}));
    clearTimeout(this.timer);
    if (st.done) return this.finish(st.win);
    if (w) this.timer = setTimeout(() => { if (st.wait) { E.run(st); this.push(); } }, PICK_MS);
  }
  finish(win) {
    const a = this.seats[0], b = this.seats[1], mt = this.match;
    store(this.env).match({mode: mt.mode, room: this.code || null, p1: a && a.uid, p2: b && b.uid, winner: (win === 0 ? a : b) && (win === 0 ? a : b).uid, seed: mt.seed,
      summary: {a: a && a.ready && a.ready.team.map((p) => p.uid), b: b && b.ready && b.ready.team.map((p) => p.uid)}}).catch(() => {});
    this.match = null;
    this.seats.forEach((p, i) => { if (p) { p.ready = null; if (!p.ws) this.seats[i] = null; } });
    this.room();
  }
}
