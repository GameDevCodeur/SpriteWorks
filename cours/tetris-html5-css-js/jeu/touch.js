'use strict';

// Commandes tactiles : chaque bouton simule l'appui sur la touche indiquée dans data-key.
// Le jeu (tetris.js) n'a donc pas besoin de savoir si l'on joue au clavier ou au doigt.
document.querySelectorAll('.touch button').forEach((button) => {
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();   // pas de zoom, pas de sélection de texte
    document.dispatchEvent(new KeyboardEvent('keydown', {
      code: button.dataset.key,
      bubbles: true,
      cancelable: true,
    }));
  });
});
