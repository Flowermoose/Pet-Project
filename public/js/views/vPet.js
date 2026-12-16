import { api, app, back, esc, nav } from '../app.js';


// Fetches and displays an individual pet's profile, traits, and routine.
export async function vPet(id) {
  const p = await api('/pets/' + id);
  app.innerHTML = `
    ${back('#/pets')}
    <div class=hero>
      <div class=tile style="width:70%;margin:10px 0 0">${p.photo_url ? `<img src="${esc(p.photo_url)}">` : '🐾'}</div>
      <h1 style="font-weight:800;margin:6px">${esc(p.name)}</h1>
    </div>
    <h2 style="font-weight:500;margin:6px 10px">Traits</h2>
    <ul class=tr>${p.traits.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    <h2 style="font-weight:500;margin:6px 10px">Routine</h2>
    <div class=rt style="padding:0 14px">
      ${p.routine.map((r) => `
        <div>${esc(r.title)} <small>${esc((r.additional_info || '').replace(/\n/g, ', '))}</small></div>
      `).join('')}
    </div>
    ${nav('p')}
  `;
}