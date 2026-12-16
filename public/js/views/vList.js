import { api, app, back, esc, nav, theme } from '../app.js';
import { state } from '../state.js';

// Utility functions for formatting task times and parts of the day.
const hr = (t) => {
  const h = +t.scheduled_at.slice(11, 13);
  const m = t.scheduled_at.slice(14, 16);
  return `${h % 12 || 12}${m != '00' ? ':' + m : ''} ${h < 12 ? 'AM' : 'PM'}`;
};

const part = (t) => {
  if (!t.scheduled_at) return 'day';
  const h = +t.scheduled_at.slice(11, 13);
  return h < 12 ? 'morning' : h >= 17 ? 'evening' : 'day';
};

const icon = (t) => (t.is_urgent ? '⏰' : part(t) == 'evening' ? '🌙' : '☀️');

// Renders the current list, including task filters and completion status.
export function drawList() {
  const l = state.cur;
  const { st } = state;
  const vis = l.tasks.filter((t) => (
    (st.pet == null || t.pet_id == st.pet) &&
    (st.when == 'all' || (st.when == 'urgent' ? t.is_urgent : part(t) == st.when))
  ));
  const f = (k, i, n) => `<a data-act=when data-k=${k} class="${st.when == k ? 'on' : ''}"><span>${i}</span>${n}</a>`;

  app.innerHTML = `
    ${back('#/lists')}
    <h1>${esc(l.title)}</h1>
    <div class="bar card">
      ${f('all', '', 'Show all').replace('<span></span>', '<span style="font-size:15px">&nbsp;</span>')}
      ${f('urgent', '⏰', 'Urgent')}
      ${f('morning', '☀️', 'Morning')}
      ${f('evening', '🌙', 'Evening')}
    </div>
    <div class=lay>
      <div class=side>
        ${l.pets.map((p) => `
          <a data-act=pet data-id=${p.id} class="${st.pet == p.id ? 'on av' : 'av'}" style="--c:${esc(p.color)};width:56px;height:56px">
            ${p.photo_url ? `<img src="${esc(p.photo_url)}">` : '🐾'}
          </a>
        `).join('')}
      </div>
      <div class="tasks card">
        ${vis.map((t) => {
    const o = st.open[t.id];
    const ln = (t.additional_info || '').split('\n').filter(Boolean);
    return `
            <div class="task ${t.is_completed ? 'done' : ''}">
              <button class="chk ${t.is_completed ? 'on' : ''}" data-act=chk data-id=${t.id}>${t.is_completed ? '✓' : ''}</button>
              <b>${esc(t.title)}${t.scheduled_at ? ' — ' + hr(t) : ''}</b>
              <span class=ic>${icon(t)}</span>
              <div class=info>${o ? ln.map((x) => `<div style="color:${esc(t.pet_color)}">${esc(x)}</div>`).join('') : ''}</div>
              <a data-act=more data-id=${t.id}>${o ? 'show less' : 'show more'}</a>
            </div>
          `;
  }).join('') || '<div class=task>No tasks</div>'}
      </div>
    </div>
    ${nav('h')}
    <a class=fab href="#/chat/${l.id}" style="right:12px;position:fixed">💬</a>
  `;
}
// Fetches and displays a list's tasks and associated pets.
export async function vList(id) {
  state.cur = await api('/lists/' + id);
  state.st = { when: 'all', pet: null, open: {} };
  theme(state.cur);
  drawList();
}