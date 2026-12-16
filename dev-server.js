// DEV MODE: same API as server.js, but stores everything in data.json (no MySQL needed).
// Changes (checkboxes, messages, theme) are saved back to data.json.
const path = require('path'), fs = require('fs'), express = require('express'), session = require('express-session');
const FILE = path.join(__dirname, 'data.json'), PUB = path.join(__dirname, 'public'), HEX = /^#[0-9A-Fa-f]{6}$/;
const D = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const save = () => fs.writeFileSync(FILE, JSON.stringify(D, null, 2));
const app = express();
app.use(express.json());
app.use(session({ secret: 'dev', resave: false, saveUninitialized: false }));
app.use(express.static(PUB));
const auth = (req, res, next) => req.session.uid ? next() : res.status(401).json({ error: 'login' });
const pubUser = u => { const { password, ...r } = u; return r };
const mine = (arr, req) => arr.filter(x => x.user_id === req.session.uid);
const find = (arr, id, req) => mine(arr, req).find(x => x.id == id);

app.post('/api/login', (req, res) => {
  const u = D.users.find(x => x.email === req.body.email && x.password === req.body.password);
  if (!u) return res.status(401).json({ error: 'bad' }); req.session.uid = u.id; res.json(pubUser(u))
});
app.post('/api/logout', (req, res) => req.session.destroy(() => res.json({ ok: true })));
app.get('/api/me', auth, (req, res) => res.json(pubUser(D.users.find(u => u.id === req.session.uid))));
app.patch('/api/me', auth, (req, res) => {
  const u = D.users.find(x => x.id === req.session.uid), b = req.body;
  for (const k of ['main_color', 'accent_color']) if (HEX.test(b[k] || '')) u[k] = b[k];
  if (['light', 'dark'].includes(b.theme_mode)) u.theme_mode = b.theme_mode;
  for (const k of ['receive_messages', 'notifications']) if (k in b) u[k] = b[k] ? 1 : 0;
  save(); res.json(pubUser(u))
});

app.get('/api/pets', auth, (req, res) => res.json(mine(D.pets, req).map(({ id, name, species, color, photo_url }) => ({ id, name, species, color, photo_url }))));
app.get('/api/pets/:id', auth, (req, res) => {
  const p = find(D.pets, req.params.id, req); if (!p) return res.status(404).json({ error: 'none' });
  const seen = new Set(), routine = D.tasks.filter(t => t.pet_id === p.id).filter(t => !seen.has(t.title) && seen.add(t.title)).map(t => ({ title: t.title, additional_info: t.additional_info }));
  res.json({ ...p, traits: p.traits || [], routine })
});

app.get('/api/lists', auth, (req, res) => res.json(mine(D.lists, req).map(l => ({ id: l.id, title: l.title, conversation_id: l.conversation ? l.id : null }))));
app.get('/api/lists/:id', auth, (req, res) => {
  const l = find(D.lists, req.params.id, req); if (!l) return res.status(404).json({ error: 'none' });
  const tasks = D.tasks.filter(t => t.list_id === l.id).sort((a, b) => (a.scheduled_at || '').localeCompare(b.scheduled_at || '') || a.sort_order - b.sort_order)
    .map(t => { const p = D.pets.find(x => x.id === t.pet_id); return { ...t, pet_name: p.name, pet_color: p.color } });
  const ids = [...new Set(tasks.map(t => t.pet_id))];
  const pets = D.pets.filter(p => ids.includes(p.id)).map(({ id, name, color, photo_url }) => ({ id, name, color, photo_url }));
  const { conversation, ...rest } = l; res.json({ ...rest, tasks, pets })
});
app.patch('/api/tasks/:id', auth, (req, res) => {
  const t = find(D.tasks, req.params.id, req); if (!t) return res.status(404).json({ error: 'none' });
  t.is_completed = req.body.is_completed ? 1 : 0; t.completed_at = t.is_completed ? new Date().toISOString() : null; save(); res.json({ ok: true })
});

app.get('/api/lists/:id/messages', auth, (req, res) => {
  const l = find(D.lists, req.params.id, req);
  if (!l || !l.conversation) return res.status(404).json({ error: 'none' });
  res.json({ guest: l.conversation.guest_name, messages: D.messages.filter(m => m.list_id === l.id) })
});
app.post('/api/lists/:id/messages', auth, (req, res) => {
  const l = find(D.lists, req.params.id, req), body = (req.body.body || '').trim();
  if (!l || !l.conversation || !body) return res.status(400).json({ error: 'bad' });
  D.messages.push({ id: Math.max(0, ...D.messages.map(m => m.id)) + 1, list_id: l.id, sender_type: 'user', body, sent_at: new Date().toISOString() });
  save(); res.json({ ok: true })
});

app.get('/', (req, res) => { const f = path.join(PUB, 'index.html'); fs.existsSync(f) ? res.sendFile(f) : res.status(404).send('index.html not found. Put it at: ' + f) });
app.listen(process.env.PORT || 3000, () => console.log('DEV MODE (data.json) -> http://localhost:' + (process.env.PORT || 3000) + '  login: demo@petproject.app / password123'));