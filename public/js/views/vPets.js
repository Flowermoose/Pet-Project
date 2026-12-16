import { api, app, esc, nav } from '../app.js';

// Fetches and displays all pets belonging to the user.
export async function vPets() {
  const ps = await api('/pets');
  app.innerHTML = `
    <div class=grid>
      ${ps.map((p) => `
        <a href="#/pets/${p.id}">
          <div class=tile>${p.photo_url ? `<img src="${esc(p.photo_url)}">` : '🐾'}</div>
          ${esc(p.name)}
        </a>
      `).join('')}
    </div>
    ${nav('p')}
  `;
}