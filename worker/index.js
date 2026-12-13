/* ★ Máy chủ trọng tài Đấu trường (Cloudflare Worker)
   - POST /api/pets/sync   ghi sổ linh thú (đã kiểm luật + giới hạn tăng trưởng)
   - GET  /api/pets        đọc sổ linh thú của mình
   - GET  /api/room/<mã>   WebSocket vào phòng đấu (Durable Object ArenaRoom)
   - GET  /api/zone/<ô>    WebSocket khu vực ~1km: đếm người, thả yêu thú siêu cấp (Durable Object Zone)
   - GET/POST /api/save    lưu tiến trình người chơi theo tài khoản (Durable Object SaveVault, mỗi người 1 két)
   Trận đấu chỉ dùng chỉ số trong sổ, do máy chủ tự tính; máy khách chỉ gửi mã linh thú,
   bộ chiêu, mắt trận và lựa chọn chiêu khi đấu tay.
   Biến môi trường: SUPABASE_URL, SUPABASE_ANON_KEY (vars) · SUPABASE_SERVICE_KEY (secret)
   DEV_FAKE = "1" để thử ở máy (wrangler dev): mã đăng nhập dạng "dev:<tên>", sổ lưu trong Durable Object. */
import E from '../sim/arena-engine.js';
import S from '../js/skills.js';
import {checkPet, checkGrowth, checkNew, cleanSkills, checkTeam} from './rules.js';
/* ★ Lọc chuỗi do người chơi đặt (tên người, tên linh thú) trước khi lưu / gửi cho người khác: bỏ < > & " để không chèn được mã */
const clean = (s, n) => String(s == null ? '' : s).replace(/[<>&"'`]/g, '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, n || 16);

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
function serviceHeaders(env) {
  const key = (env.SUPABASE_SERVICE_KEY || '').trim();
  if (!key) throw new Error('Máy chủ chưa có khóa SUPABASE_SERVICE_KEY (Cloudflare → Settings → Variables, kiểu Secret)');
  /* Khóa kiểu mới sb_secret_… chỉ gửi qua apikey; khóa kiểu cũ (JWT service_role) gửi cả Authorization */
  const H = {apikey: key, 'content-type': 'application/json'};
  if (!key.startsWith('sb_')) H.Authorization = 'Bearer ' + key;
  else if (key.startsWith('sb_publishable_')) throw new Error('SUPABASE_SERVICE_KEY đang là khóa publishable — cần khóa secret (sb_secret_…) hoặc service_role');
  return H;
}
function supaStore(env) {
  const H = serviceHeaders(env);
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
    const p = {uid: String(raw.uid || '').slice(0, 64), name: clean(raw.name, 40) || 'Linh thú', el: raw.el, rarity: raw.rarity, lv: raw.lv,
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

/* ---------- Xóa tài khoản: két save + sổ linh thú + user Supabase Auth ---------- */
async function deleteAccount(env, user) {
  const H = serviceHeaders(env);
  const rest = env.SUPABASE_URL + '/rest/v1/';
  for (const table of ['pet_ledger', 'pet_flags']) {
    const r = await fetch(rest + table + '?user_id=eq.' + encodeURIComponent(user.id), {method: 'DELETE', headers: H});
    if (!r.ok && r.status !== 404) throw new Error('Xóa dữ liệu ' + table + ' lỗi ' + r.status);
  }
  const stub = env.SAVE_VAULT.get(env.SAVE_VAULT.idFromName(user.id));
  await stub.fetch('https://vault/wipe?uid=' + encodeURIComponent(user.id), {method: 'POST'});
  const r = await fetch(env.SUPABASE_URL + '/auth/v1/admin/users/' + encodeURIComponent(user.id), {method: 'DELETE', headers: H});
  if (!r.ok) throw new Error('Xóa tài khoản đăng nhập lỗi ' + r.status + ': ' + (await r.text()).slice(0, 160));
  return {ok: true};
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
      if (path === '/api/save' && (req.method === 'GET' || req.method === 'POST')) {
        const user = await userOf(env, bearer(req));
        if (!user) return json({error: 'Chưa đăng nhập'}, 401);
        const stub = env.SAVE_VAULT.get(env.SAVE_VAULT.idFromName(user.id));
        return stub.fetch('https://vault/' + (req.method === 'GET' ? 'get' : 'put') + '?uid=' + encodeURIComponent(user.id),
          req.method === 'GET' ? undefined : {method: 'POST', body: await req.text()});
      }
      if (path === '/api/account/delete' && req.method === 'POST') {
        const user = await userOf(env, bearer(req));
        if (!user) return json({error: 'Chưa đăng nhập'}, 401);
        return json(await deleteAccount(env, user));
      }
      const z = path.match(/^\/api\/zone\/(c-?\d{1,5}_-?\d{1,5})$/);
      if (z) {
        if (req.headers.get('upgrade') !== 'websocket') return json({error: 'Cần WebSocket'}, 426);
        const o = req.headers.get('origin');
        if (o && ORIGINS.indexOf(o) < 0 && o !== url.origin) return json({error: 'Tên miền không được phép'}, 403);
        return env.ZONE.get(env.ZONE.idFromName(z[1])).fetch(req);
      }
      const m = path.match(/^\/api\/room\/(m?\d{6})$/);
      if (m || path === '/api/lobby') {
        if (req.headers.get('upgrade') !== 'websocket') return json({error: 'Cần WebSocket'}, 426);
        const o = req.headers.get('origin');
        if (o && ORIGINS.indexOf(o) < 0 && o !== url.origin) return json({error: 'Tên miền không được phép'}, 403);
        if (!m) return env.LOBBY.get(env.LOBBY.idFromName('main')).fetch(req);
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
    const url = new URL(req.url);
    if (url.pathname === '/setup' && req.method === 'POST') {
      /* sảnh ghép xong: giữ sẵn đội của 2 người, chỉ 2 người này được vào */
      const b = await req.json();
      this.pre = {mode: b.mode, players: b.players.map((p, i) => Object.assign({seat: i}, p))};
      this.mode = b.mode;
      await this.ctx.storage.put('pre', this.pre);
      clearTimeout(this.noshow);
      this.noshow = setTimeout(() => { if (!this.match && this.pre && !this.done) { this.each((p) => this.send(p.ws, {t: 'err', msg: 'Đối thủ không vào phòng đấu. Trận bị hủy.', end: true})); this.closeRoom(); } }, 120000);
      return json({ok: true});
    }
    const pair = new WebSocketPair(), client = pair[0], ws = pair[1];
    ws.accept();
    const code = url.pathname.split('/').pop();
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
    const seat = this.seatOf(ws);
    if (m.t === 'hello') {
      const user = await userOf(this.env, m.token);
      if (!user) return this.send(ws, {t: 'err', msg: 'Đăng nhập không hợp lệ'});
      if (code.charAt(0) === 'm') {
        if (!this.pre) this.pre = await this.ctx.storage.get('pre');
        if (!this.pre || this.done) return this.send(ws, {t: 'err', msg: 'Phòng đấu đã kết thúc', end: true});
        const pp = this.pre.players.find((p) => p.uid === user.id);
        if (!pp) return this.send(ws, {t: 'err', msg: 'Bạn không ở trong trận này', end: true});
        this.mode = this.pre.mode; this.code = code;
        this.seats[pp.seat] = Object.assign(this.seats[pp.seat] || {}, {ws, uid: user.id, name: pp.name});
        return this.room();
      }
      let i = this.seats.findIndex((p) => p && p.uid === user.id);          /* vào lại phòng */
      if (i < 0) i = this.seats.findIndex((p) => !p);
      if (i < 0) return this.send(ws, {t: 'err', msg: 'Phòng đã đủ 2 người'});
      const old = this.seats[i];
      this.seats[i] = Object.assign(old || {}, {ws, uid: user.id, name: clean(m.name) || 'Người chơi'});
      this.code = code;
      return this.room();
    }
    if (seat < 0) return this.send(ws, {t: 'err', msg: 'Chưa chào phòng'});
    const me = this.seats[seat];
    if (m.t === 'mode') {
      if (seat !== 0 || this.match || this.pre) return;
      if (['dd', 'td', 'nh'].indexOf(m.mode) < 0) return;
      this.mode = m.mode; this.seats.forEach((p) => { if (p) p.ready = null; });
      return this.room();
    }
    if (m.t === 'ready') {
      if (this.match || this.done) return this.send(ws, {t: 'err', msg: 'Trận đang diễn ra'});
      if (this.pre) { const pp = this.pre.players[seat]; m = {mode: this.pre.mode, pets: pp.pets, eye: pp.eye, manual: pp.manual}; }
      if (m.mode !== this.mode) return this.send(ws, {t: 'err', msg: 'Chủ phòng đã đổi chế độ, kiểm tra lại đội'});
      const lt = await loadTeam(this.env, me.uid, this.mode, m.pets);
      if (lt.err) return this.send(ws, {t: 'err', msg: lt.err});
      const team = lt.team;
      const eye = Number.isInteger(m.eye) && m.eye >= 0 && m.eye < 5 ? m.eye : 0;
      me.ready = {name: me.name, team, eye, manual: this.mode === 'dd' && !!m.manual};
      this.room();
      if (this.seats[0] && this.seats[1] && this.seats[0].ready && this.seats[1].ready) this.start();
      return;
    }
    if (m.t === 'look') {
      /* ★ ảnh linh thú thật: chuyển cho đối thủ (tối đa 5 ảnh, mỗi ảnh < 20KB) */
      const imgs = {}; let n = 0;
      for (const k in (m.imgs || {})) {
        const u = m.imgs[k];
        if (n < 5 && typeof u === 'string' && u.length < 20000 && /^data:image\/(webp|png|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(u)) { imgs[String(k).slice(0, 64)] = u; n++; }
      }
      me.look = imgs;
      const op = this.seats[1 - seat];
      if (op && op.ws) this.send(op.ws, {t: 'look', imgs});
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
    const pub = (r) => ({name: clean(r.name), eye: r.eye, team: r.team.map((p) => ({uid: p.uid, name: clean(p.name, 40), el: p.el, lv: p.lv, skills: p.skills, st: p.st}))});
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
  closeRoom() {
    this.done = true; clearTimeout(this.noshow);
    this.ctx.storage.delete('pre').catch(() => {});
  }
  finish(win) {
    const a = this.seats[0], b = this.seats[1], mt = this.match;
    const wn = win === 0 ? a : b;
    if (this.pre && wn) {
      this.closeRoom();
      this.env.LOBBY.get(this.env.LOBBY.idFromName('main')).fetch('https://lobby/news', {method: 'POST',
        body: JSON.stringify({text: '🏆 Chúc mừng người chơi ' + wn.name + ' chiến thắng ở ' + MODE_NAME[mt.mode] + '!'})}).catch(() => {});
    }
    store(this.env).match({mode: mt.mode, room: this.code || null, p1: a && a.uid, p2: b && b.uid, winner: (win === 0 ? a : b) && (win === 0 ? a : b).uid, seed: mt.seed,
      summary: {a: a && a.ready && a.ready.team.map((p) => p.uid), b: b && b.ready && b.ready.team.map((p) => p.uid)}}).catch(() => {});
    this.match = null;
    this.seats.forEach((p, i) => { if (p) { p.ready = null; if (!p.ws) this.seats[i] = null; } });
    this.room();
  }
}

/* ---------- Đội: đọc sổ, kiểm luật (dùng chung cho sảnh và phòng đấu) ---------- */
async function loadTeam(env, uid, mode, pets) {
  const ledger = {};
  (await store(env).pets(uid)).forEach((r) => { ledger[r.pet_uid] = r; });
  const req = Array.isArray(pets) ? pets.slice(0, 5) : [];
  const team = [];
  for (const x of req) {
    const r = ledger[x && x.uid];
    if (!r) return {err: 'Linh thú chưa có trong sổ trọng tài. Vào lại Đấu trường từ game.'};
    if (env.DEV_FAKE !== '1' && r.pet_uid.startsWith('sample-')) return {err: 'Linh thú mẫu không được đấu thật'};
    if ((r.suspect || 0) >= 3) return {err: (clean(r.name, 40) || 'Linh thú') + ' bị khóa đấu vì chỉ số bất thường'};
    team.push({uid: r.pet_uid, name: clean(r.name, 40), el: r.el, lv: r.lv, st: r.stats, skills: cleanSkills(r.el, x.skills)});
  }
  const why = checkTeam(mode, team);
  if (why) return {err: why};
  return {team, lv: Math.round(team.reduce((s, p) => s + p.lv, 0) / team.length)};
}

/* ---------- Sảnh Đấu trường (1 Durable Object chung) ----------
   - Danh sách phòng chờ công khai theo chế độ (dd / td / nh; Đơn Đấu tách đấu tay và tự động)
   - Vào đấu luôn: ghép ngẫu nhiên với phòng chờ chênh ≤ 10 cấp, không có thì tự vào danh sách chờ
   - Phòng riêng: mã 6 số, không hiện trong danh sách
   - Khi có đối thủ: báo chủ phòng chờ xác nhận (dù đang ở màn săn yêu), xác nhận xong mới tạo phòng đấu
   - Tin chạy: thắng trận, mắt đẹp, linh thú cao cấp */
const MODE_NAME = {dd: 'đấu trường 1 vs 1', td: 'đấu trường Tam đấu', nh: 'đấu trường Ngũ hành 5 vs 5'};
const CONFIRM_MS = 25000, LV_GAP = 10;
const RAR_NAME = {rare: 'Hiếm', legendary: 'Huyền thoại'};
const EYE_NAME = ['', '', '', 'Mắt Hiếm', 'Mắt Huyền Thoại', 'Mắt Thần'];
export class Lobby {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env;
    this.socks = new Map();      /* ws → {uid, name} */
    this.entries = new Map();    /* uid → phòng chờ */
    this.pending = new Map();    /* mid → cặp đang chờ xác nhận */
    this.news = []; this.newsAt = new Map();
  }
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/news' && req.method === 'POST') { this.addNews((await req.json()).text); return json({ok: true}); }
    const pair = new WebSocketPair(), client = pair[0], ws = pair[1];
    ws.accept();
    ws.addEventListener('message', (ev) => { this.onMsg(ws, ev.data).catch((e) => this.send(ws, {t: 'err', msg: String(e && e.message || e)})); });
    ws.addEventListener('close', () => this.onClose(ws));
    ws.addEventListener('error', () => this.onClose(ws));
    return new Response(null, {status: 101, webSocket: client});
  }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch (e) {} }
  toUser(uid, o) { let n = 0; for (const [ws, s] of this.socks) if (s.uid === uid) { this.send(ws, o); n++; } return n; }
  online(uid) { for (const s of this.socks.values()) if (s.uid === uid) return true; return false; }
  pub(e) { return {id: e.id, name: e.name, lv: e.lv, manual: e.manual, els: e.team.map((p) => p.el), at: e.at}; }
  lists() {
    const L = {dd: [], td: [], nh: []};
    for (const e of this.entries.values()) if (!e.priv && !e.busy && this.online(e.uid)) L[e.mode].push(this.pub(e));
    return L;
  }
  mine(uid) { const e = this.entries.get(uid); return e ? Object.assign(this.pub(e), {mode: e.mode, priv: e.priv, code: e.code, busy: !!e.busy}) : null; }
  sync() {
    const L = this.lists();
    for (const [ws, s] of this.socks) if (s.uid) this.send(ws, {t: 'lists', lists: L, mine: this.mine(s.uid)});
  }
  addNews(text) {
    text = String(text || '').slice(0, 160); if (!text) return;
    const item = {text, at: Date.now()};
    this.news.push(item); if (this.news.length > 30) this.news.shift();
    for (const ws of this.socks.keys()) this.send(ws, {t: 'news', items: [item]});
  }
  onClose(ws) {
    const s = this.socks.get(ws); this.socks.delete(ws);
    if (s && s.uid && !this.online(s.uid)) {
      /* rời hẳn (đóng game): bỏ phòng chờ sau 60 giây nếu không quay lại */
      setTimeout(() => { if (!this.online(s.uid)) { const e = this.entries.get(s.uid); if (e && !e.busy) { this.entries.delete(s.uid); this.sync(); } } }, 60000);
    }
    this.sync();
  }
  async teamOf(s, m) {
    const mode = m.mode;
    if (!MODE_NAME[mode]) return {err: 'Chế độ không hợp lệ'};
    const r = await loadTeam(this.env, s.uid, mode, m.pets);
    if (r.err) return r;
    return {mode, team: r.team, lv: r.lv, pets: m.pets, eye: Number.isInteger(m.eye) && m.eye >= 0 && m.eye < 5 ? m.eye : 0, manual: mode === 'dd' && !!m.manual};
  }
  async onMsg(ws, data) {
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    let s = this.socks.get(ws);
    if (m.t === 'hello') {
      const user = await userOf(this.env, m.token);
      if (!user) return this.send(ws, {t: 'err', msg: 'Đăng nhập không hợp lệ'});
      s = {uid: user.id, name: clean(m.name) || 'Người chơi'};
      this.socks.set(ws, s);
      const e = this.entries.get(s.uid); if (e) e.name = s.name;
      this.send(ws, {t: 'hi', news: this.news.slice(-6)});
      for (const p of this.pending.values()) if (p.a.uid === s.uid && !p.ok) this.send(ws, this.foundMsg(p, true));
      return this.sync();
    }
    if (!s) return;
    if (m.t === 'news') {
      const last = this.newsAt.get(s.uid) || 0; if (Date.now() - last < 20000) return;
      this.newsAt.set(s.uid, Date.now());
      const pet = clean(m.pet, 24);
      if (m.kind === 'eye' && EYE_NAME[m.tier]) this.addNews('🎉 Chúc mừng người chơi ' + s.name + ' nhận được ' + EYE_NAME[m.tier] + (pet ? ' cho ' + pet : '') + '!');
      if (m.kind === 'pet' && RAR_NAME[m.rarity]) this.addNews('🎉 Chúc mừng người chơi ' + s.name + ' mở được linh thú cao cấp ' + RAR_NAME[m.rarity] + (pet ? ' ' + pet : '') + '!');
      return;
    }
    if (m.t === 'cancel') {
      const e = this.entries.get(s.uid);
      if (e && !e.busy) this.entries.delete(s.uid);
      return this.sync();
    }
    if (m.t === 'post' || m.t === 'quick') {
      if (this.busyUser(s.uid)) return this.send(ws, {t: 'err', msg: 'Bạn đang có trận chờ xác nhận'});
      const t = await this.teamOf(s, m);
      if (t.err) return this.send(ws, {t: 'err', msg: t.err});
      this.entries.delete(s.uid);
      if (m.t === 'quick') {
        const cands = [...this.entries.values()].filter((e) => !e.priv && !e.busy && e.mode === t.mode && e.manual === t.manual && Math.abs(e.lv - t.lv) <= LV_GAP && this.online(e.uid));
        if (cands.length) return this.match(cands[Math.floor(Math.random() * cands.length)], s, t);
      }
      const priv = m.t === 'post' && !!m.priv;
      let code = null;
      if (priv) do { code = String(100000 + Math.floor(Math.random() * 900000)); } while ([...this.entries.values()].some((e) => e.code === code));
      this.entries.set(s.uid, Object.assign({id: crypto.randomUUID().slice(0, 8), uid: s.uid, name: s.name, priv, code, at: Date.now(), quick: m.t === 'quick'}, t));
      if (m.t === 'quick') this.send(ws, {t: 'info', msg: 'Chưa có đối thủ hợp cấp (±' + LV_GAP + '). Bạn đã vào danh sách chờ.'});
      return this.sync();
    }
    if (m.t === 'join' || m.t === 'code') {
      if (this.busyUser(s.uid)) return this.send(ws, {t: 'err', msg: 'Bạn đang có trận chờ xác nhận'});
      const e = [...this.entries.values()].find((x) => m.t === 'join' ? x.id === m.id && !x.priv : x.code && x.code === String(m.code || '').trim());
      if (!e || e.busy) return this.send(ws, {t: 'err', msg: m.t === 'code' ? 'Không có phòng riêng mã này' : 'Phòng này không còn chờ'});
      if (e.uid === s.uid) return this.send(ws, {t: 'err', msg: 'Đây là phòng của bạn'});
      if (!this.online(e.uid)) return this.send(ws, {t: 'err', msg: 'Chủ phòng đang ngoại tuyến'});
      const t = await this.teamOf(s, Object.assign({}, m, {mode: e.mode, manual: e.manual}));
      if (t.err) return this.send(ws, {t: 'err', msg: t.err});
      this.entries.delete(s.uid);
      return this.match(e, s, t);
    }
    if (m.t === 'confirm') {
      const p = this.pending.get(m.mid);
      if (!p || p.a.uid !== s.uid) return;
      if (!m.ok) return this.drop(p, 'declined');
      p.ok = true;
      return this.launch(p);
    }
  }
  busyUser(uid) { for (const p of this.pending.values()) if (p.a.uid === uid || p.b.uid === uid) return true; return false; }
  foundMsg(p, owner) {
    const opp = owner ? p.b : p.a;
    return {t: 'found', mid: p.mid, mode: p.mode, manual: p.a.manual, opp: {name: opp.name, lv: opp.lv}, confirm: owner, left: Math.max(0, p.deadline - Date.now())};
  }
  match(e, s, t) {
    e.busy = true;
    const p = {mid: crypto.randomUUID().slice(0, 8), mode: e.mode, deadline: Date.now() + CONFIRM_MS,
      a: {uid: e.uid, name: e.name, lv: e.lv, pets: e.pets, eye: e.eye, manual: e.manual},
      b: {uid: s.uid, name: s.name, lv: t.lv, pets: t.pets, eye: t.eye, manual: e.manual}};
    this.pending.set(p.mid, p);
    this.toUser(p.a.uid, this.foundMsg(p, true));
    this.toUser(p.b.uid, this.foundMsg(p, false));
    p.timer = setTimeout(() => this.drop(p, 'timeout'), CONFIRM_MS + 1500);
    this.sync();
  }
  drop(p, why) {
    if (!this.pending.has(p.mid)) return;
    clearTimeout(p.timer); this.pending.delete(p.mid);
    this.entries.delete(p.a.uid);
    const msg = why === 'declined' ? p.a.name + ' từ chối trận.' : p.a.name + ' không xác nhận kịp.';
    this.toUser(p.b.uid, {t: 'cancelled', msg: msg + ' Hãy chọn phòng khác hoặc Vào đấu luôn.'});
    this.toUser(p.a.uid, {t: 'cancelled', msg: why === 'declined' ? 'Đã từ chối trận. Phòng chờ của bạn đã hủy.' : 'Quá giờ xác nhận. Phòng chờ của bạn đã hủy.'});
    this.sync();
  }
  async launch(p) {
    clearTimeout(p.timer); this.pending.delete(p.mid); this.entries.delete(p.a.uid);
    let room;
    do { room = String(100000 + Math.floor(Math.random() * 900000)); } while (false);
    const stub = this.env.ARENA_ROOM.get(this.env.ARENA_ROOM.idFromName('m' + room));
    await stub.fetch('https://room/setup', {method: 'POST', body: JSON.stringify({mode: p.mode, players: [p.a, p.b]})});
    const go = (me, opp) => ({t: 'go', room: 'm' + room, mode: p.mode, opp: opp.name, manual: p.a.manual});
    this.toUser(p.a.uid, go(p.a, p.b)); this.toUser(p.b.uid, go(p.b, p.a));
    this.sync();
  }
}

/* ---------- ★ Khu vực & Yêu thú siêu cấp (đợt 1) ----------
   Mỗi ô bản đồ ~1km (0,01° vĩ/kinh độ) là 1 Durable Object "Zone". Máy khách chỉ gửi mã ô,
   không gửi toạ độ. Người đang dò yêu trong ô được đếm; đủ BOSS_MIN người thì thả yêu thú
   siêu cấp, báo live cho mọi người trong ô. Boss chờ BOSS_WAIT_MS cho mọi người kéo đến,
   hết giờ thì bỏ đi, ô nghỉ BOSS_COOL_MS rồi mới thả con mới.
   Cấp boss = trung bình cấp linh thú cao nhất (theo sổ trọng tài) của người trong ô. */
const ZONE_ELS = ['KIM', 'MOC', 'THUY', 'HOA', 'THO'], ZONE_EL_NAME = {KIM: 'Kim', MOC: 'Mộc', THUY: 'Thủy', HOA: 'Hỏa', THO: 'Thổ'};
const BOSS_FIGHT_MS = 10 * 60000;   /* đợt 3: thời gian trận đánh boss */
const BOSS_WAIT_MS = 15 * 60000, BOSS_COOL_MS = 30 * 60000, ZONE_STALE_MS = 3 * 60000;
const BOSS_KIND = {
  KIM: {name: 'Bạch Kim Hổ Vương', icon: '🐅'}, MOC: {name: 'Thanh Mộc Xà Vương', icon: '🐍'},
  THUY: {name: 'Huyền Thủy Quy Vương', icon: '🐢'}, HOA: {name: 'Xích Hỏa Điểu Vương', icon: '🦅'},
  THO: {name: 'Hoàng Thổ Ngưu Vương', icon: '🐂'}
};
/* ★ 27 mẫu Yêu thú siêu cấp (thứ tự khớp js/bossmodels.js) */
const BOSS_KINDS = [null, 'Tam Đầu Lục Tý', 'Ngũ Đầu Thập Tý', 'Cửu Đầu Xà Vương', 'Thiên Nhãn Ma', 'Vạn Khẩu Quỷ', 'Cự Nhãn Titan',
  'Xà Thân Nhân Thủ', 'Trùng Thân Ma', 'Lục Dực Ma', 'Song Thân Quỷ', 'Phi Đầu Ma', 'Cự Tí Ma', 'Hung Diện Quỷ', 'Vạn Giác Ma',
  'Cốt Lung Quỷ', 'Nhục Cầu Ma', 'Chu Nhân Ma', 'Sa Đầu Quỷ', 'Hạt Vĩ Ma', 'Trường Tí Quỷ', 'Tam Thân Nhất Đầu', 'Tứ Diện Ma',
  'Diệm Thân Ma', 'Nham Ma Vương', 'Quỷ Thụ Ma', 'Cự Trùng Vương', 'Chương Ngư Ma'];
const BOSS_EL_VN = {KIM: 'Kim', MOC: 'Mộc', THUY: 'Thủy', HOA: 'Hỏa', THO: 'Thổ'};
export class Zone {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env;
    this.socks = new Map();     /* ws → {uid, name, lv, at} */
    this.boss = null; this.cool = 0; this.inside = new Set(); this.timer = 0;
    this.sweep = setInterval(() => this.cleanup(), 30000);
  }
  async fetch(req) {
    const pair = new WebSocketPair(), client = pair[0], ws = pair[1];
    ws.accept();
    ws.addEventListener('message', (ev) => { this.onMsg(ws, ev.data).catch((e) => this.send(ws, {t: 'err', msg: String(e && e.message || e)})); });
    ws.addEventListener('close', () => this.onClose(ws));
    ws.addEventListener('error', () => this.onClose(ws));
    return new Response(null, {status: 101, webSocket: client});
  }
  min() { const n = parseInt(this.env.BOSS_MIN, 10); return n > 0 ? n : 5; }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch (e) {} }
  users() { const m = new Map(); for (const s of this.socks.values()) if (s.uid) m.set(s.uid, s); return m; }
  /* ★ đợt 2: trận Ngũ Tinh — mỗi cánh sao là 1 hệ, giữ 1 linh thú đúng hệ (theo sổ trọng tài) */
  pubBoss(uid) {
    const b = this.boss; if (!b) return null;
    const slots = {};
    for (const el of ZONE_ELS) {
      const x = b.slots[el];
      slots[el] = x ? {name: clean(x.name), pet: clean(x.pet.name, 40), lv: x.pet.lv, rarity: x.pet.rarity, petUid: x.uid === uid ? x.pet.uid : undefined, extra: !!x.extra, you: x.uid === uid} : null;
    }
    return {id: b.id, el: b.el, kind: b.kind, name: b.name, icon: b.icon, lv: b.lv, left: Math.max(0, b.until - Date.now()), inside: this.inside.size, need: 5, slots, awake: !!b.awake};
  }
  state() {
    const u = this.users();
    for (const [ws, s] of this.socks) if (s.uid) this.send(ws, {t: 'zone', n: u.size, min: this.min(), boss: this.pubBoss(s.uid), me: !!(this.boss && this.inside.has(s.uid))});
  }
  mySlots(uid) { return this.boss ? ZONE_ELS.filter((el) => this.boss.slots[el] && this.boss.slots[el].uid === uid) : []; }
  freeSlots(uid) {
    if (!this.boss || this.boss.awake) return;
    for (const el of this.mySlots(uid)) this.boss.slots[el] = null;
  }
  toUser(uid, o) { for (const [ws, s] of this.socks) if (s.uid === uid) this.send(ws, o); }
  onClose(ws) {
    const s = this.socks.get(ws); this.socks.delete(ws);
    if (s && s.uid && !this.users().has(s.uid)) { this.inside.delete(s.uid); this.freeSlots(s.uid); }
    this.state();
  }
  async seat(s, m) {
    const b = this.boss, el = m.slot;
    if (!b || m.id !== b.id) return {err: 'Yêu thú siêu cấp đã rời đi'};
    if (b.awake) return {err: 'Trận Ngũ Tinh đã khởi động'};
    if (ZONE_ELS.indexOf(el) < 0) return {err: 'Cánh sao không hợp lệ'};
    const mine = this.mySlots(s.uid), cur = b.slots[el];
    if (cur && cur.uid !== s.uid) {
      /* cánh đang được giữ "tạm" (người giữ 2 cánh) → người chưa có cánh được nhận lại */
      if (!(cur.extra && !mine.length)) return {err: 'Cánh ' + ZONE_EL_NAME[el] + ' đã có ' + cur.name + ' giữ'};
    }
    let extra = false;
    if (!cur || cur.uid !== s.uid) {
      if (mine.length >= 2) return {err: 'Mỗi Thiên sư giữ tối đa 2 cánh sao'};
      if (mine.length === 1) {
        if (this.inside.size >= 5) return {err: 'Đã đủ 5 Thiên sư, mỗi người chỉ giữ 1 cánh'};
        extra = true;
      }
    } else extra = cur.extra;
    let row = null;
    if (s.uid.startsWith('bot-')) row = m.row;
    else {
      const rows = await store(this.env).pets(s.uid);
      row = rows.find((r) => r.pet_uid === String(m.pet && m.pet.uid || ''));
    }
    if (!row) return {err: 'Linh thú chưa có trong sổ trọng tài. Mở lại game để đồng bộ.'};
    if (this.env.DEV_FAKE !== '1' && String(row.pet_uid).startsWith('sample-')) return {err: 'Linh thú mẫu không được vào bí cảnh'};
    if ((row.suspect || 0) >= 3) return {err: (clean(row.name, 40) || 'Linh thú') + ' bị khóa vì chỉ số bất thường'};
    if (row.el !== el) return {err: 'Cánh ' + ZONE_EL_NAME[el] + ' cần linh thú hệ ' + ZONE_EL_NAME[el]};
    if (cur && cur.uid !== s.uid) this.toUser(cur.uid, {t: 'info', msg: s.name + ' đã nhận lại cánh ' + ZONE_EL_NAME[el] + ' bạn giữ tạm.'});
    b.slots[el] = {uid: s.uid, name: s.name, extra, at: Date.now(),
      pet: {uid: row.pet_uid, name: clean(row.name, 40), el: row.el, lv: row.lv, rarity: row.rarity || 'common', st: row.stats, skills: cleanSkills(row.el, m.pet && m.pet.skills)}};
    this.inside.add(s.uid);
    if (ZONE_ELS.every((e) => b.slots[e])) this.awake();
    return {ok: true};
  }
  awake() {
    const b = this.boss; b.awake = true;
    clearTimeout(this.timer);
    b.until = Date.now() + BOSS_FIGHT_MS;
    this.timer = setTimeout(() => this.bossGone('done'), BOSS_FIGHT_MS + 500);
    const who = [...new Set(ZONE_ELS.map((e) => b.slots[e].name))];
    for (const [ws, s] of this.socks) this.send(ws, {t: 'awake', boss: this.pubBoss(s.uid)});
    this.env.LOBBY && this.env.LOBBY.get(this.env.LOBBY.idFromName('main')).fetch('https://lobby/news', {method: 'POST',
      body: JSON.stringify({text: '🔯 ' + who.join(', ') + ' đã lập trận Ngũ Tinh — ' + b.icon + ' ' + b.name + ' Lv.' + b.lv + ' thức tỉnh!'})}).catch(() => {});
  }
  cleanup() {
    const now = Date.now();
    for (const [ws, s] of this.socks) if (now - s.at > ZONE_STALE_MS) { try { ws.close(1000, 'stale'); } catch (e) {} this.socks.delete(ws); }
    if (this.boss && now >= this.boss.until) this.bossGone('timeout');
    if (this.socks.size) this.state();
  }
  async topLv(uid, hint) {
    try {
      const rows = await store(this.env).pets(uid);
      const lv = rows.filter((r) => !String(r.pet_uid).startsWith('sample-')).reduce((m, r) => Math.max(m, r.lv || 1), 0);
      if (lv) return lv;
    } catch (e) {}
    return this.env.DEV_FAKE === '1' ? Math.max(1, Math.min(100, parseInt(hint, 10) || 1)) : 1;
  }
  trySpawn() {
    const now = Date.now(), u = this.users();
    if (this.boss || now < this.cool || u.size < this.min()) return;
    const lvs = [...u.values()].map((s) => s.lv || 1);
    const el = ['KIM', 'MOC', 'THUY', 'HOA', 'THO'][Math.floor(Math.random() * 5)];
    this.boss = Object.assign({id: crypto.randomUUID().slice(0, 8), el, slots: {KIM: null, MOC: null, THUY: null, HOA: null, THO: null}, lv: Math.round(lvs.reduce((a, b) => a + b, 0) / lvs.length), at: now, until: now + BOSS_WAIT_MS}, BOSS_KIND[el]);
    this.boss.kind = 1 + Math.floor(Math.random() * 27);
    this.boss.name = BOSS_KINDS[this.boss.kind] + ' · ' + BOSS_EL_VN[el];
    this.inside.clear();
    clearTimeout(this.timer); this.timer = setTimeout(() => this.bossGone('timeout'), BOSS_WAIT_MS + 500);
    for (const [ws, s] of this.socks) this.send(ws, {t: 'boss', boss: this.pubBoss(s.uid)});
  }
  bossGone(why) {
    if (!this.boss) return;
    const b = this.boss; this.boss = null; this.inside.clear(); this.cool = Date.now() + BOSS_COOL_MS; clearTimeout(this.timer);
    for (const ws of this.socks.keys()) this.send(ws, {t: 'bossgone', id: b.id, why, name: b.name});
    this.state();
  }
  async onMsg(ws, data) {
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    let s = this.socks.get(ws);
    if (m.t === 'hello') {
      const user = await userOf(this.env, m.token);
      if (!user) return this.send(ws, {t: 'err', msg: 'Đăng nhập không hợp lệ'});
      s = {uid: user.id, name: clean(m.name) || 'Thiên sư', lv: await this.topLv(user.id, m.lv), at: Date.now()};
      this.socks.set(ws, s);
      this.trySpawn();
      return this.state();
    }
    if (!s) return;
    s.at = Date.now();
    if (m.t === 'ping') { this.trySpawn(); return; }
    if (m.t === 'join') {
      if (!this.boss || m.id !== this.boss.id) return this.send(ws, {t: 'err', msg: 'Yêu thú siêu cấp đã rời đi'});
      this.inside.add(s.uid);
      return this.state();
    }
    if (m.t === 'leave') { this.inside.delete(s.uid); this.freeSlots(s.uid); return this.state(); }
    if (m.t === 'seat') {
      const r = await this.seat(s, m);
      if (r.err) return this.send(ws, {t: 'err', msg: r.err});
      return this.state();
    }
    if (m.t === 'unseat') {
      const b = this.boss;
      if (!b || b.awake || !b.slots[m.slot] || b.slots[m.slot].uid !== s.uid) return;
      b.slots[m.slot] = null;
      return this.state();
    }
    /* Thử ở máy: thêm người chơi ảo */
    if (m.t === 'bots' && this.env.DEV_FAKE === '1') {
      for (let i = 0; i < Math.min(10, m.n || 4); i++) {
        const fake = {send() {}, close() {}};
        this.socks.set(fake, {uid: 'bot-' + i, name: 'Thiên sư ảo ' + (i + 1), lv: 10 + i * 7, at: Date.now() + 3600000});
      }
      this.trySpawn();
      /* người chơi ảo tự giữ các cánh còn trống (trừ cánh m.skip để người thật thử) */
      if (this.boss && m.seat) {
        let i = 0;
        for (const el of ZONE_ELS) {
          if (this.boss.slots[el] || el === m.skip) continue;
          const bs = {uid: 'bot-' + i, name: 'Thiên sư ảo ' + (i + 1)}; i++;
          await this.seat(bs, {id: this.boss.id, slot: el, row: {pet_uid: 'sample-' + el, name: 'Linh thú ảo ' + ZONE_EL_NAME[el], el, lv: this.boss.lv, rarity: 'rare', stats: E.makePet(el, 60).st}});
        }
      }
      return this.state();
    }
  }
}


/* ---------- ★ v2.01: Két lưu tiến trình (mỗi tài khoản 1 Durable Object) ----------
   Giữ bản mới nhất + tối đa 6 bản dự phòng (mỗi bản cách nhau ≥ 6 giờ) để cứu khi lỡ ghi đè.
   Chặn ghi đè bản có linh thú bằng bản trắng (máy mới chưa tải về) trừ khi máy khách cố ý (force). */
const SAVE_MAX = 1800000, SAVE_BAK_N = 6, SAVE_BAK_GAP = 6 * 3600000, SAVE_MIN_GAP = 5000;
const savePets = (d) => (d && Array.isArray(d.collection) ? d.collection.length : 0);
export class SaveVault {
  constructor(ctx) { this.ctx = ctx; this.lastPut = 0; }
  async fetch(req) {
    const url = new URL(req.url), st = this.ctx.storage, uid = url.searchParams.get('uid') || '';
    if (url.pathname === '/get') {
      const cur = await st.get('cur');
      return json(cur ? {at: cur.at, rev: cur.rev, pets: cur.pets, data: cur.data} : {none: true});
    }
    if (url.pathname === '/wipe') { await st.deleteAll(); return json({ok: true}); }
    if (url.pathname === '/put') {
      const now = Date.now();
      if (now - this.lastPut < SAVE_MIN_GAP) return json({error: 'Lưu quá nhanh, thử lại sau'}, 429);
      let body; try { body = JSON.parse(await req.text()); } catch (e) { return json({error: 'Dữ liệu hỏng'}, 400); }
      const data = typeof body.data === 'string' ? body.data : '';
      if (!data || data.length > SAVE_MAX) return json({error: 'Dữ liệu quá lớn hoặc trống'}, 413);
      let d; try { d = JSON.parse(data); } catch (e) { return json({error: 'Dữ liệu hỏng'}, 400); }
      if (!d || typeof d !== 'object' || !d.user || d.user.id !== uid) return json({error: 'Dữ liệu không thuộc tài khoản này'}, 403);
      const cur = await st.get('cur'), pets = savePets(d);
      if (cur && cur.pets > 0 && pets === 0 && !body.force) return json({error: 'Bản trên máy chủ có linh thú, không ghi đè bằng bản trắng', keep: true, at: cur.at}, 409);
      if (cur) {
        /* mỗi bản dự phòng một khóa riêng (giới hạn 2MB mỗi khóa); 'baks' chỉ giữ danh sách mốc thời gian */
        const baks = (await st.get('baks')) || [];
        if (!baks.length || cur.at - baks[baks.length - 1] >= SAVE_BAK_GAP) {
          baks.push(cur.at); await st.put('bak:' + cur.at, cur);
          while (baks.length > SAVE_BAK_N) await st.delete('bak:' + baks.shift());
          await st.put('baks', baks);
        }
      }
      const at = Math.min(now, Number(body.at) || now), rev = (cur ? cur.rev : 0) + 1;
      await st.put('cur', {at, rev, pets, data, put: now});
      this.lastPut = now;
      return json({ok: true, at, rev});
    }
    return json({error: 'op'}, 400);
  }
}
