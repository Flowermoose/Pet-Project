import { $, app, theme } from '../app.js';

// Displays the login form and handles user authentication.
export function login(onLogin) {
  theme({ main_color: '#6A6FF5', accent_color: '#FFE9BD', theme_mode: 'light' });
  app.innerHTML = `
    <div class=login>
      <div class=logo>🐱🐶<span>Pet Project</span></div>
      <h2>Sign In</h2>
      <form id=f>
        <label>Email</label>
        <input name=email type=email required>
        <label>Password</label>
        <input name=password type=password required>
        <div class=err id=err></div>
        <button class=btn>Sign in</button>
      </form>
    </div>
  `;

  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    const r = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: f.email.value, password: f.password.value }),
    });
    if (!r.ok) return $('#err').textContent = 'Wrong email or password';
    const user = await r.json();
    onLogin(user);
  };
}