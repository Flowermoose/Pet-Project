import { app, back, esc, nav } from '../app.js';
import { state } from '../state.js';

// Displays account information and user preference settings.
export function vAccount() {
  const { me } = state;
  app.innerHTML = `
    ${back('#/lists')}
    <div class=hero>
      <span class=av style="width:150px;height:150px;background:#fff;font-size:70px">👤</span>
      <h1 style="margin:14px 0">${esc(me.display_name)}</h1>
    </div>
    <div class=set>
      <label>Receive messages<input type=checkbox data-act=pref data-k=receive_messages ${me.receive_messages ? 'checked' : ''}></label>
      <label>Notifications<input type=checkbox data-act=pref data-k=notifications ${me.notifications ? 'checked' : ''}></label>
      <a href="#/customize">Customize theme</a>
      <a data-act=logout>Log out</a>
    </div>
    ${nav('p')}
  `;
}