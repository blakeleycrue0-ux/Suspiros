/* Fills the company details into the legal pages. */
(function () {
  var co = window.SUSPIROS_CO || {};
  document.querySelectorAll('[data-co]').forEach(function (el) {
    var v = co[el.getAttribute('data-co')];
    if (v) { el.textContent = v; el.classList.remove('co-missing'); return; }
    var label = el.getAttribute('data-l') || el.getAttribute('data-co');
    el.textContent = '[' + label + ']';
    el.classList.add('co-missing');
  });
  document.querySelectorAll('[data-co-show]').forEach(function (el) {
    el.hidden = !co[el.getAttribute('data-co-show')];
  });
  document.querySelectorAll('[data-co-hide]').forEach(function (el) {
    el.hidden = !!co[el.getAttribute('data-co-hide')];
  });
})();
