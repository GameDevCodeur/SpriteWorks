// SpriteWorks — parcours conseillés.
// Affiche les parcours depuis Supabase ; le HTML de la page reste le mode de secours.
// Un parcours dont toutes les formations sont « Bientôt » est lui-même affiché « Bientôt ».
(function () {
  const grid = document.getElementById('tracksGrid');
  if (!grid) return;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LEVELS = { beginner: 'Débutant', intermediate: 'Intermédiaire', advanced: 'Avancé' };
  // Doit refléter cours/cours.json → "bientot" (repli si la colonne status est absente).
  const COMING_SOON = new Set(['fondamentaux-jeux-2d', 'game-feel-physique-unity', 'ia-pathfinding-a-star-fsm', 'maths-3d-raycasting', 'moteur-sprites-cpp-sdl2', 'rpg-2d-godot-4']);
  const isSoon = course => course.status === 'coming_soon' || COMING_SOON.has(course.id);

  function renderTrack(track, courses) {
    const available = courses.filter(c => !isSoon(c));
    const soon = available.length === 0;
    const items = courses.map(c => isSoon(c)
      ? `<li class="track-course is-soon">${esc(c.title)} <span class="soon-tag">Bientôt</span></li>`
      : `<li class="track-course"><a href="cours/${encodeURIComponent(c.id)}/index.html">${esc(c.title)}</a></li>`).join('');
    const level = LEVELS[track.level] || '';
    const action = soon
      ? '<a class="btn btn-outline" href="catalogue.html">Voir les formations disponibles</a>'
      : `<a class="btn btn-primary" href="cours/${encodeURIComponent(available[0].id)}/index.html">Commencer le parcours</a>`;
    const note = !soon && available.length < courses.length
      ? `<p class="track-note">${available.length} formation${available.length > 1 ? 's' : ''} disponible${available.length > 1 ? 's' : ''} sur ${courses.length}.</p>`
      : '';
    return `<article class="track-card${soon ? ' is-coming-soon' : ''}"${soon ? ' data-status="coming-soon"' : ''}>
      <div class="track-top">${level ? `<span class="track-level">${level}</span>` : ''}${soon ? '<span class="soon-pill">Bientôt</span>' : ''}</div>
      <h2>${esc(track.title)}</h2><p>${esc(track.description || 'Un parcours progressif pour développer vos compétences.')}</p>
      ${courses.length ? `<ol class="track-courses">${items}</ol>` : '<p>Les formations de ce parcours seront bientôt disponibles.</p>'}
      ${note}${action}</article>`;
  }

  async function load() {
    if (!window.SpriteWorksDB) return;
    const db = await window.SpriteWorksDB.getClient();
    const tracksResult = await db.from('tracks').select('id,slug,title,description,level').eq('published', true).order('title');
    if (tracksResult.error) throw tracksResult.error;
    const tracks = tracksResult.data || [];
    if (!tracks.length) return;
    const linksResult = await db.from('track_courses').select('track_id,course_id,position').in('track_id', tracks.map(t => t.id)).order('position');
    if (linksResult.error) throw linksResult.error;
    const courseIds = [...new Set((linksResult.data || []).map(x => x.course_id))];
    let courses = [];
    if (courseIds.length) {
      let result = await db.from('courses').select('id,title,status').in('id', courseIds);
      if (result.error) result = await db.from('courses').select('id,title').in('id', courseIds); // avant la migration V3
      if (result.error) throw result.error;
      courses = result.data || [];
    }
    const byId = new Map(courses.map(c => [c.id, c]));
    const cards = tracks.map(track => {
      const list = (linksResult.data || []).filter(l => l.track_id === track.id).map(l => byId.get(l.course_id)).filter(Boolean);
      return { soon: list.every(isSoon), html: renderTrack(track, list) };
    });
    // Parcours disponibles d'abord, parcours « Bientôt » ensuite.
    grid.innerHTML = cards.filter(c => !c.soon).concat(cards.filter(c => c.soon)).map(c => c.html).join('');
  }
  load().catch(error => console.info('[SpriteWorks] Parcours locaux conservés :', error.message));
})();
