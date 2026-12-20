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

  /* Le script est servi depuis <racine-du-site>/js/. On déduit la racine
     depuis son URL réelle : cela conserve le préfixe /SpriteWorks/ de GitHub Pages. */
  var script=document.currentScript;
  if(!script || !script.src) return;
  var siteRoot=new URL('../', script.src);
  var activitiesUrl=new URL('activites.html', siteRoot);

  var aside=document.createElement('aside');
  aside.className='activities-link';
  aside.setAttribute('data-v24-activities-link','');
  var p=document.createElement('p');
  p.innerHTML='<strong>Vérifiez vos acquis</strong>Quiz et exercice corrigés automatiquement pour cette formation.';
  var a=document.createElement('a');
  a.className='btn btn-outline btn-sm';
  activitiesUrl.searchParams.set('course', slug);
  a.href=activitiesUrl.href;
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
