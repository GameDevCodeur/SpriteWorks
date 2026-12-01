
/* ============================================================
   SpriteWorks — Espace personnel
   Synchronisation des formations commencées

   Corrections :
   - Chargement initial de la session Supabase
   - Écoute des changements d'authentification
   - Écoute de spriteworks:auth
   - Comptage des formations distinctes
   - Conservation du mode local
   ============================================================ */

(function () {
  'use strict';

  const KEY = 'spriteworks.learning.v1';

  const list = document.getElementById('learningList');
  const count = document.getElementById('startedCount');
  const title = document.getElementById('nextTitle');
  const desc = document.getElementById('nextDescription');

  let activeUserId = null;
  let loadVersion = 0;

  const esc = s =>
    String(s ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c]));

  /* ------------------------------------------------------------
     Progression locale
     ------------------------------------------------------------ */

  function localState() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {
        started: []
      };
    } catch (_) {
      return { started: [] };
    }
  }

  function renderLocal() {
    const data = localState();

    const started = [
      ...new Set(data.started || [])
    ];

    if (count) count.textContent = started.length;

    if (!started.length) {
      if (list) {
        list.innerHTML =
          '<div class="empty-learning">Aucune formation commencée.</div>';
      }
      return;
    }

    if (title) {
      title.textContent = 'Reprendre votre dernière formation';
    }

    if (desc) {
      desc.textContent = 'Progression locale sur cet appareil.';
    }

    if (list) {
      list.innerHTML = started.map(slug => `
        <article class="learning-card">
          <div>
            <h3>${esc(slug.replaceAll('-', ' '))}</h3>
            <p>Formation commencée · données locales</p>
          </div>
          <a class="btn btn-primary"
             href="cours/${encodeURIComponent(slug)}/index.html">
            Reprendre
          </a>
        </article>
      `).join('');
    }
  }

  /* ------------------------------------------------------------
     Progression Supabase
     ------------------------------------------------------------ */

  async function loadCloud(user) {
    if (!user || !user.id) {
      renderLocal();
      return;
    }

    const version = ++loadVersion;
    activeUserId = user.id;

    try {
      const db = await window.SpriteWorksDB.getClient();

      const { data, error } = await db
        .from('user_course_progress')
        .select(`
          course_id,
          updated_at,
          progress_percent,
          last_lesson_id,
          completed_at,
          courses(id, slug, title)
        `)
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });

      if (error) throw error;

      // Ignore une réponse devenue obsolète.
      if (version !== loadVersion || activeUserId !== user.id) {
        return;
      }

      // Une seule entrée par formation.
      const uniqueCourses = new Map();

      (data || []).forEach(row => {
        if (!row.course_id) return;

        if (!uniqueCourses.has(row.course_id)) {
          uniqueCourses.set(row.course_id, row);
        }
      });

      const rows = [...uniqueCourses.values()];

      if (count) {
        count.textContent = rows.length;
      }

      if (!rows.length) {
        if (list) {
          list.innerHTML = `
            <div class="empty-learning">
              Aucune formation commencée avec ce compte.
              Choisis une formation dans le catalogue.
            </div>
          `;
        }

        if (title) title.textContent = 'Choisir une formation';

        if (desc) {
          desc.textContent =
            'Ta progression sera synchronisée sur tes appareils.';
        }

        return;
      }

      if (title) {
        title.textContent = 'Reprendre votre apprentissage';
      }

      if (desc) {
        desc.textContent =
          'Progression synchronisée avec votre compte.';
      }

      if (list) {
        list.innerHTML = rows.map(row => {
          const course = row.courses || {};

          const pct = Math.max(
            0,
            Math.min(100, Number(row.progress_percent) || 0)
          );

          const slug = encodeURIComponent(course.slug || '');

          const resume = row.last_lesson_id
            ? `cours/${slug}/${String(row.last_lesson_id)
                .split('/')
                .map(encodeURIComponent)
                .join('/')}.html`
            : `cours/${slug}/index.html`;

          return `
            <article class="learning-card">
              <div>
                <h3>${esc(
                  course.title || course.slug || row.course_id
                )}</h3>

                <p>${pct}% terminé · synchronisé</p>

                <div class="sw-progress">
                  <span style="width:${pct}%"></span>
                </div>
              </div>

              <a class="btn btn-primary" href="${resume}">
                Reprendre
              </a>
            </article>
          `;
        }).join('');
      }

    } catch (error) {
      console.warn(
        '[SpriteWorks] Progression distante indisponible',
        error
      );

      if (desc) {
        desc.textContent =
          'Impossible de charger la progression distante.';
      }
    }
  }

  /* ------------------------------------------------------------
     Initialisation et authentification
     ------------------------------------------------------------ */

  async function init() {
    renderLocal();

    if (!window.SpriteWorksDB) {
      console.warn('[SpriteWorks] Client Supabase indisponible.');
      return;
    }

    try {
      const db = await window.SpriteWorksDB.getClient();

      // Vérifie immédiatement la session existante.
      const {
        data: { user },
        error
      } = await db.auth.getUser();

      if (error) throw error;

      if (user) {
        await loadCloud(user);
      } else {
        activeUserId = null;
        renderLocal();
      }

      // Suit les connexions et déconnexions futures.
      db.auth.onAuthStateChange((event, session) => {
        const nextUser = session?.user || null;

        if (nextUser) {
          if (activeUserId !== nextUser.id) {
            loadCloud(nextUser);
          }
        } else {
          activeUserId = null;
          loadVersion++;
          renderLocal();
        }
      });

    } catch (error) {
      console.warn(
        '[SpriteWorks] Initialisation impossible',
        error
      );
    }
  }

  // Compatibilité avec le système d'authentification SpriteWorks.
  document.addEventListener('spriteworks:auth', event => {
    const user = event.detail?.user || null;

    if (user) {
      loadCloud(user);
    } else {
      activeUserId = null;
      loadVersion++;
      renderLocal();
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
