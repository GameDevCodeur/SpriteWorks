'use strict';

const STORAGE_KEY = 'taches-v1';

// localStorage peut être indisponible (navigation privée, cadre isolé...) :
// on prévoit alors un repli en mémoire.
const storage = (() => {
  try {
    localStorage.setItem('__test', '1');
    localStorage.removeItem('__test');
    return localStorage;
  } catch (error) {
    const memory = {};
    return {
      getItem: (key) => (key in memory ? memory[key] : null),
      setItem: (key, value) => { memory[key] = String(value); },
    };
  }
})();

const form = document.getElementById('form');
const input = document.getElementById('input');
const list = document.getElementById('list');
const count = document.getElementById('count');
const clearButton = document.getElementById('clear');

let tasks = load();

function load() {
  try {
    return JSON.parse(storage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

function save() {
  storage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function render() {
  list.textContent = '';

  for (const task of tasks) {
    const li = document.createElement('li');
    li.className = 'item' + (task.done ? ' item--done' : '');
    li.dataset.id = task.id;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.done;
    checkbox.setAttribute('aria-label', 'Terminée : ' + task.text);

    const label = document.createElement('span');
    label.textContent = task.text;   // textContent : le texte saisi n'est jamais interprété comme du HTML

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove';
    remove.textContent = '×';
    remove.setAttribute('aria-label', 'Supprimer : ' + task.text);

    li.append(checkbox, label, remove);
    list.append(li);
  }

  const left = tasks.filter((task) => !task.done).length;
  if (left === 0) {
    count.textContent = 'Rien à faire !';
  } else {
    count.textContent = left + (left > 1 ? ' tâches restantes' : ' tâche restante');
  }
  clearButton.hidden = !tasks.some((task) => task.done);
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  tasks.push({ id: Date.now(), text, done: false });
  input.value = '';
  save();
  render();
});

// Délégation d'événements : un seul écouteur pour toute la liste
list.addEventListener('click', (event) => {
  const li = event.target.closest('.item');
  if (!li) return;
  const id = Number(li.dataset.id);

  if (event.target.matches('.remove')) {
    tasks = tasks.filter((task) => task.id !== id);
  } else if (event.target.matches('input[type="checkbox"]')) {
    const task = tasks.find((task) => task.id === id);
    task.done = event.target.checked;
  } else {
    return;
  }
  save();
  render();
});

clearButton.addEventListener('click', () => {
  tasks = tasks.filter((task) => !task.done);
  save();
  render();
});

render();
