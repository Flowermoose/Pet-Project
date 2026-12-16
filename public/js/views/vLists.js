import { api, app, esc, nav } from '../app.js';

// Fetches and displays all lists belonging to the user.
export async function vLists() {
  const ls = await api('/lists');
  app.innerHTML = `
    <h1 style="margin-top:50px;text-align:left;padding-left:30px">My Lists</h1>
    <div class=card style="margin:0 20px">
      ${ls.map((l) => `
        <div class=row>
          <a href="#/lists/${l.id}" style="flex:1">${esc(l.title)}</a>
          ${l.conversation_id ? `<a class=chat-btn href="#/chat/${l.id}">💬</a>` : ''}
        </div>
      `).join('')}
    </div>
    <a class=fab href="#/account" style="width:auto">⚙️</a>
    ${nav('h')}
  `;
}