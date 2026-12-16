// Demo data. Login: demo@petproject.app / password123
require('dotenv').config();

const mysql = require('mysql2/promise'), bcrypt = require('bcryptjs'), crypto = require('crypto');
(async () => {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
  });
  await db.query("DELETE FROM users WHERE email='demo@petproject.app'"); // cascades to their pets, lists, tasks, chats
  const h = await bcrypt.hash('password123', 10);
  const [u] = await db.query(
    "INSERT INTO users(email,password_hash,display_name,first_name,last_name,main_color,accent_color) VALUES('demo@petproject.app',?,'John Doe','John','Doe','#DCCBFF','#FFE9BD')", [h]);
  const uid = u.insertId, P = {};
  for (const [n, c, s, t] of [['Pidgey', '#8A3FD1', 'Cat', ['Likes caves', 'Temperamental', 'Food motivated']], ['Evie', '#C2610C', 'Dog', ['Good with people and other dogs', 'Chases cats', 'Pees when shes excited']], ['Sesame', '#2E8B3A', 'Dog', ['Hates eating', 'Chases squirrels']]]) {
    const [r] = await db.query('INSERT INTO pets(user_id,name,species,color) VALUES(?,?,?,?)', [uid, n, s, c]); P[n] = r.insertId;
    for (const x of t) await db.query('INSERT INTO pet_traits(pet_id,trait) VALUES(?,?)', [r.insertId, x]);
  }
  const [l] = await db.query("INSERT INTO todo_lists(user_id,title,main_color,accent_color) VALUES(?,'Dog sitter','#BFE3FF','#FFE0C2')", [uid]);
  await db.query("INSERT INTO todo_lists(user_id,title) VALUES(?,'Cat sit neighbor'),(?,'Packing')", [uid, uid]);
  const T = [['Breakfast', 'Sesame', '07:00', '1 cup dry food\n1/4 can wet food', 0], ['Morning Medication', 'Evie', '07:00', 'Apoquel with food', 1], ['Morning Walk', 'Evie', '08:00', 'Often chases squirrels; keep leash secure', 0], ['Clean Litter Box', 'Pidgey', '09:00', 'Scoop litter and dispose of waste', 0], ['Playtime', 'Sesame', '10:00', 'Loves fetch and tug-of-war', 0], ['Dinner', 'Evie', '18:00', '1/4 cup dry food', 0]];
  let i = 0; for (const [t, p, tm, info, urg] of T) await db.query('INSERT INTO tasks(user_id,list_id,pet_id,title,additional_info,scheduled_at,is_urgent,sort_order) VALUES(?,?,?,?,?,?,?,?)', [uid, l.insertId, P[p], t, info, '2026-12-16 ' + tm + ':00', urg, i++]);
  const [c] = await db.query('INSERT INTO conversations(list_id,guest_name,guest_token) VALUES(?,?,?)', [l.insertId, 'Sam', crypto.randomBytes(32).toString('hex')]);
  await db.query("INSERT INTO messages(conversation_id,sender_type,sender_user_id,body) VALUES(?,'user',?,'Thanks for watching the pups! Keys are under the mat.')", [c.insertId, uid]);
  await db.query("INSERT INTO messages(conversation_id,sender_type,body) VALUES(?,'guest','Happy to! Any rules for Evie and treats?')", [c.insertId]);
  console.log('Seeded.'); process.exit();
})();