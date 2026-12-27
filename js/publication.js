// SpriteWorks — masque les formations désactivées dans l'administration.
// Les cartes sont écrites dans le HTML : on retire celles que la base déclare non publiées.
// Sans réseau, ou tant que la fonction SQL n'est pas installée, rien n'est masqué.
(function () {
  async function run() {
    const db = await window.SpriteWorksDB.getClient();
    const { data, error } = await db.rpc('sw_unpublished_course_slugs');
    if (error) throw error;
    const hidden = new Set(data || []);
    if (!hidden.size) return;
    const apply = () => {
      let removed = false;
      document.querySelectorAll('main a[href^="cours/"]').forEach(link => {
        const match = link.getAttribute('href').match(/^cours\/([^/]+)\//);
        if (!match || !hidden.has(decodeURIComponent(match[1]))) return;
        (link.closest('.course-card, .home-game, li') || link).remove();
        removed = true;
      });
      if (removed) document.dispatchEvent(new Event('sw:courses-hidden'));
    };
    apply();
    // Les parcours et le catalogue sont complétés après coup depuis la base.
    new MutationObserver(apply).observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
  }
  run().catch(error => console.info('[SpriteWorks] Publication non vérifiée :', error.message));
})();
