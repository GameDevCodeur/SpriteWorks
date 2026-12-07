/* Boîtes d’édition HTML/CSS interactives pour les exemples du chapitre 1. */
(function(){
'use strict';
document.querySelectorAll('.css-example-editor').forEach(function(box){
 var html=box.querySelector('[data-code="html"]'),css=box.querySelector('[data-code="css"]'),frame=box.querySelector('.cee-preview'),status=box.querySelector('.cee-status');
 var initialHTML=html.value,initialCSS=css.value;
 box.querySelectorAll('.cee-tab').forEach(function(tab){tab.addEventListener('click',function(){
  var key=tab.getAttribute('data-tab');
  box.querySelectorAll('.cee-tab').forEach(function(t){var active=t===tab;t.classList.toggle('is-active',active);t.setAttribute('aria-pressed',String(active));});
  box.querySelectorAll('.cee-code').forEach(function(area){area.classList.toggle('is-active',area.getAttribute('data-code')===key);});
 });});
 function execute(){
  var source='<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{font-family:Arial,sans-serif;color:#222;padding:8px}'+css.value+'</style></head><body>'+html.value+'</body></html>';
  frame.srcdoc=source;status.textContent='✔ Aperçu mis à jour avec les contenus de index.html (extrait du body) et style.css.';
 }
 box.querySelector('.cee-run').addEventListener('click',execute);
 box.querySelector('.cee-reset').addEventListener('click',function(){html.value=initialHTML;css.value=initialCSS;execute();status.textContent='Code initial rétabli et aperçu relancé.';});
 [html,css].forEach(function(area){area.addEventListener('keydown',function(event){if((event.ctrlKey||event.metaKey)&&event.key==='Enter'){event.preventDefault();execute();}if(event.key==='Tab'&&!event.shiftKey){event.preventDefault();area.setRangeText('  ',area.selectionStart,area.selectionEnd,'end');}});});
 execute();
});
})();