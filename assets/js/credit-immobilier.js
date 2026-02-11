'use strict';

/**
 * CalcuFrance — Simulateur Crédit Immobilier
 * Logique de calcul, graphiques et tableau d'amortissement
 */
(function () {

  var CF = window.CalcuFrance;

  /* ---- Elements DOM ---- */
  var els = {
    montant: document.getElementById('montant'),
    montantRange: document.getElementById('montant-range'),
    duree: document.getElementById('duree'),
    dureeRange: document.getElementById('duree-range'),
    taux: document.getElementById('taux'),
    tauxAssurance: document.getElementById('taux-assurance'),
    apport: document.getElementById('apport'),
    apportRange: document.getElementById('apport-range'),
    resultMensualite: document.getElementById('result-mensualite'),
    resultMensualiteHA: document.getElementById('result-mensualite-ha'),
    resultMensualiteAssurance: document.getElementById('result-mensualite-assurance'),
    resultMontantFinance: document.getElementById('result-montant-finance'),
    resultCoutInterets: document.getElementById('result-cout-interets'),
    resultCoutAssurance: document.getElementById('result-cout-assurance'),
    resultCoutTotal: document.getElementById('result-cout-total'),
    resultTotalRembourse: document.getElementById('result-total-rembourse'),
    amortTbody: document.getElementById('amort-tbody'),
    amortShowMore: document.getElementById('amort-show-more'),
    amortShowMoreBtn: document.getElementById('amort-show-more-btn')
  };

  var chartRepartition = null;
  var chartAmort = null;
  var amortData = [];
  var currentView = 'monthly';
  var showAll = false;

  /* ---- Fonction de calcul principale ---- */
  function calculer() {
    var montantTotal = parseFloat(els.montant.value) || 0;
    var dureeAns = parseInt(els.duree.value) || 20;
    var tauxAnnuel = parseFloat(els.taux.value) || 0;
    var tauxAssurance = parseFloat(els.tauxAssurance.value) || 0;
    var apport = parseFloat(els.apport.value) || 0;

    /* Montant financé */
    var montant = Math.max(montantTotal - apport, 0);

    if (montant <= 0) {
      afficherResultatsVides();
      return;
    }

    /* Calculs */
    var tauxMensuel = tauxAnnuel / 12 / 100;
    var nbMois = dureeAns * 12;

    var mensualiteHA;
    if (tauxMensuel === 0) {
      mensualiteHA = montant / nbMois;
    } else {
      mensualiteHA = montant * (tauxMensuel / (1 - Math.pow(1 + tauxMensuel, -nbMois)));
    }

    var mensualiteAssurance = montant * (tauxAssurance / 100 / 12);
    var mensualiteTotale = mensualiteHA + mensualiteAssurance;

    var coutInterets = (mensualiteHA * nbMois) - montant;
    var coutAssurance = mensualiteAssurance * nbMois;
    var coutTotal = coutInterets + coutAssurance;
    var totalRembourse = montant + coutTotal;

    /* ---- Affichage résultats ---- */
    els.resultMensualite.textContent = CF.formatCurrency(mensualiteTotale);
    CF.animateResult(els.resultMensualite);

    els.resultMensualiteHA.textContent = CF.formatCurrency(mensualiteHA);
    els.resultMensualiteAssurance.textContent = CF.formatCurrency(mensualiteAssurance);
    els.resultMontantFinance.textContent = CF.formatCurrency(montant);
    els.resultCoutInterets.textContent = CF.formatCurrency(coutInterets);
    els.resultCoutAssurance.textContent = CF.formatCurrency(coutAssurance);
    els.resultCoutTotal.textContent = CF.formatCurrency(coutTotal);
    els.resultTotalRembourse.textContent = CF.formatCurrency(totalRembourse);

    /* ---- Calcul tableau d'amortissement ---- */
    amortData = [];
    var capitalRestant = montant;

    for (var i = 1; i <= nbMois; i++) {
      var interetsMois = capitalRestant * tauxMensuel;
      var capitalMois = mensualiteHA - interetsMois;

      if (i === nbMois) {
        capitalMois = capitalRestant;
      }

      capitalRestant = Math.max(capitalRestant - capitalMois, 0);

      amortData.push({
        mois: i,
        mensualite: mensualiteHA,
        capital: capitalMois,
        interets: interetsMois,
        restant: capitalRestant
      });
    }

    /* ---- Mettre à jour le tableau ---- */
    showAll = false;
    renderAmortTable();

    /* ---- Graphiques ---- */
    updateChartRepartition(montant, coutInterets, coutAssurance);
    updateChartAmort(amortData, dureeAns);
  }

  function afficherResultatsVides() {
    var dash = '—';
    els.resultMensualite.textContent = dash;
    els.resultMensualiteHA.textContent = dash;
    els.resultMensualiteAssurance.textContent = dash;
    els.resultMontantFinance.textContent = '0 €';
    els.resultCoutInterets.textContent = dash;
    els.resultCoutAssurance.textContent = dash;
    els.resultCoutTotal.textContent = dash;
    els.resultTotalRembourse.textContent = dash;
  }

  /* ---- Tableau d'amortissement ---- */
  function renderAmortTable() {
    var data;

    if (currentView === 'yearly') {
      data = aggregateByYear(amortData);
    } else {
      data = amortData.map(function (row) {
        return {
          periode: 'Mois ' + row.mois,
          mensualite: row.mensualite,
          capital: row.capital,
          interets: row.interets,
          restant: row.restant
        };
      });
    }

    var limit = showAll ? data.length : Math.min(12, data.length);
    var html = '';

    for (var i = 0; i < limit; i++) {
      var row = data[i];
      html += '<tr>' +
        '<td>' + row.periode + '</td>' +
        '<td>' + CF.formatCurrency(row.mensualite) + '</td>' +
        '<td>' + CF.formatCurrency(row.capital) + '</td>' +
        '<td>' + CF.formatCurrency(row.interets) + '</td>' +
        '<td>' + CF.formatCurrency(row.restant) + '</td>' +
        '</tr>';
    }

    els.amortTbody.innerHTML = html;

    if (data.length > 12 && !showAll) {
      els.amortShowMore.style.display = 'block';
    } else {
      els.amortShowMore.style.display = 'none';
    }
  }

  function aggregateByYear(data) {
    var years = [];
    var nbMois = data.length;
    var nbAnnees = Math.ceil(nbMois / 12);

    for (var y = 0; y < nbAnnees; y++) {
      var start = y * 12;
      var end = Math.min(start + 12, nbMois);
      var totalMensualite = 0;
      var totalCapital = 0;
      var totalInterets = 0;
      var restant = 0;

      for (var m = start; m < end; m++) {
        totalMensualite += data[m].mensualite;
        totalCapital += data[m].capital;
        totalInterets += data[m].interets;
        restant = data[m].restant;
      }

      years.push({
        periode: 'Année ' + (y + 1),
        mensualite: totalMensualite,
        capital: totalCapital,
        interets: totalInterets,
        restant: restant
      });
    }

    return years;
  }

  /* ---- Graphique répartition ---- */
  function updateChartRepartition(capital, interets, assurance) {
    var ctx = document.getElementById('credit-repartition-chart');
    if (!ctx) return;

    var labels = ['Capital emprunté', 'Intérêts', 'Assurance'];
    var data = [capital, interets, assurance];
    var colors = ['#000091', '#C9191E', '#0063CB'];

    if (chartRepartition) {
      chartRepartition.data.datasets[0].data = data;
      chartRepartition.update('none');
      return;
    }

    if (typeof Chart === 'undefined') {
      setTimeout(function () { updateChartRepartition(capital, interets, assurance); }, 200);
      return;
    }

    chartRepartition = new Chart(ctx, {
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
              font: { family: "'Inter', sans-serif", size: 13 }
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

  /* ---- Graphique amortissement ---- */
  function updateChartAmort(data, dureeAns) {
    var ctx = document.getElementById('credit-amort-chart');
    if (!ctx) return;

    /* Échantillonner pour ne pas surcharger le graphe */
    var step = Math.max(1, Math.floor(data.length / 60));
    var labels = [];
    var capitalRestant = [];
    var capitalRembourse = [];

    var montantInitial = data.length > 0 ? data[0].restant + data[0].capital : 0;

    for (var i = 0; i < data.length; i += step) {
      var annee = (data[i].mois / 12).toFixed(1);
      labels.push(annee + ' an' + (annee >= 2 ? 's' : ''));
      capitalRestant.push(data[i].restant);
      capitalRembourse.push(montantInitial - data[i].restant);
    }

    /* Ajouter le dernier point */
    var last = data[data.length - 1];
    if (labels[labels.length - 1] !== dureeAns + ' ans') {
      labels.push(dureeAns + ' ans');
      capitalRestant.push(last.restant);
      capitalRembourse.push(montantInitial - last.restant);
    }

    if (chartAmort) {
      chartAmort.data.labels = labels;
      chartAmort.data.datasets[0].data = capitalRestant;
      chartAmort.data.datasets[1].data = capitalRembourse;
      chartAmort.update('none');
      return;
    }

    if (typeof Chart === 'undefined') {
      setTimeout(function () { updateChartAmort(data, dureeAns); }, 200);
      return;
    }

    chartAmort = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Capital restant dû',
            data: capitalRestant,
            borderColor: '#C9191E',
            backgroundColor: 'rgba(201, 25, 30, 0.08)',
            fill: true,
            tension: 0.3,
            pointRadius: 0,
            pointHitRadius: 10,
            borderWidth: 2
          },
          {
            label: 'Capital remboursé',
            data: capitalRembourse,
            borderColor: '#000091',
            backgroundColor: 'rgba(0, 0, 145, 0.08)',
            fill: true,
            tension: 0.3,
            pointRadius: 0,
            pointHitRadius: 10,
            borderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        interaction: {
          intersect: false,
          mode: 'index'
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              padding: 20,
              usePointStyle: true,
              pointStyleWidth: 12,
              font: { family: "'Inter', sans-serif", size: 13 }
            }
          },
          tooltip: {
            callbacks: {
              label: function (context) {
                return context.dataset.label + ' : ' + CF.formatCurrency(context.raw);
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              maxTicksLimit: 8,
              font: { size: 11 }
            }
          },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(0,0,0,0.05)' },
            ticks: {
              callback: function (value) {
                if (value >= 1000) {
                  return (value / 1000).toFixed(0) + 'k €';
                }
                return value + ' €';
              },
              font: { size: 11 }
            }
          }
        }
      }
    });
  }

  /* ---- Events ---- */
  var debouncedCalcul = CF.debounce(calculer, 150);

  /* Inputs avec ranges */
  var rangeInputPairs = [
    { range: els.montantRange, input: els.montant },
    { range: els.dureeRange, input: els.duree },
    { range: els.apportRange, input: els.apport }
  ];

  rangeInputPairs.forEach(function (pair) {
    pair.range.addEventListener('input', function () {
      pair.input.value = pair.range.value;
      debouncedCalcul();
    });
    pair.input.addEventListener('input', function () {
      var val = parseFloat(pair.input.value);
      if (!isNaN(val)) {
        pair.range.value = Math.min(Math.max(val, parseFloat(pair.range.min)), parseFloat(pair.range.max));
      }
      debouncedCalcul();
    });
  });

  /* Inputs simples */
  els.taux.addEventListener('input', debouncedCalcul);
  els.tauxAssurance.addEventListener('input', debouncedCalcul);

  /* Tableau d'amortissement - toggle vue */
  document.querySelectorAll('.btn--amort-view').forEach(function (btn) {
    btn.addEventListener('click', function () {
      currentView = btn.getAttribute('data-view');
      showAll = false;

      document.querySelectorAll('.btn--amort-view').forEach(function (b) {
        b.classList.remove('btn--primary');
        b.classList.add('btn--secondary');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.remove('btn--secondary');
      btn.classList.add('btn--primary');
      btn.setAttribute('aria-pressed', 'true');

      renderAmortTable();
    });
  });

  /* Voir tout */
  if (els.amortShowMoreBtn) {
    els.amortShowMoreBtn.addEventListener('click', function () {
      showAll = true;
      renderAmortTable();
    });
  }

  /* ---- Calcul initial ---- */
  calculer();

})();
