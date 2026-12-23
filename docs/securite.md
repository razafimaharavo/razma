# Sécurité de RAZMA 1.0

## Périmètre

Revue du code et tests locaux. Il ne s’agit ni d’un audit indépendant ni d’une certification. Le modèle de menace inclut les entrées malveillantes sur les deux formulaires, les réponses du fournisseur, le spam SMTP, les dépenses IA et les erreurs de publication. Le serveur d’hébergement, les DNS et les services externes n’ont pas été audités.

## Mesures en place

- L’API exige des POST de même origine. Le serveur borne les requêtes JSON à 16 Kio. Seule la route de contact accepte également le format multipart, avec une limite de 5 Mio plus 24 Kio pour les champs et les séparateurs. Une requête inattendue reçoit un statut d’erreur sans trace technique. L’origine seule est falsifiable par un client non navigateur.
- Les fichiers servis proviennent de out. Les traversées de chemin sont refusées, les pages HTML autorisées sont inscrites dans le manifeste. La CSP autorise les scripts locaux et les empreintes des scripts Next. Les styles intégrés sont permis pour le rendu. Encadrement interdit, détection MIME désactivée, permissions limitées. HSTS dépend de la configuration HTTPS. Maintenir out en lecture seule pour tout processus de publication non autorisé et sans liens symboliques vers des données privées.
- Le formulaire impose le consentement, un champ leurre vide, des longueurs, des catégories connues et une adresse unique. Il rejette les caractères de contrôle dans les champs courts. Sujets et destinataire interne sont déterminés côté serveur. Les champs sont échappés dans le HTML. Le serveur accepte un fichier PDF, JPEG ou PNG, contrôle la taille, l’extension, le type déclaré et la signature initiale, puis normalise le nom. Le fichier reste en mémoire jusqu’à son envoi à la boîte de l’agence. Ces contrôles ne constituent pas une analyse antivirus. Configurer le filtrage des pièces jointes sur la boîte de réception et limiter les données sensibles transmises. Le logo CID est lu depuis un chemin fixe. L’accusé ne reprend aucune donnée libre, afin de limiter son usage comme relais de spam.
- Envoi principal avant accusé. Un refus principal ne retourne jamais de succès. Un échec de l’accusé produit un état distinct. Pas de relance automatique. Un délai réseau dépassé peut laisser l’état réel incertain. Contrôler la boîte avant un nouvel envoi.
- Les requêtes SQLite sont paramétrées. Les compteurs utilisent un HMAC SHA-256 avec clé aléatoire persistante dans la base privée. Les mises à jour conditionnelles sont atomiques. Les identifiants restent pseudonymes et doivent être protégés. Nettoyage des compteurs échus lors de la prochaine opération. Aucune conversation ni demande persistée par l’application. Les messages reçus restent dans les boîtes concernées. Définir séparément la conservation chez le fournisseur IA, le serveur SMTP et l’hébergeur.
- Les erreurs applicatives ne contiennent ni adresse, ni corps de requête, ni clé. Les journaux d’accès et les sauvegardes de l’hébergeur sont hors de ce contrôle. Restreindre leur accès et leur durée. Protéger .env et le dossier des compteurs. Éviter toute donnée personnelle dans les URL.

## Chat et IA

Selon les principes de [défense en profondeur de l’OWASP](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html), les questions sont isolées des instructions, normalisées, filtrées et limitées à 500 unités UTF-16. Les indices d’injection, URL courantes, courriels et certaines séquences numériques sont bloqués. Ce filtre peut refuser une question légitime et laisser passer une formulation détournée. Aucune protection contre l’injection de prompt n’est infaillible.

Les transcriptions passent par le même champ et le même endpoint que les saisies clavier. La dictée est isolée dans une fenêtre dédiée. Voir le [rapport vocal](assistant-vocal.md).

Le contenu système se limite à une consigne et des informations publiques locales. Aucun secret, outil, navigateur, fichier, interpréteur, historique ou résultat de recherche n’est fourni au modèle. La seule destination est l’URL HTTPS administrée, sans redirection. Auditer cette URL avant activation. La clé est transmise par en-tête. Une sortie valide contient zéro à deux indices entiers connus. Tout texte libre ou indice inconnu est écarté. Le serveur assemble les textes publics, puis React les affiche en texte. Une manipulation réussie de la classification peut produire une réponse hors sujet. Elle ne peut pas déclencher une action commerciale ou technique. La logique SMTP suit une route indépendante.

Le fournisseur a 6,5 secondes pour répondre. La complétion est bornée à 24 tokens et la réponse lue à 16 384 caractères. Le contexte d’entrée comprend le corpus éditorial fixe, une question et jusqu’à trois identifiants numériques de sujets publics validés. Le nombre de tokens d’entrée varie avec la langue et le modèle. Les dernières interactions restent en mémoire dans la page, dix maximum. Une requête ne contient pas les questions précédentes.

## Limites et risques résiduels

| Portée                                  | Plafond                                      |
| --------------------------------------- | -------------------------------------------- |
| API globale                             | 600 requêtes par minute                      |
| Adresse réseau et route                 | 30 par minute                                |
| Chat par adresse réseau                 | 6 par 10 secondes                            |
| Formulaire par adresse réseau           | 5 par 15 minutes                             |
| Formulaire par adresse email normalisée | 2 par heure                                  |
| Envois principaux                       | 40 tentatives par heure                      |
| IA                                      | AI_DAILY_CALLS par jour UTC, zéro par défaut |

Une limite supplémentaire s’applique aux requêtes multipart, avec dix tentatives par adresse réseau et soixante au total par tranche de quinze minutes. Les tentatives, y compris certains échecs, consomment le quota sans remboursement. Les fenêtres démarrent à la première demande sauf le budget IA qui utilise la date UTC. Ces limites supposent que les processus voient le même fichier avec des verrous fiables. Un proxy commun peut regrouper plusieurs visiteurs. Un robot distribué peut épuiser les quotas, provoquer des refus ou solliciter des tiers par accusé. Les alias email peuvent contourner une limite par adresse. Si nécessaire, ajouter un contrôle anti-robot accessible avant tout relèvement de plafond.

Le plafond d’appels borne le volume. Pour un budget monétaire strict, paramétrer aussi un plafond de dépenses chez le fournisseur, calculer le coût maximal d’une requête avec le tokenizer et les tarifs du modèle retenu, puis ajuster le nombre d’appels. Renouveler les clés après incident, désactiver l’IA avec AI_DAILY_CALLS=0 et redémarrer Passenger. Vérifier régulièrement les avis de dépendances et reconstruire après correctif.
