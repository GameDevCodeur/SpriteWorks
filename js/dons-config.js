/* SpriteWorks — configuration du bouton de don PayPal.
   Renseignez UNE des deux valeurs, puis envoyez ce fichier sur le serveur.

   - Compte PayPal Business : créez un bouton « Faire un don » sur
     https://www.paypal.com/donate/buttons (montant libre), puis copiez la valeur
     hosted_button_id du code généré dans hostedButtonId.
   - Compte PayPal personnel : indiquez dans business votre identifiant de compte
     marchand (Paramètres du compte > Informations professionnelles) plutôt que votre
     adresse e-mail, qui serait visible par tous dans ce fichier.

   Tant que les deux valeurs sont vides, la page Soutenir affiche « bientôt disponible ». */
window.SW_DONS = {
  hostedButtonId: '22XUREHCRUL8S',
  business: '',
  devise: 'EUR',
  libelle: 'Soutien à SpriteWorks Academy'
};
