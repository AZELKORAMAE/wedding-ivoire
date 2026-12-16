# Ivoire · AZ-ELKORAMAE & WISSAL

Invitation du 27 juillet 2027 à Londres. Cette version est indépendante de Wedding. Le Ritz et le programme sont des propositions, les horaires restent à confirmer.

## Déploiement

Sur Vercel, sélectionner le dépôt `wedding-ivoire`, la branche `main`, le dossier racine et le préréglage Other. Aucune étape de compilation n’est nécessaire. Le site est statique et ne nécessite aucune variable d’environnement.

Les polices, les illustrations et le piano sont locaux. L’ouverture déclenche la musique. Le bouton de langue permet de passer du français à l’anglais. L’écriture progressive respecte les préférences de réduction des animations. Pour changer la date, mettre à jour le texte, le compte à rebours et `wedding.ics`.

## Confirmations sur WhatsApp

1. Choisir « Bien reçu » et saisir son prénom et son nom.
2. Cliquer sur « Envoyer sur WhatsApp » pour ouvrir la conversation avec le message « Yes ! » et le nom complet.
3. Vérifier le message et appuyer sur « Envoyer » dans WhatsApp.

Le site ne conserve aucune réponse. Le lien `wa.me` est public. Pour changer de destinataire, modifier l’attribut `action` de `#guest-form` dans `index.html` avec le numéro international sans signe + ni espaces. Les anciens liens d’invitation restent valides. Leurs paramètres ne modifient pas le destinataire.

## Vérification

Lancer `python3 -m http.server 3000 --bind 127.0.0.1` à la racine pour tester le site. Le test `python3 test/whatsapp.py` utilise Playwright et Chromium pour vérifier la redirection sans contacter WhatsApp.

Les attributions et les conditions de réutilisation se trouvent dans `licenses/`.
