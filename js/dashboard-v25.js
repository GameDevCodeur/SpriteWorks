
/* ============================================================
   SpriteWorks Academy V2.5
   Tableau de bord apprenant et système de récompenses

   Dépendance :
   - js/supabase.js
   - window.SpriteWorksDB.getClient()

   Fonctionnalités :
   - Chargement de la progression des cours
   - Calcul des statistiques
   - Synchronisation des badges
   - Affichage des récompenses
   ============================================================ */

(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);

  const status = $('dashboard-status');

  /* ------------------------------------------------------------
     Affichage des messages
     ------------------------------------------------------------ */

  function message(text, isError = false) {
    if (!status) return;

    status.textContent = text;
    status.dataset.state = isError ? 'error' : 'info';
  }

  /* ------------------------------------------------------------
     Sécurisation du pourcentage
     ------------------------------------------------------------ */

  function percent(value) {
    const number = Number(value) || 0;

    return Math.max(
      0,
      Math.min(100, Math.round(number))
    );
  }

  /* ------------------------------------------------------------
     Affichage des badges
     ------------------------------------------------------------ */

  function renderAchievements(rows) {
    const target = $('achievement-list');

    if (!target) return;

    target.replaceChildren();

    if (!rows || rows.length === 0) {
      target.textContent =
        'Aucun badge débloqué pour le moment. Continue tes cours !';

      return;
    }

    rows.forEach((badge) => {
      const item = document.createElement('article');

      item.className = 'sw-achievement';

      const icon = document.createElement('span');

      icon.className = 'sw-achievement-icon';
      icon.textContent = badge.icon || '🏅';

      const content = document.createElement('div');

      const title = document.createElement('strong');

      title.textContent =
        badge.title || badge.code || 'Badge';

      const description = document.createElement('p');

      description.textContent =
        badge.description || '';

      content.append(title, description);

      item.append(icon, content);

      target.append(item);
    });
  }

  /* ------------------------------------------------------------
     Calcul et affichage de la progression
     ------------------------------------------------------------ */

  function renderProgress(rows) {
    const total = rows.length;

    const completed = rows.filter((row) =>
      Number(row.progress_percent) >= 100 ||
      Boolean(row.completed_at)
    ).length;

    const average = total
      ? Math.round(
          rows.reduce(
            (sum, row) =>
              sum + percent(row.progress_percent),
            0
          ) / total
        )
      : 0;

    const startedElement = $('stat-started');
    const completedElement = $('stat-completed');
    const averageElement = $('stat-average');
    const progressElement = $('overall-progress');

    if (startedElement) {
      startedElement.textContent = String(total);
    }

    if (completedElement) {
      completedElement.textContent = String(completed);
    }

    if (averageElement) {
      averageElement.textContent = `${average}%`;
    }

    if (progressElement) {
      progressElement.style.width = `${average}%`;

      progressElement.setAttribute(
        'aria-valuenow',
        String(average)
      );
    }
  }

  /* ------------------------------------------------------------
     Initialisation du tableau de bord
     ------------------------------------------------------------ */

  async function init() {

    message('Initialisation de ton espace personnel…');

    /* 1. Vérification de l'initialisation Supabase */

    if (
      !window.SpriteWorksDB ||
      typeof window.SpriteWorksDB.getClient !== 'function'
    ) {
      message(
        'Initialisation Supabase introuvable. Vérifie js/supabase.js.',
        true
      );

      return;
    }

    /* 2. Récupération du client Supabase */

    let client;

    try {
      client = await window.SpriteWorksDB.getClient();

    } catch (error) {
      message(
        `Erreur Supabase : ${error.message}`,
        true
      );

      return;
    }

    /* 3. Vérification du client */

    if (
      !client ||
      !client.auth ||
      !client.from ||
      !client.rpc
    ) {
      message(
        'Le client Supabase est incomplet.',
        true
      );

      return;
    }

    /* 4. Vérification de la session utilisateur */

    message('Vérification de la connexion…');

    const {
      data: authData,
      error: authError
    } = await client.auth.getUser();

    if (
      authError ||
      !authData ||
      !authData.user
    ) {
      message(
        'Connecte-toi pour accéder à ton tableau de bord.',
        true
      );

      return;
    }

    const userId = authData.user.id;

    /* 5. Chargement de la progression */

    message('Chargement de ta progression…');

    const {
      data: progress,
      error: progressError
    } = await client
      .from('user_course_progress')
      .select(
        'course_id, progress_percent, completed_at'
      )
      .eq('user_id', userId);

    if (progressError) {
      message(
        `Impossible de charger la progression : ${progressError.message}`,
        true
      );

      return;
    }

    const rows = progress || [];

    /* 6. Affichage des statistiques */

    renderProgress(rows);

    /* 7. Synchronisation des récompenses */

    message('Synchronisation des récompenses…');

    const {
      data: badges,
      error: badgeError
    } = await client.rpc(
      'sw_v25_sync_achievements'
    );

    if (badgeError) {
      message(
        `Progression chargée, mais erreur des badges : ${badgeError.message}`,
        true
      );

      renderAchievements([]);

      return;
    }

    /* 8. Affichage des badges */

    renderAchievements(badges || []);

    /* 9. Fin du chargement */

    message(
      'Ton tableau de bord est à jour.'
    );
  }

  /* ------------------------------------------------------------
     Lancement
     ------------------------------------------------------------ */

  document.addEventListener(
    'DOMContentLoaded',
    init
  );

})();
