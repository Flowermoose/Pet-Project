import { api, app, back, esc, nav } from '../app.js';

// Fetches and displays an individual pet's profile, traits, and routine.
export async function vPet(id) {
  const p = await api('/pets/' + id);
  app.innerHTML = `
    <section class="pet-page pet-profile">
      ${back('#/pets')}
      <div class="hero pet-hero">
        <div class="tile pet-profile-photo">
          ${p.photo_url ? `<img src="${esc(p.photo_url)}" alt="${esc(p.name)}">` : '🐾'}
        </div>
        <h1 class="pet-profile-name">${esc(p.name)}</h1>
      </div>
      <section class="pet-section">
        <h2 class="pet-section-title">Traits</h2>
        <ul class="tr pet-traits">${p.traits.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      </section>
      <section class="pet-section">
        <h2 class="pet-section-title">Routine</h2>
        <div class="rt pet-routine">
          ${p.routine.map((r) => `
            <div class="pet-routine-item">
              ${esc(r.title)}
              <small>${esc((r.additional_info || '').replace(/\n/g, ', '))}</small>
            </div>
          `).join('')}
        </div>
      </section>
    </section>
    ${nav('p')}
  `;
}
