// Accordéon FAQ
document.querySelectorAll('.faq-question').forEach((questionBtn) => {
  questionBtn.addEventListener('click', () => {
    const item = questionBtn.closest('.faq-item');
    const isOpen = item.classList.contains('open');

    document.querySelectorAll('.faq-item').forEach((el) => {
      el.classList.remove('open');
      el.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
    });

    if (!isOpen) {
      item.classList.add('open');
      questionBtn.setAttribute('aria-expanded', 'true');
    }
  });
});
