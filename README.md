# MonTour

[![Vérifications](https://github.com/mmct13/q-serve/actions/workflows/verifications.yml/badge.svg?branch=master)](https://github.com/mmct13/q-serve/actions/workflows/verifications.yml)

**Les files d’attente sans la file.** L’usager voit l’attente avant de partir, prend son ticket sur son téléphone et vient quand son numéro approche. Conçu pour les administrations ivoiriennes, réglable sans toucher au code.

## Essayer en ligne

**[montour-ci.onrender.com](https://montour-ci.onrender.com)**

Hébergement gratuit : si personne n’est passé récemment, **le premier chargement prend une à deux minutes**. Les établissements (mairie, hôpital, impôts) sont fictifs, et la page de connexion propose des comptes pour essayer chaque rôle.

## Essayer sur son ordinateur

Il faut Docker.

```bash
git clone https://github.com/mmct13/q-serve.git
cd q-serve
docker compose up -d --build
```

Ouvrez http://localhost:3000. Les mêmes établissements fictifs s’animent tout seuls.

Pour voir un appel se propager, ouvrez côte à côte un ticket, la console agent et l’écran TV.

## Les espaces

| Adresse | Pour qui | Ce qu’on y fait |
|---|---|---|
| `/` | Tout le monde | Présentation du projet, démonstration et contacts (réglables dans « Plateforme ») |
| `client.montour.ci` | Usagers | Voir l’attente, les pièces à apporter, prendre un ticket |
| `/ticket/…` | Usagers | Suivre son tour en direct, être alerté à l’appel |
| `/rendez-vous/…` | Usagers | Retrouver son rendez-vous, le déplacer, l’annuler, confirmer son arrivée |
| `/ecran/…` | Salle d’attente | Numéro appelé, annonce vocale, temps d’attente, QR code |
| `/borne` | Accueil sur place | Prendre un ticket sur un écran tactile et l’imprimer, confirmer un rendez-vous |
| `/agent` | Agents | Appeler, rappeler, recevoir, transférer, faire une pause |
| `/admin/…` | Responsables, administrateurs | Tout régler |
| `/super` | Éditeur | Créer des organisations et des types d’établissement |

## Chaque client chez lui

Chaque organisation a son adresse (`clinique.montour.ci`, ou `clinique.localhost:3000` en local). On n’y trouve que ses sites, ses tickets, ses comptes et ses couleurs ; les pages des autres y répondent 404. L’adresse principale ne nomme aucun client. Seul le super-administrateur voit la liste complète.

Les identifiants sont propres à chaque client : deux établissements peuvent avoir un compte `accueil`. Sans sous-domaine (réseau local, adresse IP), on se connecte avec `accueil@clinique`.

## Comment un établissement est organisé

**Organisation → Sites → Services → Guichets**

- Un **service** tient une file. Une **démarche** est ce que l’usager vient faire : elle traverse un ou plusieurs services. À l’hôpital, le même ticket passe par l’accueil, la caisse puis la consultation.
- Vocabulaire, logo, couleur, horaires, jours fériés, priorités, délais, messages et annonce vocale se règlent dans l’interface.
- Un **nouveau type d’établissement** se crée en réglant un site, puis en l’enregistrant comme modèle.

Les pièces à fournir livrées par défaut sont des exemples : chaque administration doit les valider.

## Installation réelle

```bash
cp .env.example .env   # DEMO=0, puis choisissez les mots de passe
docker compose up -d --build
docker compose logs app   # mot de passe provisoire, si vous n’en avez pas fourni
```

Réglez `DOMAINE` et prévoyez un DNS et un certificat génériques (`*.montour.ci`). Placez l’application derrière un proxy HTTPS qui transmet `X-Forwarded-Proto` et `Host`. N’activez jamais `DEMO=1` sur une base contenant de vraies organisations.

## Tout se règle dans l’interface

Chaque réglage existe à trois niveaux. Le **type d’établissement** donne les valeurs de départ, l’**organisation** les adapte, un **site** peut faire exception. Seuls les écarts sont enregistrés : « Remettre la valeur d’origine » revient au niveau du dessus.

- **Organisation et site, onglet « Réglages »** : textes, vocabulaire, priorités, tickets, borne, papier, écran TV, notifications, guichets, couleurs, statistiques, droits des responsables, sécurité. Un aperçu montre les vraies pages avant d’enregistrer.
- **Site** : démarches (ordre, icône, prix indicatif, informations demandées, horaires particuliers), services, guichets, équipe, bornes, horaires.
- **Langues** : chaque organisation traduit ses textes elle-même. Sans traduction, le français s’affiche. L’écran TV reste en français.
- **Super-administrateur** : modules ouverts à chaque client, types d’établissement, nom, logo et textes de la plateforme, fuseau horaire, durée de conservation des tickets.

Pour ajouter un réglage dans le code, déclarez-le dans `src/lib/catalogue.ts` : le champ, la vérification, les trois niveaux et la remise à l’origine suivent. Utilisez-le ensuite avec `site.o["groupe.cle"]`, ou `v.t("groupe.cle")` pour un texte traduisible.

Restent fixes : la séparation entre clients, la protection des mots de passe, le journal, l’absence de classement des agents, la lisibilité des couleurs et les réglages du serveur (`.env`).

## Statistiques et avis

Onglet « Statistiques » de chaque organisation et de chaque site : file en direct, attente, heures de pointe, absents, avis, comparaison des sites, export pour Excel.
Les chiffres sont donnés par service et par guichet, **jamais par agent**, y compris dans l’export. Les avis sont exportés par jour, pas passage par passage.
La demande d’avis, sa question et ses réponses se règlent dans « Réglages », « Avis après la visite ».

## Rendez-vous

Le module est **fermé au départ** : le super-administrateur l’ouvre client par client. Chaque site choisit ensuite ses démarches, ses heures, la durée des créneaux et le nombre de places.

- L’usager réserve sans nom ni téléphone. Il garde un **code à 6 chiffres**, un QR code et un rappel dans son agenda. Un code perdu ne peut pas être retrouvé.
- Sur place, il confirme son arrivée sur son téléphone, à la borne ou auprès d’un agent, et reçoit un ticket normal.
- Il n’y a **qu’une seule file** : à son heure, le rendez-vous passe devant les personnes sans rendez-vous ; les priorités restent respectées. Arrivé trop tard, il devient un ticket ordinaire.
- Sans nombre fixé, les places sont calculées d’après les agents, les guichets et la durée du service. La moitié au plus est réservable, le reste est gardé pour ceux qui viennent sans rendez-vous.
- Les jours fériés et les fermetures bloquent les créneaux. Fermer un jour déjà réservé affiche un avertissement ; les personnes concernées voient la fermeture sur leur page.
- Limiter le nombre de rendez-vous par téléphone freine les abus, sans les empêcher tous.

## Démonstration en ligne

Avec `DEMO=1`, tout est remis à zéro chaque nuit à 3 h (heure d’Abidjan), ou au réveil si le serveur était éteint. Sont effacés : les établissements fictifs et ce qui a été créé avec `super.demo`. Les autres organisations ne sont pas touchées. Le bouton « Remettre à zéro maintenant » est dans l’espace super-administrateur.

### Gratuitement sur Render

La démonstration publique tourne ainsi, et se met à jour à chaque fusion dans `master`.

`render.yaml` et `Dockerfile.demo` mettent la démonstration en ligne sans frais : sur [Render](https://dashboard.render.com), « New », « Blueprint », puis ce dépôt.

- L’application et PostgreSQL partagent un seul conteneur, car la base gratuite de Render expire au bout de 30 jours. **Rien n’est conservé** : la démonstration repart de zéro à chaque réveil.
- Sans visite pendant 15 minutes, elle s’endort. La visite suivante attend une à deux minutes.
- Sans sous-domaines (`ADRESSE_UNIQUE=1`), tous les établissements partagent la même adresse et un compte créé se connecte avec `identifiant@organisation`.
- Pour un vrai client, suivez « Installation réelle », avec une base séparée et sauvegardée.

## Installer une borne

1. Dans les réglages du site, onglet « Bornes », ajoutez la borne : un code valable 15 minutes s’affiche.
2. Sur la borne, installez l’imprimante de tickets (papier 80 mm) et définissez-la comme imprimante par défaut.
3. Ouvrez `https://<client>.montour.ci/borne` dans Chrome et saisissez le code. À faire une seule fois.
4. Fermez Chrome, puis lancez-le en plein écran, sans fenêtre d’impression :

```
chrome.exe --kiosk --kiosk-printing https://<client>.montour.ci/borne
```

« Nouveau code » permet de remplacer l’appareil : l’ancien est déconnecté dès que le nouveau est activé.

## Développer

Node 24 ou plus, et Docker pour la base.

```bash
npm install
npm run base                     # PostgreSQL sur le port 5433
echo "DEMO=1" > .env.local
npm run dev
npm test                         # tests sur une base PostgreSQL jetable
```

### Branches et vérifications

Une branche par fonctionnalité (`feature/…`), fusionnée dans son sprint (`sprint/…`), puis dans `develop`. `master` reçoit les versions publiées.

À chaque envoi, GitHub Actions contrôle le style et les types, joue les tests sur PostgreSQL, démarre l’installation Docker complète et la démonstration en ligne. `master` refuse le code qui échoue.

## Comment ça marche

- **Next.js** et **PostgreSQL**, rien d’autre. Les migrations se jouent au démarrage.
- **Temps réel** : chaque mouvement émet un `NOTIFY` PostgreSQL, relayé aux écrans par Server-Sent Events.
- **Attente estimée** : la file est déroulée sur les guichets réellement ouverts, avec la durée médiane des derniers passages.
- **Priorités** : elles avancent l’heure d’arrivée d’un nombre de minutes. Personne n’est bloqué indéfiniment.
- **Vie privée** : ni nom, ni téléphone par défaut. Si un établissement demande des informations, elles sont effacées après la journée. Seul un cookie technique évite les tickets en double.
- **Notifications** : clés créées au premier démarrage et gardées en base. L’adresse du téléphone est effacée une fois le ticket clos.
- **Sécurité** : mots de passe hachés (scrypt), sessions révocables, droits vérifiés sur chaque action, journal des réglages.

## Limites actuelles

- Suivre son tour demande une connexion Internet. Sans notification activée, la page doit rester ouverte pour sonner.
- Les notifications exigent HTTPS (ou `localhost`). Sur iPhone, il faut d’abord ajouter la page à l’écran d’accueil.
- L’impression n’a pas encore été essayée sur une vraie imprimante thermique.
- L’annonce vocale utilise la voix française du navigateur.
- À venir : SMS/USSD, annonces en langues nationales, mode hors ligne.

L’ancienne version (Q-Serve) est conservée dans `archive/v1`.
