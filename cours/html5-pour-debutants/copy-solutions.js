/* SpriteWorks — copie des solutions d'exercices HTML5. */
(function () {
  'use strict';
  var TEMPLATE = '<!DOCTYPE html>\n<html lang="fr">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>Mon exercice HTML5</title>\n</head>\n<body>\n';
  var END = '\n</body>\n</html>\n';

  function makeButton(label, kind) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'solution-copy-btn';
    button.dataset.copyKind = kind;
    button.textContent = label;
    return button;
  }
  function isHTML(source) {
    return /<\/?(?:!doctype|html|head|body|h[1-6]|p|div|section|main|header|footer|ul|ol|li|a|img|table|form|input|button|canvas|meta|title|script|style|strong|em|span|label|br|hr|figure|blockquote)\b/i.test(source);
  }
  function completeHTML(source) {
    if (/^\s*<!doctype\s+html/i.test(source) || /<html\b/i.test(source)) return source;
    return TEMPLATE + source.replace(/^\s+|\s+$/g, '') + END;
  }
  function fallbackCopy(source) {
    var area = document.createElement('textarea');
    area.value = source;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    area.remove();
    return ok;
  }
  function copy(button, source) {
    var old = button.textContent;
    function done(ok) {
      button.textContent = ok ? 'Copié !' : 'Copie impossible';
      button.classList.toggle('is-copied', ok);
      window.setTimeout(function () {
        button.textContent = old;
        button.classList.remove('is-copied');
      }, 1800);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(source).then(function () { done(true); }).catch(function () { done(fallbackCopy(source)); });
    } else {
      done(fallbackCopy(source));
    }
  }
  document.querySelectorAll('.exo-sol .code-block').forEach(function (block) {
    var code = block.querySelector('pre code');
    if (!code || block.querySelector('.solution-copy-actions')) return;
    var source = code.textContent.replace(/\n+$/, '');
    var actions = document.createElement('div');
    actions.className = 'solution-copy-actions';
    var copyCode = makeButton('Copier la solution', 'fragment');
    copyCode.addEventListener('click', function () { copy(copyCode, source); });
    actions.appendChild(copyCode);
    if (isHTML(source)) {
      var copyPage = makeButton('Copier le HTML complet', 'document');
      copyPage.addEventListener('click', function () { copy(copyPage, completeHTML(source)); });
      actions.appendChild(copyPage);
    }
    var head = block.querySelector('.code-head');
    if (head) head.appendChild(actions);
    else block.insertBefore(actions, block.firstChild);
  });
})();