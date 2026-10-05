# UpDown (Escalier) - Compteur de Points Professionnel

**UpDown** (aussi connu sous le nom du jeu de cartes de l'**Escalier**) est une application web moderne et élégante conçue pour gérer, arbitrer et enregistrer les scores des parties de cartes en temps réel.

Dotée d'une interface utilisateur premium (thèmes clair/sombre, glassmorphism, micro-animations, graphiques interactifs et export PDF haute fidélité), elle prend en charge l'ensemble des règles officielles, y compris les annonces, les levées, les abandons par phase, les inversions de sens payantes et les bonus de perfection.

---

## 🌟 Fonctionnalités Principales

- **Configuration Dynamique (3 à 6 joueurs)** :
  - Support de 3 à 6 joueurs avec attribution de couleurs distinctes et avatars personnalisés.
  - Séquence de cartes adaptative : 1 &rarr; 10 &rarr; 1 cartes (20 manches pour 3 à 5 joueurs) ou 1 &rarr; 8 &rarr; 1 cartes (16 manches pour 6 joueurs).

- **Gestion Avancée des Abandons** :
  - Quotas configurables (0, 1, 3 ou 5 abandons par phase montée / descente).
  - Contrôle strict de la règle des **au moins 2 joueurs actifs** par manche.

- **Inversion du Sens de Distribution** :
  - Possibilité d'inverser le sens de distribution (horaire / anti-horaire) en payant en abandons :
    - *Inverser seul* : coût de 2 abandons.
    - *Inverser + Abandonner* : coût de 3 abandons.
  - Verrouillage automatique : un seul changement de sens autorisé par manche.

- **Bonus de Perfection** :
  - Active le bonus récompensant les joueurs ayant exploité leurs 10 abandons avec une grande précision (+60 points si 0 contrat rompu, +30 si 1 rompu, +15 si 2 rompus).

- **Calcul Automatique des Scores Officiels** :
  - *Contrat réussi* : +5 points + (5 × plis réalisés).
  - *Contrat rompu* : -5 points - (5 × écart de plis).
  - *Abandon* : 0 point.

- **Feuille de Marque Complète & Classement en Direct** :
  - Tableau de classement en direct avec médailles, évolution des scores (&plusmn; delta de la dernière manche) et quotas d'abandons restants.
  - Modale dédiée affichant la **feuille de marque complète** manche par manche (annonces, levées, scores cumulés).

- **Correction et Annulation (Undo Sécurisé)** :
  - Bouton *Corriger la manche précédente* qui restaure fidèlement les scores, l'historique, les compteurs d'abandons, les inversions et la rotation exacte du donneur.

- **Export PDF Officiel de Haute Fidélité** :
  - Génération d'un rapport PDF complet via `jsPDF` et `jsPDF-AutoTable` : tableau des scores finaux, graphiques vectoriels sur fond blanc immaculé et feuille de marque détaillée.

- **Graphiques Interactifs (Chart.js)** :
  - Évolution des scores au fil des manches avec courbes lissées et couleurs dédiées par joueur.
  - Bilan des contrats réussis vs rompus.

- **Célébration du Vainqueur** :
  - Podium 3D du Top 3, couronnes, badges d'honneur (*Tireur d'Élite*, *Maître de l'Inversion*, *Esquive Parfaite*) et pluie de confettis.

- **Thème Sombre & Clair** :
  - Bascule fluide entre le mode sombre (Deep Obsidian / Indigo) et le mode clair, avec mémorisation dans `localStorage`.

- **Boîte à Outils de Test & Simulation (Dev Tools)** :
  - Barre d'outils accessible via le bouton *Dev / Test* :
    - *Partie Rapide (5 Joueurs)* : démarrage instantané préconfiguré.
    - *Remplir cette manche* : auto-remplissage des annonces ou des levées avec contraintes strictes respectées (somme égale au nombre de cartes).
    - *Simuler fin de partie* : simulation accélérée jusqu'à l'écran final et les graphiques.

---

## 🚀 Installation & Utilisation

1. Clonez ou téléchargez le dépôt :
   ```bash
   git clone https://github.com/your-username/escalier-counter.git
   ```
2. Ouvrez simplement `index.html` dans n'importe quel navigateur moderne (Google Chrome, Mozilla Firefox, Microsoft Edge, Safari).
3. Aucune dépendance locale ou serveur web spécifique n'est requis : l'application fonctionne entièrement côté client.

---

## 📂 Structure des Fichiers

- `index.html` : Structure sémantique de l'application, modales, en-têtes et conteneurs d'écrans.
- `style.css` : Système de design moderne (variables CSS, glassmorphism, animations, typographie Outfit, responsive mobile/tablette).
- `script.js` : Logique applicative, gestionnaire d'état, règles de jeu, validations strictes, Chart.js et génération PDF.
- `rules.html` : Guide complet des règles officielles du jeu UpDown / Escalier.
- `readme.md` : Documentation du projet.
- `CNAME` : Domaine personnalisé de déploiement.

---

## 🛠️ Bibliothèques Externes

- [Chart.js](https://www.chartjs.org/) : Visualisations graphiques des scores et performances.
- [jsPDF](https://github.com/parallax/jsPDF) & [jsPDF-AutoTable](https://github.com/simonbengtsson/jsPDF-AutoTable) : Génération de rapports PDF imprimables.
- [Canvas Confetti](https://github.com/catdad/canvas-confetti) : Effets festifs de fin de partie.
- [Font Awesome 6](https://fontawesome.com/) : Icônes vectorielles.
- [Google Fonts (Outfit)](https://fonts.google.com/specimen/Outfit) : Typographie moderne.

---

## 📜 Licence

Ce projet est sous licence MIT.