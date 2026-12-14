/* "Ask us a question": searches the text of this website only and links to the page.
   It never writes an answer of its own: every result is text that already exists on the site. */
(function () {
  var PAGES = [
    { url: 'about.html', label: function (d) { return d['nav.about']; } },
    { url: 'programme.html', label: function (d) { return d['nav.program']; } },
    { url: 'team.html', label: function (d) { return d['nav.team']; } },
    { url: 'life.html', label: function (d) { return d['nav.life']; } },
    { url: 'family.html', label: function (d) { return d['nav.family']; } },
    { url: 'detox.html', label: function (d) { return d['svc.detox.title']; } },
    { url: 'alcohol.html', label: function (d) { return d['svc.alcohol.title']; } },
    { url: 'drugs.html', label: function (d) { return d['svc.drugs.title']; } },
    { url: 'aftercare.html', label: function (d) { return d['svc.aftercare.title']; } },
    { url: 'faq.html', label: function (d) { return d['nav.faq']; } },
    { url: 'contact.html', label: function (d) { return d['nav.contact']; } },
    { url: 'legal-notice.html', label: function (d) { return d['footer.legal']; } },
    { url: 'privacy.html', label: function (d) { return d['footer.privacy']; } },
    { url: 'cookies.html', label: function (d) { return d['footer.cookies']; } },
    { url: 'index.html', label: function (d) { return 'Suspiros'; } }
  ];

  var UI = {
    en: { open: 'Search', title: 'Search', ph: 'What are you looking for?', none: 'We could not find anything about that. Get in touch and we will help you directly.', contact: 'Contact us', read: 'Read more', loading: 'Searching…', urgent: 'If this is an emergency, call 112.', tryLabel: 'Popular', s: ['Is it confidential?', 'How long does treatment last?', 'Can my family visit?'] },
    es: { open: 'Buscar', title: 'Buscar', ph: '¿Qué estás buscando?', none: 'No hemos encontrado nada sobre eso. Escríbenos y te ayudamos directamente.', contact: 'Contactar', read: 'Leer más', loading: 'Buscando…', urgent: 'Si es una emergencia, llama al 112.', tryLabel: 'Frecuentes', s: ['¿Es confidencial?', '¿Cuánto dura el tratamiento?', '¿Puede visitarme mi familia?'] },
    de: { open: 'Suche', title: 'Suche', ph: 'Wonach suchst du?', none: 'Dazu haben wir nichts gefunden. Melde dich bei uns, wir helfen dir direkt weiter.', contact: 'Kontakt aufnehmen', read: 'Weiterlesen', loading: 'Suche läuft…', urgent: 'Im Notfall wähle die 112.', tryLabel: 'Häufig gesucht', s: ['Ist das vertraulich?', 'Wie lange dauert die Behandlung?', 'Kann meine Familie mich besuchen?'] }
  };

  var STOP = {};
  ('the and for are but not you your yours our ours his her its they them their what which who whom whose when where why how can could will would shall should may might must does did doing have has had having this that these those there here with without from into onto about over under than then too very just also any some such only own same more most much many other another each every been being was were get got let its yes no one two ' +
   'que los las del por con para una uno unos unas como mas pero sus les nos hay son ser esta este esto estos estas ese eso esas esos cual cuales quien cuando donde porque cuanto cuanta tiene tienen puede pueden puedo hace hacer ' +
   'der die das den dem des und oder aber nicht mit von für auf ist sind war wird werden kann können ich du er sie wir ihr was wie wann wo warum welche ein eine einen einem einer eines auch noch schon nur sehr ').split(' ').forEach(function (w) { if (w) STOP[w] = 1; });

  var cache = {};           // lang -> promise of chunk list
  var panel, input, results, lastLang;

  function lang() { var l = (document.documentElement.lang || 'en').slice(0, 2); return UI[l] ? l : 'en'; }
  function dict(l) { var d = (window.I18N && I18N[l]) || {}, en = (window.I18N && I18N.en) || {}; return new Proxy(d, { get: function (t, k) { return t[k] != null ? t[k] : en[k]; } }); }
  function strip(s) { return String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
  function norm(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function stems(s, dropStop) {
    var out = [];
    norm(s).split(/[^a-z0-9]+/).forEach(function (t) {
      if (t.length < 3) return;
      if (dropStop && STOP[t]) return;
      out.push(t.length > 5 ? t.slice(0, 5) : t);
    });
    return out;
  }

  function textOf(el, d) {
    var key = el.getAttribute && el.getAttribute('data-i18n');
    if (key && d[key] != null) return strip(d[key]);
    return strip(el.textContent);
  }

  function buildChunks(l) {
    var d = dict(l);
    return Promise.all(PAGES.map(function (p) {
      return fetch(p.url, { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; }).then(function (html) {
        if (!html) return [];
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var root = doc.querySelector('main') || doc.body;
        var legal = /legal|privacy|cookies/.test(p.url);
        if (legal) {
          root.querySelectorAll('.legal-doc').forEach(function (a) {
            var isEs = a.getAttribute('lang') === 'es';
            if ((l === 'es') !== isEs) a.remove();
          });
        }
        root.querySelectorAll('script,style,.preloader,.sr-only,.cookie-banner,.hero-banner').forEach(function (n) { n.remove(); });
        var label = p.label(d) || p.url;
        var chunks = [], cur = null;
        var start = function (title, id) { cur = { title: title, text: '', url: p.url + (id ? '#' + id : ''), label: label, page: p.url }; chunks.push(cur); };
        root.querySelectorAll('h1,h2,h3,h4,.faq-question,p,li').forEach(function (el) {
          if (el.closest('.l-es') && l !== 'es' || el.closest('.l-en') && l === 'es') return;
          var t = textOf(el, d);
          if (!t) return;
          var sec = el.closest('[id]');
          if (/^H[1-4]$/.test(el.tagName) || el.classList.contains('faq-question')) {
            if (el.classList.contains('faq-question')) { var sp = el.querySelector('[data-i18n]'); if (sp) t = textOf(sp, d); }
            start(t, sec && sec.id !== 'main' ? sec.id : '');
          } else {
            if (/^(Legal|Suspiros)$/i.test(t) && !cur) return;
            if (!cur) start(label, '');
            cur.text += (cur.text ? ' ' : '') + t;
          }
        });
        return chunks.filter(function (c) { return c.text.length > 25; });
      });
    })).then(function (lists) {
      var seen = {}, all = [];
      lists.forEach(function (list) { list.forEach(function (c) {
        var k = norm(c.text).slice(0, 80);
        if (seen[k]) return; seen[k] = 1;
        c.stemsTitle = {}; c.stemsText = {};
        stems(c.title).forEach(function (s) { c.stemsTitle[s] = 1; });
        stems(c.title + ' ' + c.text).forEach(function (s) { c.stemsText[s] = 1; });
        all.push(c);
      }); });
      var df = {};
      all.forEach(function (c) { Object.keys(c.stemsText).forEach(function (s) { df[s] = (df[s] || 0) + 1; }); });
      all.df = df;
      return all;
    });
  }

  function search(chunks, q) {
    var N = chunks.length, df = chunks.df;
    var all = [];
    stems(q, true).forEach(function (s) { if (all.indexOf(s) < 0) all.push(s); });
    if (!all.length) return [];
    // every meaningful word of the question counts, so a question about something the site does not mention gets no answer
    var present = all.filter(function (s) { return df[s] && df[s] < N * 0.25; });
    if (!present.length) return [];
    var idf = function (s) { return Math.log(1 + N / (1 + df[s])); };
    var scored = [];
    chunks.forEach(function (c) {
      var m = 0, hits = 0;
      present.forEach(function (s) {
        if (c.stemsText[s]) { m += idf(s) * (c.stemsTitle[s] ? 2 : 1); hits++; }
      });
      if (!hits) return;
      var coverage = hits / all.length;
      if (all.length > 1 && coverage < 0.6) return;
      var bonus = /\?\s*$/.test(c.title) ? 1.3 : 1;
      scored.push({ c: c, score: m * (0.5 + coverage) * bonus });
    });
    scored.sort(function (a, b) { return b.score - a.score; });
    if (!scored.length) return [];
    var top = scored[0].score;
    return scored.filter(function (x) { return x.score >= top * 0.6; }).slice(0, 3).map(function (x) { return x.c; });
  }

  function snippet(t, max) {
    if (t.length <= max) return t;
    var cut = t.slice(0, max); var i = cut.lastIndexOf(' ');
    return cut.slice(0, i > 0 ? i : max) + '…';
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function ensureIndex() {
    var l = lang();
    if (!cache[l]) cache[l] = buildChunks(l);
    return cache[l];
  }

  function render(q) {
    var l = lang(), u = UI[l];
    q = q.trim();
    if (!q) { results.innerHTML = ''; return; }
    results.innerHTML = '<p class="ask-loading">' + esc(u.loading) + '</p>';
    ensureIndex().then(function (chunks) {
      if (input.value.trim() !== q) return;
      var found = search(chunks, q);
      if (!found.length) {
        results.innerHTML = '<div class="ask-none"><p>' + esc(u.none) + '</p><a class="btn-primary ask-contact" href="contact.html">' + esc(u.contact) + '</a><p class="ask-urgent">' + esc(u.urgent) + '</p></div>';
        return;
      }
      results.innerHTML = found.map(function (c, i) {
        return '<article class="ask-result"><span class="ask-page">' + esc(c.label) + '</span><h3>' + esc(c.title) + '</h3><p>' + esc(snippet(c.text, i === 0 ? 420 : 240)) + '</p><a href="' + esc(c.url) + '">' + esc(u.read) + ' <span aria-hidden="true">→</span></a></article>';
      }).join('');
    });
  }

  function labels() {
    var u = UI[lang()];
    panel.querySelector('.ask-title').textContent = u.title;
    input.placeholder = u.ph;
    panel.querySelector('.ask-try').textContent = u.tryLabel;
    var chips = panel.querySelectorAll('.ask-chip');
    u.s.forEach(function (s, i) { chips[i].textContent = s; });
    document.querySelectorAll('.ask-open').forEach(function (b) { b.setAttribute('aria-label', u.open); var sp = b.querySelector('.ask-open-text'); if (sp) sp.textContent = u.open; });
    lastLang = lang();
  }

  function open() {
    if (lastLang !== lang()) { labels(); results.innerHTML = ''; }
    document.body.classList.remove('menu-open');
    var mm = document.getElementById('mobileMenu'); if (mm) mm.classList.remove('is-open');
    panel.classList.add('is-open'); panel.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    ensureIndex();
    setTimeout(function () { input.focus(); }, 60);
  }
  function close() {
    panel.classList.remove('is-open'); panel.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function init() {
    var icon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="1.6"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    var nav = document.querySelector('header nav');
    var tog = document.getElementById('langToggle');
    if (nav && tog) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'ask-open ask-open-nav'; b.innerHTML = icon;
      nav.insertBefore(b, tog);
    }
    var mobile = document.querySelector('.mobile-menu-actions');
    if (mobile) {
      var m = document.createElement('button');
      m.type = 'button'; m.className = 'ask-open ask-open-mobile'; m.innerHTML = icon + '<span class="ask-open-text"></span>';
      mobile.insertBefore(m, mobile.firstChild);
    }
    panel = document.createElement('div');
    panel.className = 'ask-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-hidden', 'true');
    panel.innerHTML =
      '<div class="ask-backdrop"></div><div class="ask-card">' +
      '<button type="button" class="ask-close" aria-label="×">&times;</button>' +
      '<h2 class="ask-title"></h2>' +
      '<form class="ask-form" autocomplete="off"><input type="text" class="ask-input" maxlength="200" aria-label="Question"><button type="submit" class="ask-go" aria-label="Search">' + icon + '</button></form>' +
      '<div class="ask-suggest"><span class="ask-try"></span><div><button type="button" class="ask-chip"></button><button type="button" class="ask-chip"></button><button type="button" class="ask-chip"></button></div></div>' +
      '<div class="ask-results" aria-live="polite"></div></div>';
    document.body.appendChild(panel);
    input = panel.querySelector('.ask-input'); results = panel.querySelector('.ask-results');
    labels();
    document.querySelectorAll('.ask-open').forEach(function (b) { b.addEventListener('click', open); });
    panel.querySelector('.ask-close').addEventListener('click', close);
    panel.querySelector('.ask-backdrop').addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('is-open')) close(); });
    panel.querySelector('.ask-form').addEventListener('submit', function (e) { e.preventDefault(); render(input.value); });
    panel.querySelectorAll('.ask-chip').forEach(function (c) { c.addEventListener('click', function () { input.value = c.textContent; render(c.textContent); }); });
    results.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
    // refresh the labels whenever the language changes
    new MutationObserver(function () { if (lastLang !== lang()) { labels(); if (panel.classList.contains('is-open') && input.value.trim()) render(input.value); } })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); });
})();
