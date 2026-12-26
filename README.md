# RAZMA 1.0

Studio numérique entre Madagascar et Dubaï. Le projet est autonome. Les fichiers de référence et les deux produits présentés ne sont pas nécessaires à l’exécution.

[Aperçu bureau](docs/accueil.png) · [Mobile arabe](docs/mobile-ar.png) · [Déploiement](docs/o2switch.md) · [Tests](docs/tests.md) · [Sécurité](docs/securite.md)

## Démarrage local complet

Node.js 24 est la version testée. Utiliser npm et un terminal dans le dossier razma.

```bash
npm ci
cp .env.example .env
npm run build
npm start
```

Ouvrir [la version française](http://127.0.0.1:3000/fr/). L’adresse exacte importe pour le contrôle d’origine de l’API. Si le port change, modifier aussi SITE_URL puis reconstruire. Sans configuration, le chat utilise la FAQ et le formulaire retourne une erreur d’envoi. Le serveur ne simule jamais une livraison en exploitation.

Pour développer, utiliser `npm run dev` et ouvrir /fr/ sur le port annoncé par Next.js, avec localhost ou 127.0.0.1. Le serveur de développement dessert aussi /api/chat et /api/contact via pages/api/[endpoint].ts. Il utilise les mêmes traitements Node et les identifiants configurés peuvent déclencher de vrais envois. L’export statique exclut cette route de développement. Le serveur de production recharge automatiquement les empreintes CSP après une reconstruction des pages. Redémarrer le processus après une modification du code serveur ou des variables.

Pour vérifier le parcours complet sans envoyer de mail, après le build lancer `SITE_URL=http://127.0.0.1:3487 node tests/fixture.cjs` et ouvrir [la démo locale](http://127.0.0.1:3487/). Le nom Fail Test simule un refus. Ne jamais publier ce processus de test.

## Architecture et maintenance

- Next.js App Router, React et TypeScript strict génèrent onze pages par langue. Le [mode export statique](https://nextjs.org/docs/app/guides/static-exports) évite un moteur SSR sur le mutualisé. Les routes partagent un seul gabarit dans app/[lang]/[[...slug]] et les contrôles interactifs sont dans app/controls.tsx.
- Tailwind et app/style.css définissent les grilles, les couleurs et les points de rupture. Manrope et Noto Sans Arabic sont servies localement. Les fichiers public/init.js et public/go.js appliquent les préférences. Une URL explicite prime sur la préférence, puis la racine réutilise la dernière langue. Le thème système suit les changements de l’OS.
- content contient les dictionnaires fr, en, mg et ar-AE. Conserver les mêmes clés et le même ordre des listes. Les routes, services, projets et réponses sont reliés dans content/index.ts. Modifier ensemble les éléments liés et les tests. Les titres, descriptions, liens alternatifs et données Organization sont générés à la compilation.
- scripts/brand.mjs prépare les variantes depuis scripts/source.png avec Sharp. Exécuter `node scripts/brand.mjs` pour les régénérer. Les captures publiques sont déjà optimisées. Le tableau de bord de la bannière est une illustration CSS indépendante des réalisations.
- scripts/export.mjs génère le manifeste des empreintes CSP, la racine, le sitemap et robots.txt. Ne jamais modifier out manuellement après calcul des empreintes.
- app.js lance le serveur HTTP compilé depuis server/. Il sert uniquement les fichiers de out et deux POST de même origine. Les requêtes utilisent JSON, ou multipart/form-data pour une demande avec pièce jointe. Les limites SQLite sont partagées entre processus. Aucune table de prospects, aucune file d’attente, aucune tâche permanente.
- La FAQ publique et les réponses du chat partagent les mêmes textes. En mode IA, le modèle reconnaît l’intention et choisit au plus deux passages. Le serveur renvoie exclusivement le texte local. Il n’y a ni historique côté serveur ni conversation transmise en bloc. Une relance peut reprendre jusqu’à trois sujets publics de la conversation. Voir le [rapport sur la dictée et la lecture vocale](docs/assistant-vocal.md).

### Pièce jointe de la demande

Le visiteur peut joindre un PDF, JPEG ou PNG de 5 Mo maximum au niveau de la description. La pièce est transmise en mémoire à Nodemailer avec la demande destinée à CONTACT_TO. Seul le logo RAZMA est intégré à l’accusé de réception. Vérifier les limites du proxy et du SMTP, avec une marge pour l’encodage MIME. Les documents reçus sont à traiter comme des pièces jointes externes non vérifiées.

## Variables

Utiliser .env en local et les variables cPanel en production. Ne pas préfixer les secrets par NEXT_PUBLIC_. En local, éviter les divergences entre .env et .env.local. Utiliser uniquement .env ou des variables de shell exportées pour le build et l’API.

| Variable              | Rôle                                                                                                                                                                |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SITE_URL              | Origine exacte sans barre finale, utilisée au build et à l’exécution                                                                                                |
| PORT                  | Port local, 3000 par défaut                                                                                                                                         |
| RUNTIME_DIR           | Dossier privé des quotas, commun aux versions en production                                                                                                         |
| SMTP_HOST, SMTP_PORT  | Nom du serveur de messagerie et port 465 ou 587                                                                                                                     |
| SMTP_USER, SMTP_PASS  | Identifiants SMTP                                                                                                                                                   |
| SMTP_FROM, CONTACT_TO | SMTP_FROM accepte une adresse seule ou `RAZMA <adresse@example.org>`. CONTACT_TO doit être une adresse seule. Utiliser un expéditeur vérifié et une boîte existante |
| AI_ENDPOINT           | URL HTTPS complète du point de terminaison compatible Chat Completions, sans paramètres                                                                             |
| AI_KEY, AI_MODEL      | Clé restreinte et modèle compatible avec max_tokens et temperature                                                                                                  |
| AI_DAILY_CALLS        | Nombre maximum d’appels par jour UTC. Zéro désactive les appels                                                                                                     |

Le point de terminaison est défini par l’administrateur. Pour une autre API, adapter classify dans server/chat.ts. Une réponse invalide, un quota épuisé ou une panne déclenchent la recherche locale. Avant activation, vérifier le traitement des questions côté fournisseur, le prix du modèle et le plafond de facturation.

Après une modification de .env, redémarrer le processus Node. La commande `npm run smtp:check` valide les adresses et vérifie la connexion SMTP avec authentification, sans soumettre de message. Elle ne vérifie pas la délivrabilité.

## Vérification

Après `npm ci` ou `npm install`, Husky lance `npm run check` avant chaque `git push`, sur toutes les branches. Cette commande vérifie ESLint et TypeScript, reconstruit le site pour les tests d’intégration, puis lance les tests Node.js. Si une étape échoue, Git bloque le push. GitHub Actions exécute les tests Chromium sur les pull requests vers `master`. Ils peuvent aussi être lancés localement.

```bash
npm run lint
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

Les tests d’intégration utilisent le manifeste du build. Les essais d’email et d’IA sont locaux. CHROMIUM_PATH permet de réutiliser un exécutable disponible. `npm run format` applique Prettier. `npm run bundle` génère une version légère dans release. Voir le guide pour construire avec le domaine définitif.

## Déploiement GitHub Actions

Le [workflow Deploy RAZMA](.github/workflows/deploy.yml) utilise Node.js 22. Un push sur `master` ou un lancement manuel sur cette branche déclenche le lint, le build et les tests Node.js, puis publie le paquet dans `/` par FTP sur le port 21. Le build cible `https://razma.brunelcreative.com`.

Avant le premier push, vérifier que la racine du compte FTP correspond au dossier privé de l’application Node.js et que cPanel utilise la même valeur de `SITE_URL`. Voir la [configuration du déploiement automatique](docs/o2switch.md#déploiement-par-github-actions).

## À finaliser avant publication

1. Confirmer la dénomination, le responsable de publication, les mentions d’immatriculation et les coordonnées publiables. Compléter les quatre textes juridiques avec les destinataires, durées réelles de conservation, modalités d’exercice des droits, hébergeur et éventuels transferts. Définir ces éléments avec le responsable du traitement selon les marchés visés. Les textes fournis restent des bases éditoriales.
2. Faire relire les traductions en contexte, particulièrement le malagasy et l’arabe des Émirats. Valider les engagements de service et les visuels de démonstration. Aucune photo ni identité de membre d’équipe n’a été inventée.
3. Renseigner le domaine, SMTP et les DNS. Vérifier les quotas et la persistance du dossier privé sur le compte cible. Activer éventuellement l’IA après validation des coûts et de la confidentialité.
4. Effectuer la recette HTTPS, les essais de délivrabilité autorisés et les mesures de performance réelles. Aucun déploiement n’est inclus dans les tests.

Les logos de technologies intégrés dans app/tech-logo.tsx proviennent de Devicon via Iconify (devicon-plain 1.2.86 et devicon 1.2.95). Voir la [licence MIT](docs/devicon-LICENSE.txt).
