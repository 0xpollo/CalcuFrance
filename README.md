# CalcuFrance

**[calcufrance.fr](https://calcufrance.fr)** — Calculateurs financiers gratuits pour la France, mis à jour avec les taux et réglementations 2026.

## Calculateurs

- **[Salaire Brut/Net](https://calcufrance.fr/salaire-brut-net/)** — Convertisseur brut → net (cadre, non-cadre, fonction publique, alternant)
- **[Simulateur Crédit Immobilier](https://calcufrance.fr/simulation-credit-immobilier/)** — Simulateur de prêt avec tableau d'amortissement et graphiques
- **[Calculateur Frais de Notaire](https://calcufrance.fr/frais-de-notaire/)** — Estimation des frais de notaire par département (ancien/neuf/terrain)

## Stack technique

Site 100% statique — pas de framework, pas de bundler, pas de build step.

- **HTML / CSS / JavaScript** vanilla
- **Design** inspiré du DSFR (Système de Design de l'État)
- **Hébergement** : Cloudflare Pages
- **Graphiques** : Chart.js (chargé en lazy-loading)

## Structure du projet

```
├── index.html                      # Page d'accueil
├── salaire-brut-net/               # Calculateur salaire
├── simulation-credit-immobilier/   # Simulateur crédit
├── frais-de-notaire/               # Calculateur frais de notaire
├── assets/
│   ├── css/                        # global.css, components.css, calculator.css
│   └── js/                         # global.js + un JS par calculateur
├── a-propos/                       # Page À propos
├── contact/                        # Page Contact
├── mentions-legales/               # Mentions légales
├── confidentialite/                # Politique de confidentialité
├── sitemap.xml
├── robots.txt
└── _headers                        # Config Cloudflare Pages
```

## Développement local

Aucun outil de build requis. Servir le répertoire racine avec n'importe quel serveur statique :

```bash
npx serve .
# ou
python3 -m http.server 8000
```

## Performance

- CSS critique inliné dans le `<head>`, CSS externe chargé en async
- Chart.js chargé uniquement quand le canvas entre dans le viewport
- Fonts Google chargées en non-blocking avec métriques de fallback
- Score Lighthouse 95+

## Licence

Tous droits réservés.
