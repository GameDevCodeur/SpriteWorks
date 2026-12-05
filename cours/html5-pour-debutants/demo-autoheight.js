/* Cadres « Résultat dans le navigateur » : hauteur ajustée au contenu (plus de texte coupé sur mobile).
   Chaque cadre reste isolé (sandbox sans allow-same-origin : il ne peut ni lire ni modifier la page).
   On y ajoute seulement un petit script qui envoie la hauteur de son contenu à la page.
   Sans JavaScript, la hauteur fixe d'origine (attribut style) reste utilisée. */
(function () {
  'use strict';
  var frames = Array.prototype.slice.call(document.querySelectorAll('.demo iframe[srcdoc]'));
  if (!frames.length || !window.postMessage) return;

  var probe = '<script>(function(){' +
    'function h(){var b=document.body;if(!b)return;var c=getComputedStyle(b);' +
    'var v=Math.ceil(b.getBoundingClientRect().height+parseFloat(c.marginTop||0)+parseFloat(c.marginBottom||0));' +
    'parent.postMessage({swDemoHeight:v},"*");}' +
    'addEventListener("load",h);setTimeout(h,50);setTimeout(h,600);' +
    'if(window.ResizeObserver&&document.body)new ResizeObserver(h).observe(document.body);' +
    '})();<\/script>';

  frames.forEach(function (f) {
    var src = f.getAttribute('srcdoc') || '';
    if (src.indexOf('swDemoHeight') !== -1) return;
    var sb = (f.getAttribute('sandbox') || '').split(/\s+/).filter(Boolean);
    if (sb.indexOf('allow-same-origin') !== -1) return;          // jamais allow-scripts + allow-same-origin
    if (sb.indexOf('allow-scripts') === -1) sb.push('allow-scripts');
    f.setAttribute('sandbox', sb.join(' '));
    f.setAttribute('srcdoc', /<\/body>/i.test(src) ? src.replace(/<\/body>(?![\s\S]*<\/body>)/i, probe + '</body>') : src + probe);
  });

  window.addEventListener('message', function (e) {
    var d = e.data;
    if (!d || typeof d.swDemoHeight !== 'number' || !isFinite(d.swDemoHeight)) return;
    for (var i = 0; i < frames.length; i++) {
      if (frames[i].contentWindow === e.source) {
        var h = Math.min(Math.max(d.swDemoHeight + 6, 60), 2400);
        if (Math.abs((parseFloat(frames[i].style.height) || 0) - h) > 2) frames[i].style.height = h + 'px';
        break;
      }
    }
  });
})();
