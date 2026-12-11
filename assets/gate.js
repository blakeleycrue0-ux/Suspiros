/* Temporary access gate while the site is being finished.
   Remove the <script src="assets/gate.js"> line from each page to open the site to everyone. */
(function () {
  var HASH = '566a24ec38253bb6d5127303dab0de8c37fa4818e8a89b5f32c37e0607ba124f';
  var KEY = 'suspiros-access';
  try { if (localStorage.getItem(KEY) === HASH) return; } catch (e) {}

  var css = document.createElement('style');
  css.textContent =
    'html.gate-locked body > *:not(#siteGate){display:none !important}' +
    'html.gate-locked,html.gate-locked body{background:#FAF9F5;overflow:hidden}' +
    '#siteGate{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:1.5rem;background:#FAF9F5;font-family:Inter,system-ui,sans-serif;color:#2F332D}' +
    '#siteGate .g-box{width:100%;max-width:360px;text-align:center}' +
    '#siteGate img{width:120px;height:auto;margin:0 auto 1.6rem;display:block}' +
    '#siteGate h1{font-family:Fraunces,Georgia,serif;font-weight:500;font-size:1.6rem;margin:0 0 .5rem}' +
    '#siteGate p{margin:0 0 1.6rem;color:#5d6157;font-size:.95rem;line-height:1.6}' +
    '#siteGate input{width:100%;box-sizing:border-box;padding:.95rem 1.1rem;border:1px solid #d9dcd2;border-radius:999px;font:inherit;font-size:1rem;text-align:center;letter-spacing:.3em;background:#fff;color:#2F332D;outline:none}' +
    '#siteGate input:focus{border-color:#6F7F58}' +
    '#siteGate button{margin-top:.8rem;width:100%;padding:.95rem 1.1rem;border:0;border-radius:999px;background:#6F7F58;color:#fff;font:inherit;font-size:1rem;cursor:pointer}' +
    '#siteGate .g-err{margin:.9rem 0 0;min-height:1.2em;color:#a24a3a;font-size:.88rem}';
  document.head.appendChild(css);
  document.documentElement.classList.add('gate-locked');

  function sha256(text) {
    var data = new TextEncoder().encode(text);
    return crypto.subtle.digest('SHA-256', data).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    });
  }

  function build() {
    var es = /^es\b/i.test(document.documentElement.lang || '') || /\/es(\.html)?$/.test(location.pathname);
    var t = es
      ? { h: 'Acceso privado', p: 'Esta web está en preparación. Introduce el código para entrar.', b: 'Entrar', e: 'Código incorrecto.' }
      : { h: 'Private access', p: 'This website is being prepared. Enter the code to continue.', b: 'Enter', e: 'Incorrect code.' };
    var gate = document.createElement('div');
    gate.id = 'siteGate';
    gate.innerHTML =
      '<form class="g-box" autocomplete="off"><img src="/images/logo.png" alt="Suspiros Rehab">' +
      '<h1>' + t.h + '</h1><p>' + t.p + '</p>' +
      '<input type="password" inputmode="numeric" autocomplete="off" aria-label="' + t.h + '" autofocus>' +
      '<button type="submit">' + t.b + '</button><p class="g-err" role="alert"></p></form>';
    document.body.appendChild(gate);
    var input = gate.querySelector('input'), err = gate.querySelector('.g-err');
    gate.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      sha256(input.value.trim()).then(function (h) {
        if (h === HASH) {
          try { localStorage.setItem(KEY, HASH); } catch (x) {}
          document.documentElement.classList.remove('gate-locked');
          gate.remove();
          css.remove();
        } else {
          err.textContent = t.e; input.value = ''; input.focus();
        }
      });
    });
    input.focus();
  }
  if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);
})();
