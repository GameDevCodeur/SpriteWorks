/* SpriteWorks V2.4.1 — accès visible aux quiz et exercices sur toutes les pages des cours concernés. */
(function(){
  'use strict';
  if(location.pathname.endsWith('/cours/pong-en-profondeur/exemple/index.html')) return; /* pas de carte quiz/exercices dans la page de démonstration Pong */
  var match=location.pathname.match(/\/cours\/([^/]+)(?:\/|$)/);
  if(!match) return;
  var slug; try { slug=decodeURIComponent(match[1]); } catch(e) { slug=match[1]; }
  var supported=['html5-pour-debutants','css-en-profondeur','javascript-en-profondeur','pong-en-profondeur','tetris-en-profondeur'];
  if(supported.indexOf(slug)===-1) return;
  if(document.querySelector('[data-v24-activities-link]')) return;
  var courseRoot='/cours/'+match[1]+'/';
  var relative=location.pathname.slice(location.pathname.indexOf(courseRoot)+courseRoot.length);
  var depth=relative ? relative.split('/').filter(Boolean).length : 0;
  var prefix='../'.repeat(depth+1);
  /* Phase 2 : style dans css/style.css (.activities-link). Affiché sous le titre de la page
     de présentation du cours, jamais dans les chapitres. */
  var aside=document.createElement('aside');
  aside.className='activities-link';
  aside.setAttribute('data-v24-activities-link','');
  var p=document.createElement('p');
  p.innerHTML='<strong>Vérifiez vos acquis</strong>Quiz et exercice corrigés automatiquement pour cette formation.';
  var a=document.createElement('a');
  a.className='btn btn-outline btn-sm';
  a.href=prefix+'activites.html?course='+encodeURIComponent(slug);
  a.textContent='Faire le quiz et les exercices →';
  aside.appendChild(p); aside.appendChild(a);
  if(document.querySelector('.lesson .callout.gate')) return; /* module verrouillé */
  if(/\/chapitres\//.test(location.pathname)) return; /* pas de carte dans les chapitres */
  var nav=document.querySelector('.lesson-nav');
  var header=document.querySelector('main .section-header');
  var main=document.querySelector('main');
  if(nav) nav.parentNode.insertBefore(aside,nav);
  else if(header) header.parentNode.insertBefore(aside,header.nextSibling);
  else if(main) main.insertBefore(aside,main.firstChild);
})();
