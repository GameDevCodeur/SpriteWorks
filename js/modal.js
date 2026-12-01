// Modale partagée (programmes des cours + astuces du blog)
const modal = document.getElementById('syllabusModal');
const modalKicker = document.getElementById('modalKicker');
const modalTitle = document.getElementById('modalTitle');
const modalList = document.getElementById('modalList');
const modalArticleBody = document.getElementById('modalArticleBody');
const closeModal = document.getElementById('closeModal');

// Délégation : fonctionne aussi pour les cartes créées dynamiquement par catalogue.js
document.addEventListener('click', (event) => {
  const btn = event.target.closest('.syllabus-btn');
  if (!btn) return;

  // Le titre et le programme sont portés par le bouton ; la carte sert de secours.
  const card = btn.closest('.course-card');
  const pick = (name) => btn.getAttribute(name) || (card && card.getAttribute(name)) || '';
  const title = pick('data-title');
  const modules = pick('data-syllabus').split('|').filter(Boolean);
  if (!modal || !modules.length) return;

  modalKicker.textContent = 'Contenu de la formation';
  modalTitle.textContent = title;
  modalArticleBody.style.display = 'none';
  modalList.style.display = 'flex';
  modalList.textContent = '';
  modules.forEach((item) => {
    const parts = item.split(' : ');
    const li = document.createElement('li');
    const strong = document.createElement('strong');
    strong.textContent = parts[0] + ' :';
    li.appendChild(strong);
    li.appendChild(document.createTextNode(' ' + (parts[1] || '')));
    modalList.appendChild(li);
  });

  modal.classList.add('open');
});

document.querySelectorAll('.read-article-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    modalKicker.textContent = 'Astuce technique SpriteWorks';
    modalTitle.textContent = btn.getAttribute('data-article-title');
    modalList.style.display = 'none';
    modalArticleBody.style.display = 'block';
    modalArticleBody.textContent = btn.getAttribute('data-article-body');

    modal.classList.add('open');
  });
});

if (closeModal) closeModal.addEventListener('click', () => modal.classList.remove('open'));
if (modal) modal.addEventListener('click', (e) => {
  if (e.target === modal) modal.classList.remove('open');
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modal) modal.classList.remove('open');
});
