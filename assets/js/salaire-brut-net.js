'use strict';

/**
 * CalcuFrance — Calculateur Salaire Brut Net
 * Logique de calcul et affichage des résultats
 *
 * Sources :
 * - Taux URSSAF 2026 : urssaf.fr
 * - CSG/CRDS : 9,2% + 0,5% sur 98,25% du brut (service-public.fr)
 * - AGIRC-ARRCO : agirc-arrco.fr
 * - Pension civile : service-public.fr/F468
 */
(function () {

  /* ---- Plafond de la Sécurité Sociale 2026 ---- */
  var PMSS = 4005; /* Plafond Mensuel Sécurité Sociale 2026 */

  /* ---- Assiette CSG/CRDS : 98,25% du brut ---- */
  var ASSIETTE_CSG = 0.9825;

  /* ---- Configuration des taux de cotisations 2026 ---- */
  /*
   * IMPORTANT : la CSG/CRDS est calculée sur 98,25% du brut, pas 100%.
   * Les autres cotisations sont sur 100% du brut.
   * Le taux « total » est un taux effectif global approximatif sur le brut.
   *
   * Non-cadre : ~22% effectif
   *   - CSG déductible : 6,80% × 98,25% = 6,681% du brut
   *   - CSG non déductible : 2,40% × 98,25% = 2,358% du brut
   *   - CRDS : 0,50% × 98,25% = 0,491% du brut
   *   - Assurance vieillesse plafonnée : 6,90% (jusqu'au PMSS)
   *   - Assurance vieillesse déplafonnée : 0,40%
   *   - Retraite complémentaire AGIRC-ARRCO T1 : 3,15%
   *   - CEG T1 : 0,86%
   *   - Assurance chômage : 0% (supprimée depuis 2019)
   *
   * Cadre (en dessous du PMSS, simplifié) : ~25% effectif
   *   - Même base que non-cadre
   *   + CET : 0,14%
   *   + APEC : 0,024%
   *   + Assurance décès : effet indirect (patronale)
   *
   * Fonction publique : ~15% effectif
   *   - CSG : 9,20% × 98,25% du traitement brut
   *   - CRDS : 0,50% × 98,25% du traitement brut
   *   - Pension civile (CNRACL/SRE) : 11,10% du traitement indiciaire
   *   - RAFP : 5% sur primes (plafonné à 20% du traitement) → ~1% effectif
   */

  var TAUX = {
    'non-cadre': {
      label: 'Non-cadre',
      detail: [
        { label: 'CSG déductible (6,80% sur 98,25%)', taux: 0.0680, assietteCsg: true },
        { label: 'CSG non déductible (2,40% sur 98,25%)', taux: 0.0240, assietteCsg: true },
        { label: 'CRDS (0,50% sur 98,25%)', taux: 0.0050, assietteCsg: true },
        { label: 'Assurance vieillesse plafonnée', taux: 0.0690, assietteCsg: false },
        { label: 'Assurance vieillesse déplafonnée', taux: 0.0040, assietteCsg: false },
        { label: 'Retraite complémentaire T1', taux: 0.0315, assietteCsg: false },
        { label: 'CEG (Contribution équilibre général)', taux: 0.0086, assietteCsg: false },
        { label: 'Assurance chômage', taux: 0, assietteCsg: false }
      ]
    },
    'cadre': {
      label: 'Cadre',
      detail: [
        { label: 'CSG déductible (6,80% sur 98,25%)', taux: 0.0680, assietteCsg: true },
        { label: 'CSG non déductible (2,40% sur 98,25%)', taux: 0.0240, assietteCsg: true },
        { label: 'CRDS (0,50% sur 98,25%)', taux: 0.0050, assietteCsg: true },
        { label: 'Assurance vieillesse plafonnée', taux: 0.0690, assietteCsg: false },
        { label: 'Assurance vieillesse déplafonnée', taux: 0.0040, assietteCsg: false },
        { label: 'Retraite complémentaire T1', taux: 0.0315, assietteCsg: false },
        { label: 'CEG T1', taux: 0.0086, assietteCsg: false },
        { label: 'CET (Contribution équilibre technique)', taux: 0.0014, assietteCsg: false },
        { label: 'APEC', taux: 0.00024, assietteCsg: false },
        { label: 'Assurance chômage', taux: 0, assietteCsg: false }
      ]
    },
    'fonction-publique': {
      label: 'Fonction publique',
      detail: [
        { label: 'CSG déductible (6,80% sur 98,25%)', taux: 0.0680, assietteCsg: true },
        { label: 'CSG non déductible (2,40% sur 98,25%)', taux: 0.0240, assietteCsg: true },
        { label: 'CRDS (0,50% sur 98,25%)', taux: 0.0050, assietteCsg: true },
        { label: 'Pension civile (CNRACL/SRE)', taux: 0.1110, assietteCsg: false },
        { label: 'RAFP (estimation)', taux: 0.01, assietteCsg: false }
      ]
    },
    'alternant': {
      label: 'Alternant',
      detail: [
        { label: 'CSG déductible (6,80% sur 98,25%)', taux: 0.0680, assietteCsg: true },
        { label: 'CSG non déductible (2,40% sur 98,25%)', taux: 0.0240, assietteCsg: true },
        { label: 'CRDS (0,50% sur 98,25%)', taux: 0.0050, assietteCsg: true },
        { label: 'Assurance vieillesse plafonnée', taux: 0.0690, assietteCsg: false },
        { label: 'Assurance vieillesse déplafonnée', taux: 0.0040, assietteCsg: false },
        { label: 'Retraite complémentaire T1', taux: 0.0315, assietteCsg: false },
        { label: 'CEG', taux: 0.0086, assietteCsg: false },
        { label: 'Assurance chômage', taux: 0, assietteCsg: false }
      ]
    }
  };

  /* ---- Seuil exonération alternant (50% SMIC mensuel brut 2026) ---- */
  var SEUIL_EXONERATION_ALTERNANT = 911.52;

  /* ---- Elements DOM ---- */
  var els = {
    brutInput: document.getElementById('salaire-brut'),
    brutRange: document.getElementById('salaire-brut-range'),
    periodes: document.querySelectorAll('input[name="periode"]'),
    statut: document.getElementById('statut'),
    tempsTravail: document.getElementById('temps-travail'),
    heuresSup: document.getElementById('heures-sup'),
    tauxPAS: document.getElementById('taux-pas'),
    tauxPASRange: document.getElementById('taux-pas-range'),
    resultNetMensuel: document.getElementById('result-net-mensuel'),
    resultBrut: document.getElementById('result-brut'),
    resultCotisations: document.getElementById('result-cotisations'),
    resultTauxCotisations: document.getElementById('result-taux-cotisations'),
    resultNetAnnuel: document.getElementById('result-net-annuel'),
    resultApresImpot: document.getElementById('result-apres-impot'),
    resultImpot: document.getElementById('result-impot'),
    rowApresImpot: document.getElementById('row-apres-impot'),
    rowImpot: document.getElementById('row-impot'),
    cotisationsDetail: document.getElementById('cotisations-detail'),
    alternantNotice: document.getElementById('alternant-notice')
  };

  var chart = null;

  /* ---- Fonction de calcul principale ---- */
  function calculer() {
    var CF = window.CalcuFrance;

    /* Récupérer les valeurs */
    var brutSaisi = parseFloat(els.brutInput.value) || 0;
    var periode = document.querySelector('input[name="periode"]:checked').value;
    var statut = els.statut.value;
    var tempsPct = parseFloat(els.tempsTravail.value) / 100;
    var heuresSup = parseFloat(els.heuresSup.value) || 0;
    var tauxPAS = parseFloat(els.tauxPAS.value) / 100 || 0;

    /* Convertir en mensuel si annuel */
    var brutMensuel = periode === 'annuel' ? brutSaisi / 12 : brutSaisi;

    /* Ajuster pour le temps partiel */
    brutMensuel = brutMensuel * tempsPct;

    /* Ajouter les heures supplémentaires (majorées de 25%) */
    var tauxHoraire = brutMensuel / 151.67; /* 35h × 52/12 */
    var montantHS = heuresSup * tauxHoraire * 1.25;
    var brutTotal = brutMensuel + montantHS;

    /* Récupérer la config du statut */
    var config = TAUX[statut];

    /* Afficher/masquer la notice alternant */
    if (els.alternantNotice) {
      els.alternantNotice.style.display = statut === 'alternant' ? 'block' : 'none';
    }

    /* ---- Calcul exact des cotisations ---- */
    var totalCotisations = 0;
    var detailCotisations = [];

    /*
     * Pour les alternants : exonération de cotisations et CSG/CRDS
     * sur la part du salaire en dessous de 50% du SMIC (911,52 €/mois en 2026).
     * Seule la part au-dessus est soumise aux cotisations.
     */
    var assietteCotisations = brutTotal;
    if (statut === 'alternant' && brutTotal <= SEUIL_EXONERATION_ALTERNANT) {
      assietteCotisations = 0;
    } else if (statut === 'alternant') {
      assietteCotisations = brutTotal - SEUIL_EXONERATION_ALTERNANT;
    }

    config.detail.forEach(function (item) {
      var montant;
      if (item.assietteCsg) {
        /* CSG/CRDS : appliquée sur 98,25% de l'assiette */
        montant = assietteCotisations * ASSIETTE_CSG * item.taux;
      } else {
        /* Autres cotisations : appliquées sur l'assiette */
        montant = assietteCotisations * item.taux;
      }
      totalCotisations += montant;
      detailCotisations.push({
        label: item.label,
        taux: item.taux,
        assietteCsg: item.assietteCsg,
        montant: montant
      });
    });

    var netMensuel = brutTotal - totalCotisations;
    var tauxEffectif = brutTotal > 0 ? totalCotisations / brutTotal : 0;
    var netAnnuel = netMensuel * 12;

    /* Impôt (prélèvement à la source) */
    var impotMensuel = netMensuel * tauxPAS;
    var netApresImpot = netMensuel - impotMensuel;

    /* ---- Affichage des résultats ---- */
    els.resultNetMensuel.textContent = CF.formatCurrency(netMensuel);
    CF.animateResult(els.resultNetMensuel);

    els.resultBrut.textContent = CF.formatCurrency(brutTotal);
    els.resultCotisations.textContent = '- ' + CF.formatCurrency(totalCotisations);
    els.resultTauxCotisations.textContent = (tauxEffectif * 100).toFixed(1) + ' %';
    els.resultNetAnnuel.textContent = CF.formatCurrency(netAnnuel);

    /* Afficher impôt si taux > 0 */
    if (tauxPAS > 0) {
      els.rowApresImpot.style.display = 'flex';
      els.rowImpot.style.display = 'flex';
      els.resultApresImpot.textContent = CF.formatCurrency(netApresImpot);
      els.resultImpot.textContent = '- ' + CF.formatCurrency(impotMensuel);
    } else {
      els.rowApresImpot.style.display = 'none';
      els.rowImpot.style.display = 'none';
    }

    /* ---- Détail des cotisations ---- */
    var detailHTML = '';
    detailCotisations.forEach(function (item) {
      var tauxAffiche;
      if (item.assietteCsg) {
        tauxAffiche = (item.taux * 100).toFixed(2) + ' %*';
      } else {
        tauxAffiche = (item.taux * 100).toFixed(2) + ' %';
      }
      detailHTML += '<div class="calc-results__row">' +
        '<span class="calc-results__row-label" style="color: rgba(255,255,255,0.7);">' + item.label + '</span>' +
        '<span class="calc-results__row-value">' + (item.montant > 0 ? '- ' + CF.formatCurrency(item.montant) : '0 €') + '</span>' +
        '</div>';
    });
    detailHTML += '<div class="calc-results__row" style="margin-top: 8px; font-size: 0.7rem;">' +
      '<span class="calc-results__row-label" style="color: rgba(255,255,255,0.5); font-style: italic;">* Calculé sur 98,25 % du brut (assiette CSG/CRDS)</span>' +
      '</div>';
    els.cotisationsDetail.innerHTML = detailHTML;

    /* ---- Graphique ---- */
    updateChart(netMensuel, totalCotisations, impotMensuel, tauxPAS);
  }

  /* ---- Graphique Chart.js ---- */
  function updateChart(net, cotisations, impot, tauxPAS) {
    var ctx = document.getElementById('salaire-chart');
    if (!ctx) return;

    var labels = ['Salaire net', 'Cotisations'];
    var data = [net, cotisations];
    var colors = ['#18753C', '#C9191E'];

    if (tauxPAS > 0) {
      labels = ['Net après impôt', 'Cotisations', 'Impôt sur le revenu'];
      data = [net - impot, cotisations, impot];
      colors = ['#18753C', '#C9191E', '#000091'];
    }

    if (chart) {
      chart.data.labels = labels;
      chart.data.datasets[0].data = data;
      chart.data.datasets[0].backgroundColor = colors;
      chart.update('none');
      return;
    }

    if (typeof Chart === 'undefined') {
      setTimeout(function () { updateChart(net, cotisations, impot, tauxPAS); }, 200);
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
              padding: 20,
              usePointStyle: true,
              pointStyleWidth: 12,
              font: {
                family: "'Inter', sans-serif",
                size: 13
              }
            }
          },
          tooltip: {
            callbacks: {
              label: function (context) {
                var value = context.raw;
                var total = context.dataset.data.reduce(function (a, b) { return a + b; }, 0);
                var pct = ((value / total) * 100).toFixed(1);
                return context.label + ' : ' + window.CalcuFrance.formatCurrency(value) + ' (' + pct + ' %)';
              }
            }
          }
        },
        cutout: '60%'
      }
    });
  }

  /* ---- Debounce et events ---- */
  var debouncedCalcul = window.CalcuFrance.debounce(calculer, 150);

  els.brutInput.addEventListener('input', debouncedCalcul);
  els.brutRange.addEventListener('input', function () {
    els.brutInput.value = els.brutRange.value;
    debouncedCalcul();
  });
  els.brutInput.addEventListener('input', function () {
    var val = parseFloat(els.brutInput.value);
    if (!isNaN(val)) {
      els.brutRange.value = Math.min(Math.max(val, 1000), 15000);
    }
  });

  els.statut.addEventListener('change', debouncedCalcul);
  els.tempsTravail.addEventListener('change', debouncedCalcul);
  els.heuresSup.addEventListener('input', debouncedCalcul);

  els.tauxPAS.addEventListener('input', function () {
    var val = parseFloat(els.tauxPAS.value);
    if (!isNaN(val)) {
      els.tauxPASRange.value = Math.min(Math.max(val, 0), 45);
    }
    debouncedCalcul();
  });
  els.tauxPASRange.addEventListener('input', function () {
    els.tauxPAS.value = els.tauxPASRange.value;
    debouncedCalcul();
  });

  els.periodes.forEach(function (radio) {
    radio.addEventListener('change', debouncedCalcul);
  });

  /* ---- Calcul initial ---- */
  calculer();

})();
