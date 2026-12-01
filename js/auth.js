/* SpriteWorks — authentification Supabase (email + mot de passe). */
(function () {
  const root = document.getElementById('authPanel');
  if (!root || !window.SpriteWorksDB) return;
  const status = document.getElementById('authStatus');
  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');
  const logoutButton = document.getElementById('logoutButton');
  const accountView = document.getElementById('accountView');
  const authForms = document.getElementById('authForms');
  const emailView = document.getElementById('accountEmail');
  const nameInput = document.getElementById('displayName');
  const profileForm = document.getElementById('profileForm');
  const message = (text, error = false) => { if (status) { status.textContent = text; status.dataset.error = error ? 'true' : 'false'; } };
  /* Efface toutes les données SpriteWorks gardées dans ce navigateur */
  window.SpriteWorksPurgeLocal = function () {
    const ours = k => /^(spriteworks|sw[-_.]|sb-|supabase)/i.test(k) || k === 'prefs' || k === 'taches-v1';
    [window.localStorage, window.sessionStorage].forEach(store => {
      try { Object.keys(store).filter(ours).forEach(k => store.removeItem(k)); } catch (_) {}
    });
  };
  if (new URLSearchParams(location.search).get('compte') === 'supprime') {
    window.SpriteWorksPurgeLocal();
    message('Votre compte et toutes vos données ont été supprimés. Merci d’avoir utilisé SpriteWorks.');
  }
  /* Retour vers la page d'origine (ex. examen.html?cours=…) : uniquement une page du site. */
  const back = (() => { const r = new URLSearchParams(location.search).get('retour') || ''; return /^[a-z0-9-]+\.html(\?[a-zA-Z0-9=&%._-]*)?$/.test(r) ? r : ''; })();
  const goBack = () => { if (back) setTimeout(() => location.assign(back), 600); };
  const client = window.SpriteWorksDB.getClient();
  function showSession(session) {
    const user = session && session.user;
    accountView.hidden = !user;
    authForms.hidden = !!user;
    if (user) {
      emailView.textContent = user.email || '';
      nameInput.value = user.user_metadata?.display_name || '';
    }
    document.dispatchEvent(new CustomEvent('spriteworks:auth', { detail: { user: user || null } }));
  }
  client.then(db => {
    db.auth.getSession().then(({ data }) => showSession(data.session));
    db.auth.onAuthStateChange((_event, session) => showSession(session));
    loginForm?.addEventListener('submit', async event => {
      event.preventDefault(); const button = loginForm.querySelector('button[type="submit"]'); button.disabled = true;
      const form = new FormData(loginForm);
      const { error } = await db.auth.signInWithPassword({ email: form.get('email'), password: form.get('password') });
      button.disabled = false; message(error ? error.message : 'Connexion réussie. Bienvenue !', !!error);
      if (!error) goBack();
    });
    signupForm?.addEventListener('submit', async event => {
      event.preventDefault(); const button = signupForm.querySelector('button[type="submit"]'); button.disabled = true;
      const form = new FormData(signupForm);
      const { data, error } = await db.auth.signUp({ email: form.get('email'), password: form.get('password'), options: { data: { display_name: form.get('display_name') } } });
      button.disabled = false;
      message(error ? error.message : (data.session ? 'Compte créé et connecté.' : 'Compte créé. Vérifie ta boîte mail pour confirmer ton adresse.'));
    });
    logoutButton?.addEventListener('click', async () => { const { error } = await db.auth.signOut(); message(error ? error.message : 'Tu es déconnecté.', !!error); });
    profileForm?.addEventListener('submit', async event => {
      event.preventDefault(); const { error } = await db.auth.updateUser({ data: { display_name: nameInput.value.trim() } });
      message(error ? error.message : 'Profil mis à jour.', !!error);
      if (!error) goBack();
    });
    document.getElementById('forgotPassword')?.addEventListener('click', async () => {
      const email = loginForm?.elements.email.value.trim();
      if (!email) return message('Saisis ton adresse e-mail dans le formulaire de connexion.', true);
      const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      message(error ? error.message : 'Si cette adresse possède un compte, un lien de réinitialisation vient d’être envoyé.', !!error);
    });
    /* Suppression complète du compte : base de données puis navigateur */
    const deleteForm = document.getElementById('deleteAccountForm');
    const deleteInput = document.getElementById('deleteConfirm');
    const deleteButton = deleteForm?.querySelector('button[type="submit"]');
    deleteInput?.addEventListener('input', () => { deleteButton.disabled = deleteInput.value.trim().toUpperCase() !== 'SUPPRIMER'; });
    deleteForm?.addEventListener('submit', async event => {
      event.preventDefault();
      if (deleteInput.value.trim().toUpperCase() !== 'SUPPRIMER') return;
      if (!window.confirm('Supprimer définitivement votre compte SpriteWorks et toutes vos données ? Cette action est irréversible.')) return;
      deleteButton.disabled = true; deleteButton.textContent = 'Suppression en cours…';
      const { error } = await db.rpc('sw_delete_my_account');
      if (error) {
        deleteButton.disabled = false; deleteButton.textContent = 'Supprimer définitivement mon compte';
        return message('La suppression a échoué : ' + error.message, true);
      }
      try { await db.auth.signOut({ scope: 'local' }); } catch (_) {}
      window.SpriteWorksPurgeLocal();
      location.replace('connexion.html?compte=supprime');
    });
    document.querySelectorAll('[data-auth-tab]').forEach(button => button.addEventListener('click', () => {
      const signup = button.dataset.authTab === 'signup';
      loginForm.hidden = signup; signupForm.hidden = !signup;
      document.querySelectorAll('[data-auth-tab]').forEach(tab => tab.classList.toggle('active', tab === button));
    }));
  }).catch(error => message('Connexion au service indisponible : ' + error.message, true));
})();
