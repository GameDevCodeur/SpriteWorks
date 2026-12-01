/* SpriteWorks — liens de don PayPal (montant libre, choisi par le donateur sur PayPal). */
(function () {
  var cfg = window.SW_DONS || {};
  var params = new URLSearchParams();
  if (cfg.hostedButtonId) {
    params.set('hosted_button_id', cfg.hostedButtonId);
  } else if (cfg.business) {
    params.set('business', cfg.business);
    params.set('currency_code', cfg.devise || 'EUR');
    if (cfg.libelle) params.set('item_name', cfg.libelle);
  }
  var url = params.toString() ? 'https://www.paypal.com/donate/?' + params.toString() : null;
  document.querySelectorAll('[data-don-paypal]').forEach(function (link) {
    if (url) {
      link.href = url;
      link.hidden = false;
    } else {
      link.hidden = true;
    }
  });
  document.querySelectorAll('[data-don-indisponible]').forEach(function (el) { el.hidden = !!url; });
})();
