/* SpriteWorks — copie des solutions d'exercices HTML5. */
(function () {
  'use strict';

  function makeButton(label) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'solution-copy-btn';
    button.textContent = label;
    return button;
  }

  function isHTML(source) {
    return /<\/?(?:!doctype|html|head|body|h[1-6]|p|div|section|main|header|footer|ul|ol|li|a|img|table|form|input|button|canvas|meta|title|script|style|strong|em|span|label|br|hr|figure|blockquote|picture|video|audio|iframe)\b/i.test(source);
  }

  function escapeAttribute(value) {
    return String(value || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  function completeHTML(source) {
    if (/^\s*<!doctype\s+html/i.test(source) || /<html\b/i.test(source)) return source;

    var lang = document.documentElement.lang || 'fr';
    var title = document.title.replace(/\s*[·|—-].*$/, '').trim() || 'Mon exercice HTML5';
    var base = new URL('.', document.baseURI).href;

    // Conserve la résolution des chemins relatifs (images, médias…) du chapitre
    // lorsque l'apprenant enregistre le HTML complet dans un autre dossier.
    return '<!DOCTYPE html>\n' +
      '<html lang="' + escapeAttribute(lang) + '">\n' +
      '<head>\n' +
      '  <meta charset="UTF-8">\n' +
      '  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
      '  <base href="' + escapeAttribute(base) + '">\n' +
      '  <title>' + title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</title>\n' +
      '</head>\n' +
      '<body>\n' +
      source.replace(/^\s+|\s+$/g, '') + '\n' +
      '</body>\n</html>\n';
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
    var originalLabel = button.textContent;
    function finish(ok) {
      button.textContent = ok ? 'Copié !' : 'Copie impossible';
      button.classList.toggle('is-copied', ok);
      window.setTimeout(function () {
        button.textContent = originalLabel;
        button.classList.remove('is-copied');
      }, 1800);
    }

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(source)
        .then(function () { finish(true); })
        .catch(function () { finish(fallbackCopy(source)); });
    } else {
      finish(fallbackCopy(source));
    }
  }

  document.querySelectorAll('.exo-sol .code-block').forEach(function (block) {
    var code = block.querySelector('pre code');
    if (!code || block.querySelector('.solution-copy-actions')) return;

    var solution = code.textContent.replace(/\n+$/, '');
    var actions = document.createElement('div');
    actions.className = 'solution-copy-actions';

    var copySolution = makeButton('Copier la solution');
    copySolution.addEventListener('click', function () {
      copy(copySolution, solution);
    });
    actions.appendChild(copySolution);

    if (isHTML(solution)) {
      var copyComplete = makeButton('Copier le HTML complet');
      copyComplete.addEventListener('click', function () {
        copy(copyComplete, completeHTML(solution));
      });
      actions.appendChild(copyComplete);
    }

    var header = block.querySelector('.code-head');
    if (header) header.appendChild(actions);
    else block.insertBefore(actions, block.firstChild);
  });
})();
