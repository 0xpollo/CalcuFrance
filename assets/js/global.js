'use strict';

/**
 * CalcuFrance — Global JavaScript
 * Navigation mobile, sticky header, FAQ accordion, utilities
 */
(function () {
  /* ---- Utility: debounce ---- */
  function debounce(fn, delay) {
    var timer;
    return function () {
      var context = this;
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(context, args);
      }, delay);
    };
  }

  /* ---- Utility: format currency ---- */
  var currencyFormatter = new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });

  var numberFormatter = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });

  var percentFormatter = new Intl.NumberFormat('fr-FR', {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 2
  });

  window.CalcuFrance = {
    debounce: debounce,
    formatCurrency: function (value) {
      return currencyFormatter.format(value);
    },
    formatNumber: function (value) {
      return numberFormatter.format(value);
    },
    formatPercent: function (value) {
      return percentFormatter.format(value);
    }
  };

  /* ---- Sticky header ---- */
  var header = document.querySelector('.header');
  if (header) {
    var onScroll = function () {
      if (window.scrollY > 10) {
        header.classList.add('header--scrolled');
      } else {
        header.classList.remove('header--scrolled');
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---- Mobile navigation ---- */
  var menuBtn = document.querySelector('.header__menu-btn');
  var mobileNav = document.querySelector('.mobile-nav');

  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', function () {
      var isOpen = mobileNav.classList.contains('mobile-nav--open');
      if (isOpen) {
        mobileNav.classList.remove('mobile-nav--open');
        menuBtn.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      } else {
        mobileNav.classList.add('mobile-nav--open');
        menuBtn.setAttribute('aria-expanded', 'true');
        document.body.style.overflow = 'hidden';
      }
    });

    /* Close on link click */
    mobileNav.querySelectorAll('.mobile-nav__link').forEach(function (link) {
      link.addEventListener('click', function () {
        mobileNav.classList.remove('mobile-nav--open');
        menuBtn.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  /* ---- FAQ Accordion ---- */
  document.addEventListener('click', function (e) {
    var question = e.target.closest('.faq__question');
    if (!question) return;

    var item = question.closest('.faq__item');
    if (!item) return;

    var isOpen = item.classList.contains('faq__item--open');

    /* Close all */
    item.closest('.faq__list').querySelectorAll('.faq__item').forEach(function (el) {
      el.classList.remove('faq__item--open');
      el.querySelector('.faq__question').setAttribute('aria-expanded', 'false');
    });

    /* Toggle current */
    if (!isOpen) {
      item.classList.add('faq__item--open');
      question.setAttribute('aria-expanded', 'true');
    }
  });

  /* ---- Detail accordion (cotisations, etc.) ---- */
  document.addEventListener('click', function (e) {
    var toggle = e.target.closest('.calc-details__toggle');
    if (!toggle) return;

    var details = toggle.closest('.calc-details');
    if (!details) return;

    details.classList.toggle('calc-details--open');
    var isOpen = details.classList.contains('calc-details--open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  /* ---- Amortization table toggle ---- */
  document.addEventListener('click', function (e) {
    var toggle = e.target.closest('.amort-toggle');
    if (!toggle) return;

    var section = toggle.closest('.amort-section');
    if (!section) return;

    section.classList.toggle('amort-section--open');
    var isOpen = section.classList.contains('amort-section--open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  /* ---- Slider-input sync ---- */
  document.querySelectorAll('.slider-input').forEach(function (wrapper) {
    var range = wrapper.querySelector('.slider-input__range');
    var field = wrapper.querySelector('.slider-input__field');

    if (!range || !field) return;

    range.addEventListener('input', function () {
      field.value = range.value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
    });

    field.addEventListener('input', function () {
      var val = parseFloat(field.value);
      var min = parseFloat(range.min);
      var max = parseFloat(range.max);
      if (!isNaN(val)) {
        range.value = Math.min(Math.max(val, min), max);
      }
    });
  });

  /* ---- Lazy-load Chart.js ---- */
  window.CalcuFrance.loadChartJS = function () {
    if (typeof Chart !== 'undefined') return;
    if (document.querySelector('script[src*="chart.js"]')) return;
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/chart.js@4/dist/chart.umd.min.js';
    s.async = true;
    document.body.appendChild(s);
  };

  /* Load Chart.js when a canvas with chart role is visible */
  if ('IntersectionObserver' in window) {
    var chartCanvases = document.querySelectorAll('canvas[role="img"]');
    if (chartCanvases.length > 0) {
      var chartObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            window.CalcuFrance.loadChartJS();
            chartObserver.disconnect();
          }
        });
      }, { rootMargin: '200px' });
      chartCanvases.forEach(function (canvas) {
        chartObserver.observe(canvas);
      });
    }
  }

  /* ---- Result pop animation ---- */
  window.CalcuFrance.animateResult = function (el) {
    if (!el) return;
    el.classList.remove('calc-results__value--pop');
    void el.offsetWidth;
    el.classList.add('calc-results__value--pop');
  };

})();
