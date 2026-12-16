import { $, api, app, back, esc, theme } from '../app.js';
import { state } from '../state.js';

// Fetches and displays a conversation and handles sending and refreshing messages.
export async function vChat(id) {
  const load = async () => {
    const d = await api(`/lists/${id}/messages`).catch(() => null);
    if (!d) return app.innerHTML = `${back()}<h1>No conversation yet</h1>`;
    app.innerHTML = `
      ${back()}
      <h1>${esc(d.guest)}</h1>
      ${d.messages.map((m) => `
        <div class="m ${m.sender_type == 'user' ? 'me' : ''}">
          <span class=av style="width:46px;height:46px;background:#fff">👤</span>
          <div class=bubble>${esc(m.body)}</div>
        </div>
      `).join('')}
      <form class=send id=s>
        <input name=b placeholder="Message" autocomplete=off>
        <button class=btn>Send</button>
      </form>
    `;
    $('#s').onsubmit = async (e) => {
      e.preventDefault();
      const b = e.target.b.value.trim();
      if (!b) return;
      await api(`/lists/${id}/messages`, 'POST', { body: b });
      load();
    };
    scrollTo(0, document.body.scrollHeight);
  };

  state.cur = await api('/lists/' + id);
  theme(state.cur);
  await load();
  state.timer = setInterval(() => {
    if (!$('#s')?.b.value) load();
  }, 8000);
}