import { $, api, app, back, theme } from '../app.js';
import { state } from '../state.js';

// Displays theme customization options and saves the selected theme.
export function vCustomize() {
  const { me } = state;
  app.innerHTML = `
    ${back('#/account')}
    <div class=hero style="font-size:70px">🎨</div>
    <h1>Customize</h1>
    <div class=cust>
      <label>Change background<input type=color id=c1 value="${me.main_color}"></label>
      <label>Change accent color<input type=color id=c2 value="${me.accent_color}"></label>
      <label>Change text mode<button class=btn id=tm>${me.theme_mode == 'dark' ? '🌙' : '☀️'}</button></label>
    </div>
    <button class=btn id=ap style="position:fixed;bottom:14px;right:max(14px,calc(50% - 200px))">Apply</button>
  `;

  let mode = me.theme_mode;
  const pv = () => theme({ main_color: $('#c1').value, accent_color: $('#c2').value, theme_mode: mode });
  $('#c1').oninput = $('#c2').oninput = pv;
  $('#tm').onclick = () => {
    mode = mode == 'dark' ? 'light' : 'dark';
    $('#tm').textContent = mode == 'dark' ? '🌙' : '☀️';
    pv();
  };
  $('#ap').onclick = async () => {
    state.me = await api('/me', 'PATCH', { main_color: $('#c1').value, accent_color: $('#c2').value, theme_mode: mode });
    location.hash = '#/account';
  };
}