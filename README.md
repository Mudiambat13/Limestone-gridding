# Broyage Calcaire — Simulateur SCADA / DCS (`22-ML-101` & `22-ML-102`)

Simulateur industriel interactif et interface opérateur (IHM) reproduisant la **Section 22 — Limestone Grinding (Lime Plant)** avec deux broyeurs à boulets bi-moteurs en parallèle (`22-ML-101` et `22-ML-102`), leurs circuits d’eau de préparation (**Raw Water**), leurs hydrocyclones de classification (`22-CS-101` et `22-CS-102`) et la cuve de stockage pulpe (`22-TK-101`).

---

## 1. Schéma de procédé (PFD)

![Schéma de procédé simplifié — Section 22 Broyage Calcaire](./docs/process-flow.svg)

L’eau de préparation (**Raw Water**) alimente deux points distincts sur chaque ligne :
- **Pré-mouilleur** (`FV22050` / `FV22150`, commandée par `FIC22050` / `FIC22150`) pour contrôler le `% solides` à l’intérieur du broyeur.
- **Hopper de décharge** (`22-HP-103` / `22-HP-104` via `FV22030` / `FV22130`, commandée directement par `FIC22030` / `FIC22130`) pour ajuster la dilution de la pulpe vers la pompe d’alimentation cyclone (`22PP101` / `22PP104`).

---

## 2. Principes physiques modélisés

### Broyeurs à boulets (`22-ML-101` & `22-ML-102`)

![Régimes de charge du broyeur à boulets](./docs/mill-regimes.svg)

- **Vitesse critique** :
  $$N_c = \frac{42.3}{\sqrt{D - d}}$$
  avec $D$ le diamètre interne du broyeur (`m`) et $d$ le diamètre des boulets (`m`).
- **Loi de Bond (énergie spécifique & granulométrie `P80`)** :
  $$W = 10 \cdot W_i \cdot \left(\frac{1}{\sqrt{P_{80}}} - \frac{1}{\sqrt{F_{80}}}\right)$$
- **Distribution granulométrique en temps réel (Rosin-Rammler)** : courbe cumulée `% passant` vs taille de particule (`µm`) pour les produits des deux broyeurs (`D10`, `D50`, `P80`, fractions `< 45 µm`, `< 75 µm`, `< 106 µm`).
- **Calibration électrique bi-moteur (600 V triphasé)** : $P\ (\text{kW}) = 0.8635 \times I\ (\text{A})$ ($\cos \varphi = 0.90$, rendement $\eta = 0.923$).

### Classification par hydrocyclone (`22-CS-101` & `22-CS-102`)

![Coupe interne hydrocyclone](./docs/hydrocyclone-cutaway.svg)

- **Pression d’alimentation** : mesurée par `PIT22101` (`22-CS-101`) et `PIT22104` (`22-CS-102`), directement piquée sur le refoulement de `22PP101` / `22PP104`.
- **Maille de coupure Plitt (`d50c`)** : dépend de la pression $\Delta P$, de la viscosité / `% solides`, du diamètre de cyclone $D_c$ et d’un éventuel défaut de colmatage d’apex (cordage).
- **Hydraulique pompe** : lois d’affinité ($H \propto N^2$, $Q \propto N$), marge `NPSH` et puissance hydraulique.

---

## 3. Régulation PID (`Kp`, `Ki`, `Kd`)

![Architecture boucle PID parallèle](./docs/pid-architecture.svg)

Toutes les boucles de régulation utilisent un **correcteur PID parallèle** avec :
- **Anti-saturation (anti-windup)** sur la sortie `OP` (`0–100 %`).
- **Dérivée filtrée** (filtre passe-bas $\alpha = 0.35$) pour éviter l’amplification du bruit de mesure.
- **Exclusion mutuelle automatique** : sur chaque broyeur, la pompe cyclone (`22PP101` / `22PP104`) est pilotée soit par la **pression cyclone** (`PIC22101` / `PIC22104`), soit par le **niveau hopper** (`LIC22050` / `LIC22150`).

| Boucle PID | Variable mesurée (`PV`) | Actionneur piloté | Unité |
| :--- | :--- | :--- | :--- |
| `FIC22050` / `FIC22150` | Débit **Raw Water** pré-mouilleur (`FI22050`/`150`) | Vanne `FV22050` / `FV22150` | `m³/h` |
| `FIC22030` / `FIC22130` | Débit **Raw Water** hopper (`FI22030`/`130`) | Vanne `FV22030` / `FV22130` | `m³/h` |
| `PIC22101` / `PIC22104` | Pression cyclone (`PIT22101` / `PIT22104`) | Variateur `22PP101` / `22PP104` | `kPa` |
| `LIC22050` / `LIC22150` | Niveau bâche `22-HP-103` / `22-HP-104` | Variateur `22PP101` / `22PP104` | `%` |
| `WIC22011` / `WIC22111` | Débit calcaire sec (`WI22011` / `WI22111`) | Extracteur `22FE101` / `22FE102` | `t/h` |
| `DIC22175` | Densité pulpe `22-TK-101` (`DIT22175`) | Conditionnement sortie cuve | `t/m³` |

