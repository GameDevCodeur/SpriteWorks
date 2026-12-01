/* SpriteWorks — client Supabase public. La clé publishable est destinée au navigateur.
   La sécurité des données repose sur les politiques RLS définies dans Supabase. */
(function () {
  const CONFIG = {
    url: 'https://famsnjyemoyxilqfwxsf.supabase.co',
    anonKey: 'sb_publishable_6nzJ0v78q9EP1cl-m7Jvgg_wGWKtOsp'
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
