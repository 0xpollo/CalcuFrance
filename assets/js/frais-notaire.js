'use strict';

/**
 * CalcuFrance — Calculateur Frais de Notaire
 * Logique de calcul selon barème 2026
 *
 * Sources :
 * - Émoluments notaire : Code de commerce, art. A444-91 (barème 2024-2026)
 * - DMTO : Loi de finances 2025, art. 116 (hausse taux plafond à 5%)
 * - Liste départements : service-public.fr, legifiscal.fr (maj 2025)
 * - CSI : 0,10% du prix (service-public.fr/F17701)
 */
(function () {

  var CF = window.CalcuFrance;

  /* ==================================================================
   * TAUX DMTO PAR DÉPARTEMENT (mise à jour : février 2026)
   *
   * Depuis la Loi de Finances 2025, les départements peuvent monter
   * le taux de la taxe départementale à 5% (au lieu de 4,50%).
   * La grande majorité l'a fait au 1er avril ou 1er mai 2025.
   *
   * DMTO total = taxe département + taxe commune (1,20%) + frais assiette
   *
   * Trois niveaux :
   *   - Taux majoré (5,00% dept) → DMTO total ≈ 6,32% — majorité des depts
   *   - Taux standard (4,50% dept) → DMTO total ≈ 5,81% — quelques exceptions
   *   - Taux réduit (3,80% dept) → DMTO total ≈ 5,11% — très rare (Indre)
   *
   * NB : Exonération primo-accédants dans les depts à 5% non simulée ici
   *       (nécessite conditions spécifiques : 1er achat, résidence 5 ans, etc.)
   * ================================================================== */

  /* Départements restés au taux standard de 4,50% (DMTO ≈ 5,81%) */
  var DEPT_STANDARD = [
    '06',  /* Alpes-Maritimes */
    '48',  /* Lozère */
    '60',  /* Oise */
    '65',  /* Hautes-Pyrénées */
    '976'  /* Mayotte */
  ];

  /* Départements au taux réduit de 3,80% (DMTO ≈ 5,11%) */
  var DEPT_REDUIT = [
    '36'   /* Indre — seul département encore à 3,80% en 2026 */
  ];

  /* Tous les autres départements sont au taux majoré de 5,00% (DMTO ≈ 6,32%) */

  /* ---- Taux DMTO détaillés ---- */
  var TAUX_COMMUNE = 0.012;        /* 1,20% taxe additionnelle communale */
  var TAUX_ASSIETTE = 0.001;       /* 0,107% frais d'assiette et recouvrement */

  var TAUX_DEPT_MAJORE = 0.05;     /* 5,00% — majorité des départements */
  var TAUX_DEPT_STANDARD = 0.045;  /* 4,50% — quelques départements */
  var TAUX_DEPT_REDUIT = 0.038;    /* 3,80% — Indre uniquement */

  /* Neuf : taxe de publicité foncière */
  var TAUX_DMTO_NEUF = 0.00715;

  /* ---- Barème émoluments notaire (HT, barème 2024-2026) ---- */
  var BAREME_EMOLUMENTS = [
    { plafond: 6500, taux: 0.03870 },
    { plafond: 17000, taux: 0.01596 },
    { plafond: 60000, taux: 0.01064 },
    { plafond: Infinity, taux: 0.00799 }
  ];

  /* ---- Constantes ---- */
  var TVA = 0.20;
  var DEBOURS = 1200;              /* Estimation forfaitaire débours */
  var TAUX_CSI = 0.001;            /* Contribution de sécurité immobilière */
  var CSI_MINIMUM = 15;

  /* ---- Elements DOM ---- */
  var els = {
    prix: document.getElementById('prix'),
    prixRange: document.getElementById('prix-range'),
    typeBien: document.querySelectorAll('input[name="type-bien"]'),
    departement: document.getElementById('departement'),
    resultFraisTotal: document.getElementById('result-frais-total'),
    resultPourcentage: document.getElementById('result-pourcentage'),
    resultCoutTotal: document.getElementById('result-cout-total'),
    resultDMTO: document.getElementById('result-dmto'),
    resultDMTOTaux: document.getElementById('result-dmto-taux'),
    resultEmoluments: document.getElementById('result-emoluments'),
    resultDebours: document.getElementById('result-debours'),
    resultCSI: document.getElementById('result-csi'),
    deptTauxInfo: document.getElementById('dept-taux-info')
  };

  var chart = null;

  /* ---- Calcul émoluments (barème proportionnel dégressif) ---- */
  function calculerEmoluments(prix) {
    var emoluments = 0;
    var trancheBasse = 0;

    for (var i = 0; i < BAREME_EMOLUMENTS.length; i++) {
      var tranche = BAREME_EMOLUMENTS[i];
      var montantTranche = Math.min(prix, tranche.plafond) - trancheBasse;

      if (montantTranche <= 0) break;

      emoluments += montantTranche * tranche.taux;
      trancheBasse = tranche.plafond;
    }

    return emoluments;
  }

  /* ---- Déterminer le taux départemental ---- */
  function getTauxDept(departement) {
    if (DEPT_REDUIT.indexOf(departement) !== -1) {
      return TAUX_DEPT_REDUIT;
    }
    if (DEPT_STANDARD.indexOf(departement) !== -1) {
      return TAUX_DEPT_STANDARD;
    }
    return TAUX_DEPT_MAJORE;
  }

  /* ---- Calcul droits de mutation ---- */
  function calculerDMTO(prix, typeBien, departement) {
    if (typeBien === 'neuf') {
      return prix * TAUX_DMTO_NEUF;
    }

    /* Ancien et terrain */
    var tauxDept = getTauxDept(departement);
    var tauxTotal = tauxDept + TAUX_COMMUNE + TAUX_ASSIETTE;

    return prix * tauxTotal;
  }

  /* ---- Fonction de calcul principale ---- */
  function calculer() {
    var prix = parseFloat(els.prix.value) || 0;
    var typeBien = document.querySelector('input[name="type-bien"]:checked').value;
    var departement = els.departement.value;

    if (prix <= 0) return;

    /* Calcul des composantes */
    var dmto = calculerDMTO(prix, typeBien, departement);
    var emolumentsHT = calculerEmoluments(prix);
    var emolumentsTTC = emolumentsHT * (1 + TVA);
    var debours = DEBOURS;
    var csi = Math.max(prix * TAUX_CSI, CSI_MINIMUM);

    /* Total */
    var fraisTotal = dmto + emolumentsTTC + debours + csi;
    var pourcentage = (fraisTotal / prix) * 100;
    var coutTotal = prix + fraisTotal;

    /* Déterminer le taux DMTO affiché */
    var tauxDMTOAffiche;
    var deptInfoLabel;
    if (typeBien === 'neuf') {
      tauxDMTOAffiche = '0,715 %';
      deptInfoLabel = '0,715 % (bien neuf — taxe de publicité foncière)';
    } else {
      var tauxDept = getTauxDept(departement);
      var tauxDMTOTotal = ((tauxDept + TAUX_COMMUNE + TAUX_ASSIETTE) * 100).toFixed(2);
      tauxDMTOAffiche = tauxDMTOTotal + ' %';
      if (tauxDept === TAUX_DEPT_REDUIT) {
        deptInfoLabel = (tauxDept * 100).toFixed(2) + ' % (taux réduit — Indre)';
      } else if (tauxDept === TAUX_DEPT_STANDARD) {
        deptInfoLabel = (tauxDept * 100).toFixed(2) + ' % (taux standard)';
      } else {
        deptInfoLabel = (tauxDept * 100).toFixed(2) + ' % (taux majoré)';
      }
    }

    /* ---- Affichage ---- */
    els.resultFraisTotal.textContent = CF.formatCurrency(fraisTotal);
    CF.animateResult(els.resultFraisTotal);

    els.resultPourcentage.textContent = pourcentage.toFixed(2) + ' %';
    els.resultCoutTotal.textContent = CF.formatCurrency(coutTotal);
    els.resultDMTO.textContent = CF.formatCurrency(dmto);
    els.resultEmoluments.textContent = CF.formatCurrency(emolumentsTTC);
    els.resultDebours.textContent = CF.formatCurrency(debours);
    els.resultCSI.textContent = CF.formatCurrency(csi);

    /* Afficher le taux DMTO dans le détail */
    if (els.resultDMTOTaux) {
      els.resultDMTOTaux.textContent = tauxDMTOAffiche;
    }
    /* Afficher le taux départemental sous le select */
    if (els.deptTauxInfo) {
      els.deptTauxInfo.textContent = deptInfoLabel;
    }

    /* ---- Graphique ---- */
    updateChart(dmto, emolumentsTTC, debours, csi);
  }

  /* ---- Graphique Chart.js ---- */
  function updateChart(dmto, emoluments, debours, csi) {
    var ctx = document.getElementById('notaire-chart');
    if (!ctx) return;

    var labels = ['Droits de mutation', 'Émoluments notaire', 'Débours', 'Contribution sécurité immo.'];
    var data = [dmto, emoluments, debours, csi];
    var colors = ['#000091', '#0063CB', '#C9191E', '#18753C'];

    if (chart) {
      chart.data.datasets[0].data = data;
      chart.update('none');
      return;
    }

    if (typeof Chart === 'undefined') {
      setTimeout(function () { updateChart(dmto, emoluments, debours, csi); }, 200);
      return;
    }

    chart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: colors,
          borderWidth: 0,
          hoverOffset: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              padding: 16,
              usePointStyle: true,
              pointStyleWidth: 12,
              font: { family: "'Inter', sans-serif", size: 12 }
            }
          },
          tooltip: {
            callbacks: {
              label: function (context) {
                var value = context.raw;
                var total = context.dataset.data.reduce(function (a, b) { return a + b; }, 0);
                var pct = ((value / total) * 100).toFixed(1);
                return context.label + ' : ' + CF.formatCurrency(value) + ' (' + pct + ' %)';
              }
            }
          }
        },
        cutout: '60%'
      }
    });
  }

  /* ---- Events ---- */
  var debouncedCalcul = CF.debounce(calculer, 150);

  els.prixRange.addEventListener('input', function () {
    els.prix.value = els.prixRange.value;
    debouncedCalcul();
  });
  els.prix.addEventListener('input', function () {
    var val = parseFloat(els.prix.value);
    if (!isNaN(val)) {
      els.prixRange.value = Math.min(Math.max(val, 20000), 2000000);
    }
    debouncedCalcul();
  });

  els.typeBien.forEach(function (radio) {
    radio.addEventListener('change', debouncedCalcul);
  });

  els.departement.addEventListener('change', debouncedCalcul);

  /* ---- Calcul initial ---- */
  calculer();

})();