Un panneau **Réglage PID** dédié (accessible depuis la barre d’outils) propose des curseurs + saisie numérique directe pour `Kp`, `Ki`, `Kd`, quatre profils rapides (`Doux`, `Équilibré`, `Rapide`, `Défaut`) et une **courbe de réponse indicielle en temps réel** (dépassement % et temps de stabilisation).

---

## 4. Fonctionnalités de l’application

- **Synoptique** : schéma P&ID vectoriel interactif complet avec animation des flux, engins chargeurs (FEL), rotation broyeurs, niveaux dynamiques, faceplates de commande, bascule clair/sombre et masquage des tags.
- **Physique** : coupes animées des broyeurs, **graphique de distribution granulométrique (PSD)** interactif (`10–1 000 µm` / `10 µm–25 mm`), courbe de Tromp hydrocyclone, courbes H-Q pompe, bilan réactif $\text{CaCO}_3$ et réglage des paramètres minerai (`Wi`, `F80`, pureté).
- **Tendances** : 3 graphiques temps réel dédiés en unités réelles (**débit d’alimentation `t/h`**, **puissance `kW`**, **pression hydrocyclones `kPa`**) avec curseur synchronisé, fenêtre réglable (`30 pts`, `60 pts`, `Tout`), enregistreur multi-voies comparatif normalisé et export CSV.
- **Alarmes** : gestion d’alarmes ISA-18.2 avec acquittement individuel/global, filtres par zone, matrice des interlocks (`PSL`, `FSL`, `LAH`, `LSH`, `LSL`) et journal d’événements.
- **Exploitation** :
  - Diagnostic énergétique et réglage optimal en un clic.
  - Suivi d’usure des boulets d’acier et blindages avec recharge.
  - Consommateurs hydrométallurgiques aval (`Neutralisation`, `Pre-Leach`, `Iron Removal` → `LIC20420`).
  - 4 exercices de formation opérateur chronométrés (records sauvegardés dans `localStorage`).
  - **Générateur de rapport de shift automatisé** exportable en **CSV** (UTF-8, séparateur `;` compatible Excel) incluant **bilan massique total**, **consommation d’énergie**, **heures de fonctionnement/arrêt**, archivage local et clôture de quart.
- **Documentation** : référence visuelle interactive intégrée avec schémas SVG et dictionnaire des tags filtrable.

### Scénarios intégrés

- `État relevé photo` : valeurs calibrées fidèlement sur le DCS de référence.
- `Marche nominale équilibrée` : deux lignes en mode `AUTO` régulé.
- `Minerai calcaire dur (Wi 15.8)` : simulation de hausse de dureté et `F80`.
- `Colmatage cyclone 22-CS-101` : hausse pression PIT, bypass `Rf` et dérive `P80`.
- `Arrêt maintenance 22-ML-102` : marche simple ligne sur `22-ML-101`.

---

## 5. Structure du projet

```text
.
├── docs/                          # Schémas vectoriels SVG pour le README
│   ├── process-flow.svg
│   ├── mill-regimes.svg
│   ├── hydrocyclone-cutaway.svg
│   └── pid-architecture.svg
├── src/
│   ├── App.tsx                    # Navigation, état global et boucle de simulation
│   ├── index.css                  # Variables ISA-101 Tailwind CSS v4 (clair/sombre)
│   ├── components/
│   │   ├── ScadaPidCanvas.tsx     # Synoptique P&ID SVG interactif
│   │   ├── FaceplateDrawer.tsx    # Faceplates équipements & régulateurs PID
│   │   ├── PidTuningPanel.tsx     # Panneau de réglage Kp/Ki/Kd + réponse indicielle
│   │   ├── PhysicsView.tsx        # Modèles physiques, Tromp, H-Q & bilan CaCO3
│   │   ├── PsdChartCard.tsx       # Graphique granulométrique Rosin-Rammler
│   │   ├── TrendsView.tsx         # Tendances temps réel + enregistreur multi-voies
│   │   ├── AlarmsView.tsx         # Alarmes ISA-18.2 & matrice d'interlocks
│   │   ├── OperationsView.tsx     # Optimisation, usure, aval & formation
│   │   ├── ShiftReportCard.tsx    # Générateur de rapport de shift automatisé (CSV)
│   │   └── DocumentationView.tsx  # Documentation SVG intégrée & glossaire tags
│   └── simulation/
│       ├── types.ts               # Types TypeScript procédé, PID & alarmes
│       ├── initialState.ts        # Scénarios & valeurs initiales calibrées
│       └── physics.ts             # Moteur physique, PID parallèle & simulations
├── index.html
├── package.json
└── tsconfig.json
```

---

## 6. Installation & commandes

Prérequis : **Node.js 20+**.

```bash
# Installer les dépendances
npm install

# Lancer le serveur de développement (port 3000)
npm run dev

# Vérifier les types TypeScript
npm run lint

# Compiler pour la production
npm run build
```

## 7. Stack technique

- **React 19** & **TypeScript**
- **Vite 8**
- **Tailwind CSS v4** (thèmes clair / sombre ISA-101)
- **Lucide React** (icônes)
- Graphiques et schémas **100 % SVG natif** sans librairie de charting externe
