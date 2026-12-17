import { api, app, esc, nav } from '../app.js';

// Fetches and displays all pets belonging to the user.
export async function vPets() {
  const ps = await api('/pets');
  app.innerHTML = `
    <section class="pet-page">
      <h1 class="pet-page-title">Pets</h1>
      <div class="grid pets-grid">
        ${ps.map((p) => `
          <a class="pet-card" href="#/pets/${p.id}">
            <div class="tile pet-photo">
              ${p.photo_url ? `<img src="${esc(p.photo_url)}" alt="${esc(p.name)}">` : '🐾'}
            </div>
            <span class="pet-name">${esc(p.name)}</span>
          </a>
        `).join('')}
      </div>
    </section>
    ${nav('p')}
  `;
}
