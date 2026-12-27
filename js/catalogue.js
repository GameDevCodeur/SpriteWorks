// SpriteWorks Academy — catalogue Supabase avec repli HTML si le réseau est indisponible.
(function () {
  const grid = document.getElementById('coursesGrid');
  const searchInput = document.getElementById('courseSearch');
  const emptyState = document.getElementById('emptyState');
  const levelButtons = document.querySelectorAll('.catalog-section .filter-btn');
  if (!grid || !searchInput || !emptyState) return;
  const STORAGE_KEY = 'spriteworks.learning.v1';
  const LEVELS = { beginner: 'Débutant', intermediate: 'Intermédiaire', advanced: 'Avancé' };
  let currentLevel = 'all';
  // Formations sans chapitres publiés : affichées « Bientôt » (doit refléter cours/cours.json → "bientot").
  const COMING_SOON = new Set(['fondamentaux-jeux-2d', 'game-feel-physique-unity', 'ia-pathfinding-a-star-fsm', 'maths-3d-raycasting', 'moteur-sprites-cpp-sdl2', 'rpg-2d-godot-4']);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const readState = () => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { started: [] }; } catch (_) { return { started: [] }; } };
  function markStarted(slug) {
    const state = readState();
    state.started = Array.from(new Set([...(state.started || []), slug]));
    state.lastCourse = slug; state.lastOpenedAt = new Date().toISOString();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }
  grid.addEventListener('click', async event => {
    const link = event.target.closest('[data-course-start]'); if (!link) return;
    event.preventDefault();
    const slug = link.dataset.courseStart; markStarted(slug);
    try {
      const db = await window.SpriteWorksDB.getClient();
      const { data: auth } = await db.auth.getSession();
      if (auth.session?.user) {
        // id = slug (contrainte en base) ; l'enregistrement passe par une fonction serveur.
        const { error } = await db.rpc('sw_touch_course', { p_course: slug, p_last_lesson: null });
        if (error) throw error;
      }
    } catch (error) { console.info('[SpriteWorks] Suivi distant non enregistré :', error.message); }
    window.location.href = link.href;
  });
  function filterCourses() {
    const query = searchInput.value.trim().toLowerCase(); let visible = 0;
    grid.querySelectorAll('.course-card').forEach(card => {
      const ok = (currentLevel === 'all' || card.dataset.level === currentLevel) && card.textContent.toLowerCase().includes(query);
      card.classList.toggle('hidden', !ok); if (ok) visible++;
    });
    emptyState.style.display = visible ? 'none' : 'block';
  }
  function formatDuration(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = String(minutes % 60).padStart(2, '0');
    return `${hours} h ${mins}`;
  }
  function updateDurationSummary() {
    const cards = Array.from(grid.querySelectorAll('.course-card'));
    const planned = cards.filter(card => card.classList.contains('is-coming-soon'));
    // « En cours de publication » tant qu'il manque des chapitres (15 / 15 = formation complète).
    const isPartial = card => card.dataset.durationScope === 'partial' && Number(card.dataset.chaptersAvailable) < Number(card.dataset.chaptersPlanned);
    const partial = cards.filter(isPartial);
    const complete = cards.filter(card => !card.classList.contains('is-coming-soon') && !isPartial(card));
    const count = list => `${list.length} formation${list.length > 1 ? 's' : ''}`;
    const sum = list => list.reduce((total, card) => total + (Number(card.dataset.durationMinutes) || 0), 0);
    const completeMinutes = sum(complete);
    const partialMinutes = sum(partial);
    const plannedMinutes = sum(planned);
    const setText = (id, value) => {
      const element = document.getElementById(id);
      if (element) element.textContent = value;
    };
    setText('durationComplete', `${count(complete)} · ${formatDuration(completeMinutes)}`);
    const chapters = key => partial.reduce((total, card) => total + (Number(card.dataset[key]) || 0), 0);
    setText('durationPartial', partial.length
      ? `${count(partial)} · ${chapters('chaptersAvailable')} chapitres disponibles / ${chapters('chaptersPlanned')} prévus · ${formatDuration(partialMinutes)} estimées`
      : 'Aucune formation partiellement publiée');
    setText('durationPlanned', `${count(planned)} · ${formatDuration(plannedMinutes)}`);
    setText('durationTotal', formatDuration(completeMinutes + partialMinutes + plannedMinutes));
  }
  function updateCount() {
    const total = grid.querySelectorAll('.course-card').length;
    const all = document.querySelector('.filter-btn[data-level="all"]');
    if (all) all.textContent = `Tous les niveaux (${total})`;
    updateDurationSummary();
  }
  levelButtons.forEach(btn => btn.addEventListener('click', () => {
    levelButtons.forEach(b => b.classList.remove('active')); btn.classList.add('active'); currentLevel = btn.dataset.level; filterCourses();
  }));
  searchInput.addEventListener('input', filterCourses);
  function renderCourse(course) {
    const level = LEVELS[course.level] ? course.level : 'beginner';
    const duration = Number(course.duration_minutes) || 0;
    const durationText = duration ? `${Math.floor(duration / 60)}h ${String(duration % 60).padStart(2,'0')}` : 'À votre rythme';
    const access = course.access_tier === 'premium' ? '<span class="free-pill">Premium</span>' : '<span class="free-pill">Gratuit</span>';
    const description = course.description || 'Découvrez cette formation et progressez à votre rythme.';
    const soon = COMING_SOON.has(course.slug) || course.status === 'coming_soon' || course.status === 'coming-soon';
    const href = `cours/${encodeURIComponent(course.slug)}/index.html`;
    const pill = soon ? '<span class="soon-pill">Bientôt</span>' : access;
    const action = soon
      ? `<a href="${href}" class="btn btn-outline">Voir le programme prévu</a>`
      : `<a href="${href}" class="btn btn-primary" data-course-start="${esc(course.slug)}">Découvrir le cours</a>`;
    return `<article class="course-card${soon ? ' is-coming-soon' : ''}" data-level="${level}" data-title="${esc(course.title)}" data-duration-minutes="${duration}"${soon ? ' data-status="coming-soon"' : ''}>
      <div class="course-top"><span class="course-badge level-${level}">${LEVELS[level]}</span>${pill}</div>
      <h3>${esc(course.title)}</h3><p>${esc(description)}</p>
      <div class="course-meta"><span>${esc(course.category || 'Développement de jeux')}</span><span>${soon ? 'En préparation' : durationText}</span></div>
      <div class="course-actions">${action}</div>
    </article>`;
  }
  async function loadFromSupabase() {
    const db = await window.SpriteWorksDB.getClient();
    const { data, error } = await db.from('courses').select('id,slug,title,description,level,category,duration_minutes,access_tier,status').eq('published', true).order('title');
    if (error) throw error;
    if (!data || !data.length) throw new Error('Aucune formation publiée renvoyée.');
    // Les cartes du site (nombre de chapitres, bouton « Programme ») sont plus complètes que
    // celles qu'on peut construire depuis la base : on les garde. Supabase sert à appliquer
    // le statut « Bientôt » et à ajouter une formation publiée qui n'aurait pas encore de carte.
    const cards = {};
    grid.querySelectorAll('.course-card').forEach(card => {
      const a = card.querySelector('a[href*="cours/"]');
      const m = a && a.getAttribute('href').match(/cours\/([^/]+)\//);
      if (m) cards[decodeURIComponent(m[1])] = card;
    });
    data.forEach(course => {
      const card = cards[course.slug];
      if (!card) { grid.insertAdjacentHTML('beforeend', renderCourse(course)); return; }
      const soon = course.status === 'coming_soon' || course.status === 'coming-soon';
      if (soon && !card.classList.contains('is-coming-soon')) card.outerHTML = renderCourse(course);
    });
  }
  document.addEventListener('sw:courses-hidden', () => { updateCount(); filterCourses(); });
  // Les formations disponibles d'abord, les formations « Bientôt » en fin de grille.
  const sortComingSoonLast = () => grid.querySelectorAll('.course-card.is-coming-soon').forEach(card => grid.appendChild(card));
  sortComingSoonLast(); updateCount();
  loadFromSupabase().catch(error => console.info('[SpriteWorks] Catalogue local conservé :', error.message)).finally(() => { sortComingSoonLast(); updateCount(); filterCourses(); });
})();
