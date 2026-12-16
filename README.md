# Ivoire · AZ-ELKORAMAE & WISSAL

Invitation du 27 juillet 2027 à Londres. Cette version est indépendante de Wedding. Le Ritz et le programme sont des propositions, les horaires restent à confirmer.

## Déploiement

Sur Vercel, sélectionner le dépôt `wedding-ivoire`, la branche `main`, le dossier racine et le préréglage Other. Aucune étape de compilation n’est nécessaire. Vercel exécute `api/rsvp.js` côté serveur. Un hébergement purement statique permet seulement l’envoi manuel.

Les polices, les illustrations et le piano sont locaux. L’ouverture déclenche la musique. Le bouton de langue permet de passer du français à l’anglais. L’écriture progressive respecte les préférences de réduction des animations. Pour changer la date, mettre à jour le texte, le compte à rebours et `wedding.ics`.

## Confirmations sur WhatsApp

1. Choisir « Bien reçu », saisir son prénom et son nom, puis confirmer sa présence.
2. Le serveur adresse un modèle de message WhatsApp à un destinataire fixe. L’écran de remerciement apparaît après acceptation par l’API de Meta. Cette réponse ne garantit pas la livraison sur le téléphone.
3. Si l’envoi automatique est indisponible, l’invité doit envoyer le message prérempli dans WhatsApp. Le lien simple demande de choisir le contact. Le lien personnalisé contient le numéro destinataire après `#wa=` et le vérifie contre l’empreinte SHA-256 attendue dans `invite.js`. Ce numéro est visible par les personnes qui reçoivent le lien. Il ne modifie jamais le destinataire du serveur.

### Configuration de WhatsApp Cloud API

Utiliser un expéditeur enregistré dans WhatsApp Business Platform, distinct du téléphone destinataire. Le destinataire doit avoir consenti aux notifications. Créer dans WhatsApp Manager un modèle français nommé `confirmation_mariage` à deux paramètres positionnels, puis attendre son approbation. Voici un exemple de texte à faire approuver.

> Mariage de AZ-ELKORAMAE et WISSAL — {{1}} {{2}} a bien reçu votre invitation et confirme sa présence le 27 juillet 2027.

Dans Vercel, ouvrir **Settings → Environment Variables** du projet, ajouter ces valeurs en production et redéployer. Ne jamais les committer.

| Variable | Valeur |
| --- | --- |
| `WHATSAPP_TOKEN` | Jeton serveur autorisé à envoyer des messages via `whatsapp_business_messaging` |
| `WHATSAPP_PHONE_NUMBER_ID` | Identifiant Meta du numéro expéditeur |
| `WHATSAPP_TO` | Numéro WhatsApp destinataire au format international sans espaces |
| `WHATSAPP_TEMPLATE` | Facultatif, par défaut `confirmation_mariage` |
| `WHATSAPP_LANGUAGE` | Facultatif, par défaut `fr`, à adapter à la langue approuvée |

Le site ne tient pas de registre des présences. La fonction transmet le prénom et le nom à Meta et ne les écrit pas dans ses journaux. Les limites par adresse et la déduplication temporaire en mémoire s’appliquent à chaque instance. En cas de diffusion publique, prévoir une limite de débit Vercel adaptée au trafic et surveiller la facturation de Meta.

## Tests

- `node --test test/rsvp.test.cjs` simule l’API de Meta sans envoyer de message.
- `vercel dev` sert la page et la fonction localement si la CLI Vercel est installée.
- Les attributions et les conditions de réutilisation se trouvent dans `licenses/`.
