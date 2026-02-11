'use strict';

/**
 * CalcuFrance — Ads Management
 * Gestion des emplacements publicitaires AdSense
 *
 * Ce fichier prépare les emplacements publicitaires
 * et charge la librairie AdSense de manière différée
 * pour limiter l'impact sur les performances.
 */
(function () {

  var ADSENSE_SRC = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9935836270920227';

  /**
   * Charge le script AdSense de façon différée (après le onload)
   * sans condition de consentement (géré par la CMP Google).
   */
  function loadAdSenseScript() {
    if (document.querySelector('script[src*="adsbygoogle.js?client=ca-pub-9935836270920227"]')) return;
    var script = document.createElement('script');
    script.async = true;
    script.src = ADSENSE_SRC;
    script.crossOrigin = 'anonymous';
    document.head.appendChild(script);
  }

  /**
   * Charge AdSense au premier signe d'interaction utilisateur,
   * ou après 8 secondes si aucune interaction.
   * Cela repousse le téléchargement de ~230 KiB de JS hors du chemin critique.
   */
  function scheduleAdSense() {
    var loaded = false;
    function load() {
      if (loaded) return;
      loaded = true;
      document.removeEventListener('scroll', load);
      document.removeEventListener('touchstart', load);
      document.removeEventListener('click', load);
      loadAdSenseScript();
    }
    document.addEventListener('scroll', load, { once: true, passive: true });
    document.addEventListener('touchstart', load, { once: true, passive: true });
    document.addEventListener('click', load, { once: true });
    setTimeout(load, 8000);
  }

  if (document.readyState === 'complete') {
    scheduleAdSense();
  } else {
    window.addEventListener('load', scheduleAdSense);
  }

  /**
   * Initialise les emplacements publicitaires
   * Pour le MVP, affiche des placeholders visuels
   * Quand AdSense est prêt, remplacer cette logique par l'injection du vrai code
   */
  function initAdSlots() {
    var adSlots = document.querySelectorAll('.ad-slot');

    adSlots.forEach(function (slot) {
      /* Marquer comme chargé */
      slot.setAttribute('data-ad-status', 'placeholder');

      /* Ne pas afficher sur les petits écrans pour le slot in-content */
      if (slot.classList.contains('ad-slot--in-content') && window.innerWidth < 768) {
        slot.style.display = 'none';
      }
    });
  }

  /**
   * Fonction utilitaire pour injecter le code AdSense
   * À utiliser une fois le compte AdSense approuvé
   * 
   * @param {string} slotId - L'ID de l'élément ad-slot
   * @param {string} adClient - Le ca-pub-XXXX AdSense
   * @param {string} adSlot - Le numéro de slot AdSense
   */
  window.CalcuFrance = window.CalcuFrance || {};
  window.CalcuFrance.loadAd = function (slotId, adClient, adSlot) {
    var container = document.getElementById(slotId);
    if (!container) return;

    container.innerHTML = '';
    container.setAttribute('data-ad-status', 'loaded');

    var ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.style.display = 'block';
    ins.setAttribute('data-ad-client', adClient);
    ins.setAttribute('data-ad-slot', adSlot);
    ins.setAttribute('data-ad-format', 'auto');
    ins.setAttribute('data-full-width-responsive', 'true');
    container.appendChild(ins);

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (e) {
      /* AdSense non chargé */
    }
  };

  /* Init on DOM ready */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAdSlots);
  } else {
    initAdSlots();
  }

})();
