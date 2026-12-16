require('dotenv').config();
if (process.env.DEV_MODE === '1' || !process.env.DB_HOST || !process.env.DB_NAME) { console.log('No database config (or DEV_MODE=1): running from data.json'); return require('./dev-server') }
const path = require('path'), fs = require('fs');
const express = require('express'), session = require('express-session'), bcrypt = require('bcryptjs'), mysql = require('mysql2/promise');
const db = mysql.createPool({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT, dateStrings: true });
const app = express();
app.use(express.json());
app.use(session({ secret: process.env.SESSION_SECRET || 'change-me', resave: false, saveUninitialized: false, cookie: { httpOnly: true, sameSite: 'lax' } }));
const PUB = path.join(__dirname, 'public');
app.use(express.static(PUB));
const q = async (s, p = []) => (await db.query(s, p))[0];
const auth = (req, res, next) => req.session.uid ? next() : res.status(401).json({ error: 'login' });
const wrap = f => (req, res) => f(req, res).catch(e => { console.error(e); res.status(500).json({ error: 'server' }) });
const me = async id => (await q('SELECT id,email,first_name,last_name,display_name,avatar_url,main_color,accent_color,theme_mode,receive_messages,notifications FROM users WHERE id=?', [id]))[0];
const HEX = /^#[0-9A-Fa-f]{6}$/;

app.post('/api/login', wrap(async (req, res) => {
  const [u] = await q('SELECT id,password_hash FROM users WHERE email=?', [req.body.email]);
  if (!u || !(await bcrypt.compare(req.body.password || '', u.password_hash))) return res.status(401).json({ error: 'bad' });
  req.session.uid = u.id; res.json(await me(u.id));
}));
app.post('/api/logout', (req, res) => req.session.destroy(() => res.json({ ok: true })));
app.get('/api/me', auth, wrap(async (req, res) => res.json(await me(req.session.uid))));
app.patch('/api/me', auth, wrap(async (req, res) => {
  const b = req.body, set = [], v = [];
  for (const k of ['main_color', 'accent_color']) if (HEX.test(b[k] || '')) { set.push(k + '=?'); v.push(b[k]) }
  if (['light', 'dark'].includes(b.theme_mode)) { set.push('theme_mode=?'); v.push(b.theme_mode) }
  for (const k of ['receive_messages', 'notifications']) if (k in b) { set.push(k + '=?'); v.push(b[k] ? 1 : 0) }
  if (set.length) await q(`UPDATE users SET ${set.join(',')} WHERE id=?`, [...v, req.session.uid]);
  res.json(await me(req.session.uid));
}));

app.get('/api/pets', auth, wrap(async (req, res) => res.json(await q('SELECT id,name,species,color,photo_url FROM pets WHERE user_id=? ORDER BY id', [req.session.uid]))));
app.get('/api/pets/:id', auth, wrap(async (req, res) => {
  const [p] = await q('SELECT * FROM pets WHERE id=? AND user_id=?', [req.params.id, req.session.uid]);
  if (!p) return res.status(404).json({ error: 'none' });
  p.traits = (await q('SELECT trait FROM pet_traits WHERE pet_id=?', [p.id])).map(r => r.trait);
  p.routine = await q('SELECT DISTINCT title,additional_info FROM tasks WHERE pet_id=? ORDER BY title', [p.id]);
  res.json(p);
}));

app.get('/api/lists', auth, wrap(async (req, res) => res.json(await q('SELECT l.id,l.title,c.id AS conversation_id FROM todo_lists l LEFT JOIN conversations c ON c.list_id=l.id WHERE l.user_id=? ORDER BY l.id', [req.session.uid]))));
app.get('/api/lists/:id', auth, wrap(async (req, res) => {
  const [l] = await q('SELECT * FROM todo_lists WHERE id=? AND user_id=?', [req.params.id, req.session.uid]);
  if (!l) return res.status(404).json({ error: 'none' });
  l.tasks = await q('SELECT t.*,p.name pet_name,p.color pet_color FROM tasks t JOIN pets p ON p.id=t.pet_id WHERE t.list_id=? ORDER BY t.scheduled_at,t.sort_order,t.id', [l.id]);
  l.pets = await q('SELECT DISTINCT p.id,p.name,p.color,p.photo_url FROM pets p JOIN tasks t ON t.pet_id=p.id WHERE t.list_id=? ORDER BY p.id', [l.id]);
  res.json(l);
}));
app.patch('/api/tasks/:id', auth, wrap(async (req, res) => {
  const done = req.body.is_completed ? 1 : 0;
  await q('UPDATE tasks SET is_completed=?,completed_at=IF(?,NOW(),NULL) WHERE id=? AND user_id=?', [done, done, req.params.id, req.session.uid]);
  res.json({ ok: true });
}));

const convo = (lid, uid) => q('SELECT c.id,c.guest_name FROM conversations c JOIN todo_lists l ON l.id=c.list_id WHERE l.id=? AND l.user_id=?', [lid, uid]).then(r => r[0]);
app.get('/api/lists/:id/messages', auth, wrap(async (req, res) => {
  const c = await convo(req.params.id, req.session.uid);
  if (!c) return res.status(404).json({ error: 'none' });
  res.json({ guest: c.guest_name, messages: await q('SELECT id,sender_type,body,sent_at FROM messages WHERE conversation_id=? ORDER BY sent_at,id', [c.id]) });
}));
app.post('/api/lists/:id/messages', auth, wrap(async (req, res) => {
  const c = await convo(req.params.id, req.session.uid), body = (req.body.body || '').trim();
  if (!c || !body) return res.status(400).json({ error: 'bad' });
  await q("INSERT INTO messages(conversation_id,sender_type,sender_user_id,body) VALUES(?,'user',?,?)", [c.id, req.session.uid, body]);
  res.json({ ok: true });
}));

app.get('/', (req, res) => {
  const f = path.join(PUB, 'index.html');
  fs.existsSync(f) ? res.sendFile(f) : res.status(404).send('index.html not found. Put it at: ' + f)
});
app.listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));