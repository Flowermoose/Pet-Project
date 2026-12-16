import { state } from './state.js';
import { login } from './views/login.js';
import { vLists } from './views/vLists.js';
import { vPets } from './views/vPets.js';
import { vPet } from './views/vPet.js';
import { vList, drawList } from './views/vList.js';
import { vChat } from './views/vChat.js';
import { vAccount } from './views/vAccount.js';
import { vCustomize } from './views/vCustomize.js';

export const $ = (s) => document.querySelector(s);
export const app = $('#app');

export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
}[c]));

export const api = async (u, m = 'GET', b) => {
  const r = await fetch('/api' + u, {
    method: m,
    headers: { 'Content-Type': 'application/json' },
    body: b && JSON.stringify(b),
  });
  if (r.status === 401) {
    state.me = null;
    location.hash = '#/login';
    throw 0;
  }
  if (!r.ok) throw r.status;
  return r.json();
};

export function theme(c) {
  const d = c.theme_mode === 'dark';
  const s = document.documentElement.style;
  s.setProperty('--bg', d ? `color-mix(in srgb,${c.main_color} 28%,#111)` : c.main_color);
  s.setProperty('--ac', c.accent_color);
  s.setProperty('--fg', d ? '#f4f1fa' : '#1f1b24');
  s.setProperty('--card', d ? '#2b2833' : '#fff');
}

export const nav = (a) => `
  <nav class=nav>
    <a href="#/lists" class="${a == 'h' ? 'on' : ''}">Home</a>
    <a href="#/pets" class="${a == 'p' ? 'on' : ''}">Profile</a>
  </nav>
`;

export const av = (p, s = 64) => `
  <span class=av style="--c:${esc(p.color)};width:${s}px;height:${s}px">
    ${p.photo_url ? `<img src="${esc(p.photo_url)}">` : '🐾'}
  </span>
`;

export const back = (h) => `<a class=back href="${h || 'javascript:history.back()'}">Back</a>`;

app.onclick = async (e) => {
  const a = e.target.closest('[data-act]');
  if (!a || a.dataset.act == 'pref') return;
  const { act, id, k } = a.dataset;
  if (act == 'when') { state.st.when = k; drawList(); }
  if (act == 'pet') { state.st.pet = state.st.pet == id ? null : id; drawList(); }
  if (act == 'more') { state.st.open[id] = !state.st.open[id]; drawList(); }
  if (act == 'chk') {
    const t = state.cur.tasks.find((x) => x.id == id);
    t.is_completed = t.is_completed ? 0 : 1;
    drawList();
    api('/tasks/' + id, 'PATCH', { is_completed: !!t.is_completed });
  }
  if (act == 'logout') {
    await api('/logout', 'POST');
    state.me = null;
    location.hash = '#/login';
  }
};

app.onchange = async (e) => {
  const a = e.target.closest('[data-act=pref]');
  if (a) state.me = await api('/me', 'PATCH', { [a.dataset.k]: a.checked });
};

const V = {
  lists: vLists,
  pets: vPets,
  pet: vPet,
  list: vList,
  chat: vChat,
  account: vAccount,
  customize: vCustomize,
};

async function R() {
  clearInterval(state.timer);
  const [p = 'lists', id] = location.hash.slice(2).split('/');
  if (p == 'login') {
    return login((user) => {
      state.me = user;
      location.hash = '#/lists';
      R();
    });
  }
  try {
    if (!state.me) state.me = await api('/me');
  } catch (e) {
    return;
  }
  const page = p == 'pets' && id ? 'pet' : p == 'lists' && id ? 'list' : p;
  if (!['list', 'chat'].includes(page)) theme(state.me);
  try {
    await (V[page] || vLists)(id);
  } catch (e) {
    if (e) app.innerHTML = '<h1>Something went wrong</h1>';
  }
}

addEventListener('hashchange', R);
R();