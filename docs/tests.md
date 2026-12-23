# Recette locale du 23 décembre 2026

Environnement Linux avec Node 24.15.0, npm 11.12.1, Next.js 16.5.3, Playwright 1.66.1 et Chromium headless disponible localement, révision 1248, indiqué par CHROMIUM_PATH. Les tests ont utilisé la sortie de production sur la boucle locale. Les sources et la configuration d’hébergement des projets existants sont restées intactes.

## Résultats observés

| Vérification     | Résultat                                                                                   |
| ---------------- | ------------------------------------------------------------------------------------------ |
| npm run lint     | ESLint et TypeScript sans diagnostic après correction                                      |
| npm run bundle   | Compilation Next et serveur réussie, 44 URL localisées dans le sitemap                     |
| npm test         | 26 tests réussis, aucun échec                                                              |
| npm run test:e2e | 23 tests réussis, aucun échec                                                              |
| Paquet isolé     | Installation npm ci hors ligne, une dépendance, réponse HTTP 200 et titre malagasy vérifié |

Les contrôles unitaires et d’intégration couvrent les clés et longueurs des listes des quatre dictionnaires, six variantes adversariales par langue, les validations, les versions HTML et texte, Reply-To, l’échec principal et l’échec secondaire. Ils incluent le contrôle des sorties IA simulées, la réponse fournisseur 429, deux connexions SQLite sur un même fichier et des contrôles HTTP de taille, origine, méthode, quotas, fichiers privés et CSP. Les journaux ACK_FAILED, AI_UNAVAILABLE et REQUEST_FAILED sont attendus dans les scénarios d’échec provoqué.

Playwright a ouvert les onze routes de chaque langue à 360 et 1 440 pixels, contrôlé le sens de lecture, les alternates, les titres principaux, les erreurs de console, les réponses en erreur et la largeur du document. Les interactions à 390 pixels couvrent le menu, les thèmes, la persistance après rechargement, le changement de langue et le chat local. Le formulaire français a été testé vide, en panne puis avec Nodemailer en transport JSON. Aucun email réel ni appel à un fournisseur IA.

Les contrôles automatisés axe ciblent les critères WCAG A et AA sélectionnés sur l’accueil français clair et l’accueil arabe sombre avec le chat ouvert. Le premier passage a révélé un lien de confidentialité signalé uniquement par la couleur. Après soulignement, les deux analyses passent. Inspection visuelle de captures de l’accueil français sur bureau et mobile, arabe sur bureau et malagasy sur mobile. [Aperçu français](accueil.png) et [arabe mobile](mobile-ar.png).

## Provenance des réalisations

- Vigilyro utilise le WebP original public/marketing/dashboard-overview.webp de vigilyro_front. La capture de démonstration affiche une organisation simulée. Les routes dashboard de gestion des sites, constats, rapports et surveillance et la visite de démonstration ont été repérées dans les sources. La capture existante a été reprise directement, sans nouvelle connexion à un tableau de bord privé.
- Diago utilise une capture Playwright de la page publique, réalisée à 1 440 × 960 dans une copie temporaire du front avec son API de test tests/support/auth-api.mjs. La zone de recherche a été recadrée puis convertie en WebP qualité 92. Les parcours de recherche, de sélection de siège et de réservation sont présents dans les routes et scénarios de test. Les écrans opérateurs sont présents dans cooperative. Le démarrage de la copie a signalé un avertissement de sécurité concernant sa version de Next.js 16.4.0. Aucune mise à niveau de Diago n’a été effectuée.
- Les deux visuels principaux sont disponibles. Pour étendre la galerie avec des vues non publiées, prévoir des captures anonymisées du plan de places et du back-office Diago. Aucun accès aux comptes réels n’a été utilisé.

## Limites

Ces contrôles ne prouvent ni une conformité WCAG complète ni la qualité linguistique native. Aucun test sur Safari, Firefox, lecteurs d’écran, hébergement réel, infrastructure SMTP réelle ou fournisseur IA réel. Pas de mesure terrain des Core Web Vitals, de test de charge ou de test de pénétration externe. La simulation de quotas utilise des connexions distinctes sur un même hôte, sans cluster Passenger réel. Compléter la recette décrite dans [le guide](o2switch.md).

## Régression des commandes interactives

Chromium a reproduit le blocage des scripts React lié aux anciennes empreintes CSP après une reconstruction. Le manifeste est maintenant remplacé par renommage atomique et le serveur relit ses empreintes lorsqu’il change. Un test vérifie cette actualisation. Le serveur local a également été testé avant et après une recompilation sans redémarrage intermédiaire.

Un test Playwright supplémentaire utilise les sélecteurs au clic puis au clavier, vérifie la persistance du thème au changement de langue et interroge le chat. Il contrôle les erreurs réseau, les exceptions et les avertissements ou erreurs de console. Essai complémentaire réussi sur Next en développement au port 3001, avec réponse FAQ pour Diago.

## Formulaire et bandeau technologique

Le test du carrousel vérifie les dix logos, la répétition des groupes, le déplacement à mi-cycle, la pause et le mode de mouvement réduit. Le test du formulaire contrôle le compteur avant et après envoi simulé. Les aperçus [demande](email-demande.png) et [confirmation](email-confirmation.png) sont des rendus Chromium avec données fictives et logo intégré pour la prévisualisation. Aucun envoi SMTP réel.

## Pièces jointes et formulaire souligné

Playwright vérifie le refus d’un format non autorisé, le retrait du fichier, l’envoi multipart et la réinitialisation. Le test HTTP utilise un transport Nodemailer en mémoire et contrôle les octets du PNG dans la pièce jointe MIME destinée à RAZMA, ainsi que son absence dans l’accusé. Des fichiers surdimensionnés, multiples, vides et incohérents sont refusés. Les deux colonnes de la [vue française](contact.png) mesurent 933 px de haut à 1 540 px de large. Les contrôles mobiles ont été effectués en arabe et en anglais.

## Configuration SMTP

Le test SMTP_FROM couvre les adresses simples et les expéditeurs avec nom affiché, ainsi que le rejet des destinataires multiples et des retours de ligne. La vérification de connexion SMTP locale a réussi avec la configuration du projet. Les deux messages ont été générés en mémoire et les enveloppes vérifiées. Aucun message réel n’a été soumis au serveur. La délivrabilité reste à vérifier avec une autorisation d’envoi.

## Assistant vocal

Le [rapport de recette vocale](assistant-vocal.md) détaille les cas supplémentaires, les services simulés et les vérifications restant sur appareil.
