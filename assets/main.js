(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Preloader */
  var preloader = document.getElementById('preloader');
  if (preloader) {
    window.addEventListener('load', function () {
      var start = Date.now();
      var minDelay = reduceMotion ? 0 : 500;
      var wait = Math.max(0, minDelay - (Date.now() - start));
      setTimeout(function () {
        preloader.classList.add('is-hidden');
      }, wait);
    });
  }

  /* Cookie notice (accept or decline; declining stops saving the language choice) */
  var cookieBanner = document.getElementById('cookieBanner');
  var cookieAccept = document.getElementById('cookieAccept');
  var cookieDecline = document.getElementById('cookieDecline');
  if (cookieBanner && cookieAccept) {
    try {
      if (!localStorage.getItem('suspiros-cookie-ack')) {
        setTimeout(function () {
          cookieBanner.classList.add('is-visible');
          document.body.classList.add('cookie-open');
        }, 1200);
      }
    } catch (err) {}
    var closeCookie = function (choice) {
      cookieBanner.classList.remove('is-visible');
      document.body.classList.remove('cookie-open');
      try {
        localStorage.setItem('suspiros-cookie-ack', choice);
        if (choice === 'no') localStorage.removeItem('suspiros-lang');
      } catch (err) {}
    };
    cookieAccept.addEventListener('click', function () { closeCookie('1'); });
    if (cookieDecline) cookieDecline.addEventListener('click', function () { closeCookie('no'); });
  }

  /* Header: transparent at the top, solid after scrolling */
  var siteHeader = document.querySelector('header');
  if (siteHeader) {
    var syncHeader = function () { siteHeader.classList.toggle('is-scrolled', (window.pageYOffset || document.documentElement.scrollTop) > 24); };
    window.addEventListener('scroll', syncHeader, { passive: true });
    syncHeader();
  }

  /* Floating CTA visibility */
  var floatingCta = document.getElementById('floatingCta');
  if (floatingCta) {
    var ticking = false;
    function onScroll() {
      if (!ticking) {
        requestAnimationFrame(function () {
          var doc = document.documentElement;
          var scrollTop = doc.scrollTop || document.body.scrollTop;
          floatingCta.classList.toggle('is-visible', scrollTop > window.innerHeight * 0.9);
          ticking = false;
        });
        ticking = true;
      }
    }
    document.addEventListener('scroll', onScroll, { passive: true });
  }

  /* Reveal on scroll */
  document.querySelectorAll('.property-grid.reveal, .faq-list.reveal, .opening-options').forEach(function (el) {
    if (!el.classList.contains('reveal')) return;
    el.classList.add('stagger');
    Array.prototype.forEach.call(el.children, function (c, i) { c.style.setProperty('--i', i); });
  });
  var revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
      revealEls.forEach(function (el) { io.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add('is-visible'); });
    }
  }

  /* Mobile menu */
  var navToggle = document.getElementById('navToggle');
  var mobileMenu = document.getElementById('mobileMenu');
  if (navToggle && mobileMenu) {
    navToggle.addEventListener('click', function () {
      var isOpen = mobileMenu.classList.toggle('is-open');
      navToggle.classList.toggle('is-open', isOpen);
      navToggle.setAttribute('aria-expanded', isOpen);
      document.body.style.overflow = isOpen ? 'hidden' : '';
      document.body.classList.toggle('menu-open', isOpen);
    });
    mobileMenu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        mobileMenu.classList.remove('is-open'); document.body.classList.remove('menu-open');
        navToggle.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  /* Hero slider */
  var slider = document.getElementById('heroSlider');
  if (slider) {
    /* Phone status bar follows the page: dark over the hero photo, light once scrolled past it */
    var themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      var syncTheme = function () {
        var overHero = slider.getBoundingClientRect().bottom > 60;
        var tone = overHero ? '#2f332d' : '#FAF9F5';
        themeMeta.setAttribute('content', tone);
        /* Colour behind the phone's status and toolbar areas, so no cream strip shows over the photo */
        document.documentElement.style.backgroundColor = tone;
        document.documentElement.style.setProperty('--edge', tone);
      };
      /* Thin fixed strips at the top and bottom edges: iOS Safari tints its bars from these */
      ['top', 'bottom'].forEach(function (side) {
        var strip = document.createElement('div');
        strip.className = 'edge-tint edge-tint-' + side;
        strip.setAttribute('aria-hidden', 'true');
        document.body.appendChild(strip);
      });
      window.addEventListener('scroll', syncTheme, { passive: true });
      syncTheme();
    }
    var slides = slider.querySelectorAll('.hero-slide');
    var dots = slider.querySelectorAll('.hero-dot');
    var current = 0, timer = null;
    var show = function (n) {
      current = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) { s.classList.toggle('is-active', i === current); });
      dots.forEach(function (d, i) { d.classList.toggle('is-active', i === current); });
    };
    var stop = function () { if (timer) { clearInterval(timer); timer = null; } };
    var start = function () { stop(); if (!reduceMotion) timer = setInterval(function () { show(current + 1); }, 7000); };
    slider.querySelector('.hero-prev').addEventListener('click', function () { show(current - 1); start(); });
    slider.querySelector('.hero-next').addEventListener('click', function () { show(current + 1); start(); });
    dots.forEach(function (d) { d.addEventListener('click', function () { show(Number(d.getAttribute('data-go'))); start(); }); });
    slider.addEventListener('mouseenter', stop);
    slider.addEventListener('mouseleave', start);
    var x0 = null;
    slider.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    slider.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) { show(current + (dx < 0 ? 1 : -1)); start(); }
    });
    start();
  }

  /* Mouse-follow hero parallax */
  var heroVisual = document.getElementById('heroVisual');
  if (heroVisual && !reduceMotion) {
    var layers = heroVisual.querySelectorAll('.parallax-layer');
    heroVisual.addEventListener('mousemove', function (e) {
      var rect = heroVisual.getBoundingClientRect();
      var x = (e.clientX - rect.left) / rect.width - 0.5;
      var y = (e.clientY - rect.top) / rect.height - 0.5;
      layers.forEach(function (layer) {
        var depth = parseFloat(layer.getAttribute('data-depth')) / 10;
        layer.style.transform = 'translate(' + (x * depth) + 'px, ' + (y * depth) + 'px)';
      });
    });
    heroVisual.addEventListener('mouseleave', function () {
      layers.forEach(function (layer) { layer.style.transform = 'translate(0, 0)'; });
    });
  }

  /* FAQ accordion */
  document.querySelectorAll('.faq-item').forEach(function (item) {
    var question = item.querySelector('.faq-question');
    var answer = item.querySelector('.faq-answer');
    question.addEventListener('click', function () {
      var isOpen = item.classList.contains('is-open');
      document.querySelectorAll('.faq-item.is-open').forEach(function (openItem) {
        openItem.classList.remove('is-open');
        openItem.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
        openItem.querySelector('.faq-answer').style.maxHeight = null;
      });
      if (!isOpen) {
        item.classList.add('is-open');
        question.setAttribute('aria-expanded', 'true');
        answer.style.maxHeight = answer.scrollHeight + 'px';
      }
    });
  });

  /* Enquiry form (Netlify Forms: POST to /, submissions appear in the Netlify dashboard) */
  var form = document.getElementById('enquiryForm');
  if (form) {
    var success = document.getElementById('formSuccess');
    var formError = document.getElementById('formError');
    var loadedAt = Date.now();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      formError.classList.remove('is-visible');
      /* Antispam: filled honeypot or instant submit = bot. Pretend success, send nothing. */
      var honey = form.elements['_honey'];
      if ((honey && honey.value) || Date.now() - loadedAt < 3000) {
        form.style.display = 'none';
        success.classList.add('is-visible');
        return;
      }
      var submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      var body = new URLSearchParams(new FormData(form)).toString();
      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body
      }).then(function (response) {
        /* Success only if Netlify accepts the submission */
        if (!response.ok) {
          if (window.console) console.error('Enquiry form: delivery not confirmed', response.status);
          throw new Error('Form submission failed');
        }
      }).then(function () {
        form.style.display = 'none';
        success.classList.add('is-visible');
      }).catch(function () {
        formError.classList.add('is-visible');
        submitBtn.disabled = false;
      });
    });
  }

  /* Emergency modal */
  var emergencyOpen = document.getElementById('emergencyOpen');
  var emergencyOverlay = document.getElementById('emergencyOverlay');
  var emergencyClose = document.getElementById('emergencyClose');
  var emergencyBackdrop = document.getElementById('emergencyBackdrop');
  if (emergencyOpen && emergencyOverlay && emergencyClose && emergencyBackdrop) {
    function openEmergency() {
      if (mobileMenu) mobileMenu.classList.remove('is-open'); document.body.classList.remove('menu-open');
      if (navToggle) { navToggle.classList.remove('is-open'); navToggle.setAttribute('aria-expanded', 'false'); }
      emergencyOverlay.classList.add('is-open');
      emergencyOverlay.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      emergencyClose.focus();
    }
    function closeEmergency() {
      emergencyOverlay.classList.remove('is-open');
      emergencyOverlay.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      emergencyOpen.focus();
    }
    emergencyOpen.addEventListener('click', openEmergency);
    emergencyClose.addEventListener('click', closeEmergency);
    emergencyBackdrop.addEventListener('click', closeEmergency);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && emergencyOverlay.classList.contains('is-open')) { closeEmergency(); }
    });
  }
})();
