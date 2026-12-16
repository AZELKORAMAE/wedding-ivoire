# Ivoire · AZ-ELKORAMAE & WISSAL

Invitation du 27 juillet 2027 à Londres. Cette version est indépendante de Wedding. Le Ritz et le programme sont des propositions, les horaires restent à confirmer.

## Déploiement

Sur Vercel, sélectionner le dépôt `wedding-ivoire`, la branche `main`, le dossier racine et le préréglage Other. Aucune étape de compilation n’est nécessaire. Le site est statique et ne nécessite aucune variable d’environnement.

Les polices, les illustrations et le piano sont locaux. L’ouverture déclenche une version instrumentale de « My Heart Will Go On ». La musique se met en pause quand la page est masquée, perd le focus ou ouvre WhatsApp. Le bouton de musique permet de reprendre la lecture. Le bouton de langue permet de passer du français à l’anglais. L’écriture progressive respecte les préférences de réduction des animations. Pour changer la date, mettre à jour le texte, le compte à rebours et `wedding.ics`.

## Créer une enveloppe PDF

Ouvrir [le générateur](https://wedding-ivoire.vercel.app/admin). Cette page publique ne demande aucun mot de passe et n’offre aucun accès à des données administratives. Elle génère les fichiers uniquement dans le navigateur.

1. Saisir le prénom et le nom dans les champs facultatifs et choisir le français ou l’anglais. Pour un prénom composé, remplir les deux champs. Si on colle le nom complet uniquement dans le premier champ, le premier mot est pris pour prénom et le reste pour nom. L’aperçu se met à jour automatiquement.
2. Utiliser « Partager le PDF » sur un téléphone compatible et choisir WhatsApp, ou télécharger le PDF puis le joindre comme document.
3. Dans le PDF, toucher l’enveloppe pour ouvrir le site. Si le lecteur de PDF ne gère pas les liens, le bouton « Copier le lien du faire-part » permet de partager aussi le lien dans le message.

Le lien du PDF et le lien copié incluent le prénom et le nom après le signe `#`. Cette partie du lien reste dans le navigateur lors du chargement du site. Toute personne qui reçoit le lien peut lire le nom. Régénérer les anciennes enveloppes pour bénéficier du préremplissage. La destination est définie dans `admin/enveloppe.js` et imprimée sur l’enveloppe. La modifier aux deux endroits en cas de changement de domaine. Les PDF déjà distribués conservent leur lien.

## Confirmations sur WhatsApp

1. Choisir « Bien reçu » et vérifier ou compléter son prénom et son nom. Les deux champs restent modifiables.
2. Cliquer sur « Envoyer sur WhatsApp » pour ouvrir la conversation avec le message « Yes ! » et le nom complet.
3. Vérifier le message et appuyer sur « Envoyer » dans WhatsApp.

Le site ne conserve aucune réponse. Le lien `wa.me` est public. Pour changer de destinataire, modifier l’attribut `action` de `#guest-form` dans `index.html` avec le numéro international sans signe + ni espaces. Les anciens liens d’invitation restent valides. Leurs paramètres ne modifient pas le destinataire.

## Vérification

Lancer `python3 -m http.server 3000 --bind 127.0.0.1` à la racine pour tester le site. Le test `python3 test/whatsapp.py` utilise Playwright et Chromium pour vérifier la redirection sans contacter WhatsApp.

Le test `python3 test/envelope.py` vérifie le fichier, son lien, le partage simulé et les événements de pause avec Chromium, Playwright et PyMuPDF.

Les attributions et les conditions de réutilisation se trouvent dans `licenses/`.
