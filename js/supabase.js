/* SpriteWorks — client Supabase public de PRÉPRODUCTION.
   Cette branche ne doit jamais pointer vers le projet de production.
   La clé publishable est destinée au navigateur ; la sécurité repose sur RLS. */
(function () {
  const CONFIG = {
    url: 'https://dzdyhjsxtqlddvkqfrar.supabase.co',
    anonKey: 'sb_publishable_dnH8gOjBexvUjGo2Ah553g_bXuIm8Lx'
  };
  let clientPromise;
  window.SpriteWorksDB = {
    config: CONFIG,
    getClient: function () {
      if (!window.supabase || !window.supabase.createClient) {
        return Promise.reject(new Error('La bibliothèque Supabase n’est pas chargée.'));
      }
      if (!clientPromise) clientPromise = Promise.resolve(window.supabase.createClient(CONFIG.url, CONFIG.anonKey));
      return clientPromise;
    }
  };
})();
