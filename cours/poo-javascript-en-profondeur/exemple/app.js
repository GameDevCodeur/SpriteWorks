'use strict';

class Mission {
  #id;
  #titre;
  #priorite;
  #terminee;

  constructor(id, titre, priorite = 'normal') {
    this.#id = id;
    this.#titre = titre;
    this.#priorite = priorite === 'haute' ? 'haute' : 'normal';
    this.#terminee = false;
  }

  get id() { return this.#id; }
  get titre() { return this.#titre; }
  get priorite() { return this.#priorite; }
  get terminee() { return this.#terminee; }

  basculer() {
    this.#terminee = !this.#terminee;
  }
}

class FiltreStrategy {
  filtrer(missions) { return missions; }
}

class FiltreActives extends FiltreStrategy {
  filtrer(missions) { return missions.filter(m => !m.terminee); }
}

class FiltreTerminees extends FiltreStrategy {
  filtrer(missions) { return missions.filter(m => m.terminee); }
}

class AtelierMissions {
  #missions = [];
  #nextId = 1;
  #strategie = new FiltreStrategy();

  ajouter(titre, priorite = 'normal') {
    const propre = titre.trim();
    if (!propre) return;
    this.#missions.push(new Mission(this.#nextId++, propre, priorite));
  }

  basculer(id) {
    const cible = this.#missions.find(m => m.id === id);
    if (cible) cible.basculer();
  }

  supprimer(id) {
    this.#missions = this.#missions.filter(m => m.id !== id);
  }

  definirFiltre(mode) {
    if (mode === 'active') this.#strategie = new FiltreActives();
    else if (mode === 'done') this.#strategie = new FiltreTerminees();
    else this.#strategie = new FiltreStrategy();
  }

  get statistiques() {
    const total = this.#missions.length;
    const faites = this.#missions.filter(m => m.terminee).length;
    return `${faites} / ${total} terminées`;
  }

  get missionsVisibles() {
    return this.#strategie.filtrer(this.#missions);
  }
}

const atelier = new AtelierMissions();
atelier.ajouter('Concevoir les classes Mission & AtelierMissions', 'haute');
atelier.ajouter('Appliquer la stratégie de filtrage', 'normal');

const form = document.getElementById('missionForm');
const input = document.getElementById('missionInput');
const prioritySelect = document.getElementById('prioritySelect');
const listEl = document.getElementById('missionList');
const statsEl = document.getElementById('stats');
const filterButtons = document.querySelectorAll('.filters button');

function render() {
  statsEl.textContent = atelier.statistiques;
  const visibles = atelier.missionsVisibles;

  listEl.innerHTML = visibles.map(m => `
    <li class="mission-item ${m.terminee ? 'done' : ''}">
      <div>
        <span class="mission-title">${escapeHtml(m.titre)}</span>
        ${m.priorite === 'haute' ? '<span class="tag-haute">Haute</span>' : ''}
      </div>
      <div class="actions">
        <button type="button" data-action="toggle" data-id="${m.id}">${m.terminee ? 'Réouvrir' : 'Terminer'}</button>
        <button type="button" data-action="delete" data-id="${m.id}">Suppr.</button>
      </div>
    </li>
  `).join('') || '<li class="mission-item"><span class="mission-title">Aucune mission dans cette vue.</span></li>';
}

function escapeHtml(str) {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  atelier.ajouter(input.value, prioritySelect.value);
  input.value = '';
  input.focus();
  render();
});

filterButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    filterButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    atelier.definirFiltre(btn.dataset.filter);
    render();
  });
});

listEl.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  if (btn.dataset.action === 'toggle') atelier.basculer(id);
  if (btn.dataset.action === 'delete') atelier.supprimer(id);
  render();
});

render();
