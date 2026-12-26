# Déployer sur o2switch

## 1. Préparer une version locale

La [documentation o2switch de Setup Node.js App](https://faq.o2switch.fr/cpanel/logiciels/hebergement-nodejs-multi-version/) décrit le démarrage par Phusion Passenger. RAZMA combine l’export HTML de Next.js avec un serveur HTTP CommonJS. Le serveur applique la CSP de chaque page et traite le formulaire et le chat. Les fichiers statiques et les API restent sous la même origine, à la racine d’un domaine ou d’un sous-domaine.

Utiliser Node.js 24 à jour sur le poste. Vérifier les versions proposées dans le compte avant de transférer quoi que ce soit. Le serveur requiert [node:sqlite](https://nodejs.org/download/release/v22.13.0/docs/api/sqlite.html) sans option expérimentale, disponible à partir de Node 22.13 sur une distribution qui embarque SQLite. La version 24 a été testée localement. Les versions disponibles, les verrous du système de fichiers et la configuration du proxy du compte cible restent à confirmer.

Après les tests locaux du README, substituer le vrai domaine au domaine réservé ci-dessous.

```bash
SITE_URL=https://studio.example.org npm run bundle
```

La dernière ligne indique le répertoire horodaté. Contrôler dans ce répertoire out/sitemap.xml et dist/manifest.json. Transférer uniquement son contenu par SFTP ou gestionnaire cPanel. Il contient app.js, out, dist, package.json et package-lock.json. Ne jamais transférer les identifiants locaux, node_modules, les tests, les projets de référence ou le répertoire du dépôt. Le paquet de démonstration créé avec 127.0.0.1 doit être reconstruit.

## 2. Domaine, application et installation

1. Dans Domaines, créer le domaine ou sous-domaine avec une racine publique vide dédiée. Pointer les DNS selon les informations cPanel. Contrôler A, AAAA et les alias éventuels. Ne toucher à aucun autre site. Prévoir une préproduction isolée pour le premier essai.
2. Dans SSL/TLS Status, obtenir le certificat AutoSSL incluant le nom choisi. Tester le certificat puis activer la redirection HTTPS du domaine. Le serveur ajoute HSTS lorsque SITE_URL est en HTTPS. Confirmer le renouvellement du certificat avant exposition publique.
3. Dans Setup Node.js App, créer une application en mode Production. Sélectionner Node 24 si proposé, le domaine avec chemin vide, une racine d’application privée par exemple apps/razma/v1 hors de public_html et le fichier de démarrage app.js. Placer le journal Passenger dans un dossier privé. Remplacer uniquement le fichier d’exemple de cette nouvelle application par les fichiers de la version.
4. Saisir les variables du README dans l’interface. NODE_ENV vaut production. SITE_URL doit être identique au build. Utiliser pour RUNTIME_DIR un chemin absolu privé et stable, par exemple /home/UTILISATEUR/razma-runtime avec droits 700, accessible en écriture aux processus du compte. Ne pas fixer PORT sur cPanel. Passenger prend en charge l’écoute HTTP de l’application.
5. Utiliser Run NPM Install sur le paquet léger. Si un terminal est disponible, activer l’environnement par la commande fournie par cPanel puis vérifier `node -v`, `node -e "require('node:sqlite');require('nodemailer')"`. Préserver le lien node_modules géré par l’hébergeur. Aucune compilation Next sur le serveur.
6. Enregistrer puis utiliser Restart. Tester deux démarrages pour vérifier que les quotas persistent. En cas d’erreur 503, contrôler le journal privé, la correspondance de SITE_URL, les droits du dossier et la disponibilité de SQLite. Ne pas désactiver les limites pour contourner un échec.

### Déploiement par GitHub Actions

1. Dédier un compte FTP à la racine privée de l’application Node.js. Le workflow dépose directement `app.js`, `dist/`, `out/` et les deux fichiers npm dans `/` du compte FTP. Éviter la racine du compte d’hébergement et `public_html`, qui exposerait les fichiers serveur.
2. Dans **Settings → Secrets and variables → Actions**, renseigner les secrets du dépôt `FTP_SERVER` (nom d’hôte sans protocole ni chemin), `FTP_USERNAME` et `FTP_PASSWORD`. Le workflow utilise le port 21 et le chemin `/`. Le FTP simple transmet les identifiants et les fichiers en clair. Utiliser un mot de passe unique pour ce compte dédié.
3. Dans cPanel, définir `SITE_URL=https://razma.brunelcreative.com`, comme dans le [workflow](../.github/workflows/deploy.yml). Les paramètres SMTP et IA restent dans cPanel.
4. Pousser sur `master` ou lancer **Deploy RAZMA → Run workflow** sur cette branche. Après le lint, la compilation et les tests Node, le même job prépare le paquet avec `scripts/bundle.mjs` puis synchronise son contenu par FTP. Les pull requests exécutent aussi les tests Chromium et ne publient aucun fichier. Le fichier `.razma-ftp-sync-state.json` suit les fichiers publiés. Le transfert met à jour le dossier en place, sans vider la racine. Prévoir une fenêtre de maintenance pour les changements sensibles.
5. Dans cPanel, utiliser **Run NPM Install** à la première installation et après un changement de dépendances. Redémarrer l’application après une modification du serveur ou de ses variables, puis effectuer la recette de la section 4.

## 3. Messagerie

Prendre le nom d’hôte TLS et les paramètres indiqués par la configuration du compte mail. Utiliser le port 465 avec TLS implicite ou 587 avec STARTTLS obligatoire. SMTP_FROM doit être autorisé pour ce compte. CONTACT_TO reçoit les demandes. Le prospect n’apparaît que dans le Reply-To validé de la notification et comme destinataire de son accusé.

Dans Email Deliverability, utiliser les valeurs [SPF et DKIM proposées par o2switch](https://faq.o2switch.fr/cpanel/emails/delivrabilite-spf-dkim/) si cet hébergeur envoie les messages. Avec un autre SMTP utiliser ses propres valeurs. Publier chez le DNS faisant autorité. Fusionner les émetteurs dans un seul SPF et conserver les autres services légitimes. Publier la clé publique DKIM au sélecteur indiqué. Vérifier l’alignement du domaine visible avec SPF ou DKIM selon les [consignes d’authentification](https://support.google.com/mail/answer/81126).

Pour un domaine sans politique DMARC, commencer par un TXT à _dmarc avec `v=DMARC1; p=none` et ajouter rua vers une boîte de rapports autorisée si disponible. Ne pas affaiblir une politique existante. Après contrôle de tous les flux légitimes, envisager quarantine puis reject. Tester uniquement avec autorisation, vers des boîtes contrôlées. Vérifier les en-têtes Authentication-Results, le logo intégré, les accents, le RTL, la réponse au prospect et les courriers indésirables. L’acceptation SMTP ne garantit pas l’arrivée dans la boîte principale.

## 4. Recette Passenger et LiteSpeed

Conserver le cache de page désactivé au premier essai. Le [cache LiteSpeed/WebADC](https://faq.o2switch.fr/cpanel/o2switch/litespeed-cache-webadc/) est facultatif et peut changer l’IP du site. Si activé, exclure /api/*, respecter no-store et les en-têtes CSP. Désactiver les réécritures, fusions et minifications HTML/JS susceptibles d’invalider les empreintes. Les ressources /_next/static/ sont immuables. Vérifier aussi les journaux du proxy et la présence d’une adresse client fiable. Le serveur ignore les en-têtes de transfert non vérifiés. Si Passenger présente une adresse commune, les visiteurs partageront des limites. Faire confirmer par le support les en-têtes réellement écrasés et la chaîne de confiance avant toute adaptation.

```bash
curl -I https://studio.example.org/fr/
curl -I https://studio.example.org/ar-AE/work/diago/
curl -I https://studio.example.org/sitemap.xml
curl -i https://studio.example.org/api/chat
```

Attendre 200 sur les trois premières routes et 405 avec no-store sur la dernière. Vérifier dans le navigateur les quatre langues, les scripts dont le chemin contient des crochets encodés, la console CSP, les thèmes, les images, la FAQ et les deux scénarios SMTP autorisés. Contrôler que les chemins privés sont inaccessibles. Mesurer LCP, INP et CLS sur mobile après activation des optimisations de l’hébergeur.

## 5. Mise à jour et retour arrière

Archiver le paquet fonctionnel et sauvegarder les paramètres dans un emplacement sûr. Produire une nouvelle version horodatée, la vérifier en préproduction puis transférer dans une nouvelle racine privée. Lors d’une fenêtre de maintenance, changer la racine dans Setup Node.js App, réinstaller les dépendances et redémarrer. Si la racine n’est pas éditable, arrêter l’application, remplacer ensemble les cinq éléments du paquet dans la même racine, conserver les liens cPanel et relancer. Purger le cache éventuel et refaire la recette. Pour revenir en arrière, restaurer ensemble l’ancien paquet et ses variables, réinstaller, redémarrer, purger et vérifier. Conserver le dossier de quotas en dehors des versions.

## Recette de la voix

Inclure dictation.html, dictation.css et dictation.js du même export et le manifeste correspondant. Sur HTTPS, vérifier que les pages ordinaires interdisent le micro et que seule /dictation.html autorise sa propre origine dans Permissions-Policy. Un en-tête global ajouté par le proxy peut bloquer la dictée. Conserver les interdictions sur toutes les pages ordinaires. Vérifier aussi que la fenêtre de dictée conserve son lien avec la page appelante. Suivre le [protocole de recette vocale](assistant-vocal.md) sans exposer de données privées.
