// Galerie de projets : construite à partir du répertoire projets/
//   projets/projets.json        -> liste des projets (un nom de dossier par projet)
//   projets/<nom>/projet.json   -> informations du projet
// Pour ajouter un projet : créer son dossier avec projet.json et index.html,
// puis ajouter son nom dans projets/projets.json.
// Si le chargement échoue (ouverture directe du fichier, sans serveur),
// les cartes écrites dans projets.html restent affichées.
(function () {
  const grid = document.getElementById('projectsGrid');
  if (!grid) return;

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    Object.keys(attrs || {}).forEach((key) => node.setAttribute(key, attrs[key]));
    (children || []).forEach((child) => {
      node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    });
    return node;
  }

  // Description : le titre du cours est mis en italique
  function describe(project) {
    const text = project.description || '';
    const title = project.courseTitle;
    const index = title ? text.indexOf(title) : -1;
    if (index === -1) return [text];
    return [text.slice(0, index), el('em', {}, [title]), text.slice(index + title.length)];
  }

  function card(project) {
    const href = 'projets/' + project.slug + '/index.html';
    return el('article', { class: 'project-card' }, [
      el('div', { class: 'project-thumb' }, [
        el('a', { href: href, class: 'thumb-preview' }, ['[ ' + project.thumb + ' ]']),
      ]),
      el('div', { class: 'project-body' }, [
        el('h3', {}, [el('a', { href: href }, [project.title])]),
        el('p', {}, describe(project)),
        el('div', { class: 'project-footer' }, [
          el('span', {}, [project.tech]),
          el('a', { href: href }, ['Voir le projet →']),
        ]),
      ]),
    ]);
  }

  function load(url) {
    return fetch(url).then((response) => {
      if (!response.ok) throw new Error(url + ' : ' + response.status);
      return response.json();
    });
  }

  load('projets/projets.json')
    .then((manifest) =>
      Promise.all(manifest.projets.map((slug) =>
        load('projets/' + slug + '/projet.json').then((data) => Object.assign({ slug: slug }, data))
      ))
    )
    .then((projects) => {
      if (projects.length === 0) return;
      grid.textContent = '';
      projects.forEach((project) => grid.appendChild(card(project)));
    })
    .catch((error) => console.warn('Galerie : cartes statiques conservées.', error.message));
})();
