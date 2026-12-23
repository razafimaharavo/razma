# Assistant vocal RAZMA — recette locale du 23 décembre 2026

[Aperçu français](assistant-fr.png) · [English](assistant-en.png) · [Malagasy](assistant-mg.png) · [العربية](assistant-ar-AE.png)

## Parcours du visiteur

Le texte est utilisable dès l’ouverture. L’icône de son active la lecture du dernier message et des prochaines réponses. Le visiteur peut arrêter une lecture, la relancer, couper le son ou réinitialiser sa conversation. Les états indiquent la disponibilité, l’attente de la fenêtre, l’écoute, la réflexion, la réponse disponible et la lecture. Réinitialiser annule la requête en cours côté navigateur et écarte toute réponse tardive. Un appel déjà transmis au fournisseur peut toutefois avoir consommé son quota.

Le bouton micro ouvre une fenêtre de dictée de même origine. Après lecture de l’avertissement, le visiteur choisit de commencer ou d’annuler. La reconnaissance est limitée à une intervention de 30 secondes maximum, sans redémarrage automatique. Le visiteur relit et peut corriger la transcription dans le champ de saisie avant de choisir Envoyer. Le micro reste indisponible pendant la lecture et la synthèse ne démarre pas tant que la fenêtre de dictée est active. En cas de refus, d’absence de voix ou de fenêtre bloquée, le texte reste disponible.

Les implémentations locales consultées dans les deux variantes de razma-portfolio utilisent RazmaAssistant.tsx. Le code du portfolio reste intact. L’interface de RAZMA reprend les commandes de lecture et de reconnaissance, avec action explicite avant chaque dictée. La priorité est donnée à la variante régionale choisie, puis aux voix disponibles de la même langue. La qualité, les langues installées et la prise en charge de la reconnaissance dépendent de l’appareil. Voir [SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) et [getVoices](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/getVoices).

## Données et protections

- Aucune capture audio n’est enregistrée ou téléversée par le code RAZMA. Le navigateur peut utiliser un service distant. L’avertissement précède la demande de micro. Les transcriptions validées suivent le même chemin JSON que les messages clavier.
- Sur le serveur de l’export, le micro reste interdit sur les pages normales. Seule la fenêtre /dictation.html possède une autorisation limitée à sa propre origine. Elle refuse l’encadrement et interdit les connexions réseau des scripts via sa CSP. Les échanges vérifient la fenêtre source et l’origine exacte. Le serveur Next de développement ne reproduit pas tous les en-têtes de l’export.
- Le navigateur garde dix échanges en mémoire, sans persistance du dialogue. Groq reçoit la question validée, un maximum de trois indices de sujets publics récents et les réponses publiques disponibles. Aucun historique libre, identifiant de conversation ou rôle fourni par le visiteur n’est accepté. Les indices peuvent influencer la sélection d’un sujet, sans donner accès à une autre session. Après navigation ou rechargement, la discussion repart à zéro.
- L’IA sélectionne jusqu’à deux réponses dans une base publique. Le serveur assemble des textes validés, avec des précisions adaptées à la boutique ou au mobile et des relances sur Diago ou Vigilyro. Le navigateur vérifie à son tour les passages et les affiche en texte. Le modèle ne reçoit aucun outil, secret ni accès aux emails ou fichiers. Une mauvaise classification reste possible. Les protections contre les injections de prompt ne sont pas infaillibles.
- La configuration Groq et les variables existantes sont conservées. Lors du contrôle local, le plafond était de 20 appels par jour UTC. Les limites existantes, dont les 24 tokens de sortie, restent actives. Une limite additionnelle de six questions par dix secondes et par adresse réseau réduit les rafales. Un modèle de raisonnement peut épuiser les tokens avant de retourner une sélection exploitable. Dans ce cas, comme lors des erreurs fournisseur ou du plafond journalier, la FAQ locale prend le relais. Aucune augmentation de budget ni nouvelle dépendance payante.

## Résultats observés

| Vérification                        | Résultat                                                                                                                                         |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| npm run lint et npm run bundle      | Réussite, 44 URL localisées et fenêtre de dictée séparée                                                                                         |
| npm test                            | 26 réussites                                                                                                                                     |
| npm run test:e2e                    | 23 réussites sous Chromium, dont 9 scénarios dédiés au chat vocal                                                                                |
| Export public HTML, JS, JSON et TXT | Aucune occurrence des valeurs configurées de la clé IA, du mot de passe SMTP ni du début de la consigne de classification recherchés             |
| Serveur de développement local      | Accueil français et fenêtre de dictée accessibles, contexte sécurisé, reconnaissance exposée, aucune voix installée dans le Chromium de contrôle |

La suite couvre les quatre langues, le RTL, les thèmes, les relances, les permissions refusées, le blocage de fenêtre, le mode texte, l’arrêt de la lecture, le micro inactif pendant la lecture, les réponses tardives, l’isolation entre onglets, le quota journalier, la limitation des rafales, les erreurs fournisseur et les sorties invalides. Les scénarios adversariaux incluent les instructions dissimulées, les données confidentielles, les URL, le balisage, les requêtes SQL, les faux historiques, les messages de fenêtre falsifiés et une transcription malveillante. Les tests existants des pages, du formulaire, des pièces jointes et du carrousel passent.

Les interfaces de reconnaissance et de synthèse sont simulées dans les parcours vocaux Playwright. Les fenêtres, les contrôles, le passage de messages entre fenêtres et l’API locale sont exercés dans le navigateur. Les réponses du fournisseur sont simulées. Aucun appel Groq réel, aucun enregistrement physique, aucune écoute acoustique, aucun envoi d’email réel ni déploiement.

## Vérification sur appareil

Sur un navigateur compatible, en HTTPS ou sur localhost, ouvrir le chat et choisir le son. Vérifier la langue et la qualité de la voix. Arrêter la lecture, ouvrir la dictée et autoriser le micro après l’avertissement. Dicter une question sans donnée personnelle, corriger le texte, puis envoyer. Vérifier la relance et l’absence de reprise automatique du micro. Refaire l’essai en refusant l’autorisation et en changeant de langue. Les tests physiques sur mobile et la qualité des voix, notamment en malagasy, restent à confirmer.
