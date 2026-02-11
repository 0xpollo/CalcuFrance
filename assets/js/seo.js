'use strict';

/**
 * CalcuFrance — SEO
 * Injection dynamique de schema markup JSON-LD
 */
(function () {

  /**
   * Injecte un script JSON-LD dans le <head>
   * @param {Object} schema - L'objet schema à injecter
   */
  function injectSchema(schema) {
    var script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);
  }

  /**
   * Génère le schema BreadcrumbList depuis les éléments breadcrumb de la page
   */
  function generateBreadcrumbSchema() {
    var breadcrumbItems = document.querySelectorAll('.breadcrumb__item');
    if (breadcrumbItems.length === 0) return;

    var items = [];
    breadcrumbItems.forEach(function (item, index) {
      var link = item.querySelector('.breadcrumb__link');
      var current = item.querySelector('.breadcrumb__current');
      var name = link ? link.textContent.trim() : (current ? current.textContent.trim() : '');
      var url = link ? link.href : window.location.href;

      items.push({
        '@type': 'ListItem',
        'position': index + 1,
        'name': name,
        'item': url
      });
    });

    injectSchema({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      'itemListElement': items
    });
  }

  /**
   * Génère le schema FAQPage depuis les éléments FAQ de la page
   */
  function generateFAQSchema() {
    var faqItems = document.querySelectorAll('.faq__item');
    if (faqItems.length === 0) return;

    var questions = [];
    faqItems.forEach(function (item) {
      var questionEl = item.querySelector('.faq__question');
      var answerEl = item.querySelector('.faq__answer-inner');
      if (!questionEl || !answerEl) return;

      questions.push({
        '@type': 'Question',
        'name': questionEl.textContent.trim(),
        'acceptedAnswer': {
          '@type': 'Answer',
          'text': answerEl.textContent.trim()
        }
      });
    });

    if (questions.length > 0) {
      injectSchema({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        'mainEntity': questions
      });
    }
  }

  /**
   * Génère le schema WebApplication pour les pages calculateur
   */
  function generateWebAppSchema() {
    var calcEl = document.querySelector('[data-calc-name]');
    if (!calcEl) return;

    injectSchema({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      'name': calcEl.getAttribute('data-calc-name'),
      'description': calcEl.getAttribute('data-calc-description') || '',
      'url': window.location.href,
      'applicationCategory': 'FinanceApplication',
      'operatingSystem': 'Web',
      'offers': {
        '@type': 'Offer',
        'price': '0',
        'priceCurrency': 'EUR'
      }
    });
  }

  /**
   * Génère le schema Website pour la page d'accueil
   */
  function generateWebsiteSchema() {
    if (window.location.pathname !== '/' && window.location.pathname !== '/index.html') return;

    injectSchema({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      'name': 'CalcuFrance',
      'url': 'https://calcufrance.fr/',
      'description': 'Calculateurs financiers gratuits en ligne pour la France',
      'inLanguage': 'fr-FR'
    });
  }

  /* Auto-generate schemas on DOMContentLoaded */
  document.addEventListener('DOMContentLoaded', function () {
    generateBreadcrumbSchema();
    generateFAQSchema();
    generateWebAppSchema();
    generateWebsiteSchema();
  });

})();
