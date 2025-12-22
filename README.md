# Q-Serve 🎫

> Système de gestion de file d'attente moderne avec interface temps réel.

![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)
![Node.js](https://img.shields.io/badge/Node.js-20-green?logo=node.js)
![Docker](https://img.shields.io/badge/Docker-Ready-blue?logo=docker)
![License](https://img.shields.io/badge/License-MIT-yellow)

## ✨ Fonctionnalités

| Module | Description |
|--------|-------------|
| **🏠 Accueil** | Hub central avec navigation vers tous les espaces |
| **👤 Espace Client** | Ticket virtuel mobile-first avec suivi temps réel |
| **🖥️ Dashboard Agent** | Gestion des files, appels clients, changement de statut |
| **📺 Écran Display** | Mode TV pour salle d'attente avec annonce vocale |
| **🔐 Sécurité** | Mots de passe hashés (bcrypt), validation des entrées |
| **🐳 Docker** | Déploiement conteneurisé prêt à l'emploi |

## 🚀 Démarrage Rapide

### Option 1 : Docker (Recommandé)

```bash
docker-compose up -d --build
```

Accès :
- Frontend : http://localhost:3000
- Backend : http://localhost:3001
- MySQL : localhost:3306 (root/root)

### Option 2 : Manuel

**1. Base de données**
```bash
# Importer le schéma SQL
mysql -u root < backend/database.sql
```

**2. Backend**
```bash
cd backend
npm install
npx ts-node src/scripts/hash_passwords.ts  # Migrer les mots de passe
npm start
```

**3. Frontend**
```bash
npm install
npm run dev
```

## 📁 Structure

```
q-serve/
├── src/app/              # Pages Next.js
│   ├── page.tsx          # Accueil
│   ├── login/            # Connexion agent
│   ├── agent/            # Dashboard
│   ├── client/           # Interface client
│   └── display/          # Écran TV
├── backend/
│   ├── src/routes/       # API Express
│   ├── database.sql      # Schéma BDD
│   └── Dockerfile
├── docker-compose.yml
└── Dockerfile
```

## 🔧 Configuration

Les variables d'environnement (Docker ou manuel) :

| Variable | Défaut | Description |
|----------|--------|-------------|
| `DB_HOST` | localhost | Hôte MySQL |
| `DB_USER` | root | Utilisateur MySQL |
| `DB_PASSWORD` | (vide) | Mot de passe MySQL |
| `DB_NAME` | qserve | Nom de la base |

## 📖 Utilisation

### Agents
1. Connectez-vous sur `/login` (ex: Agent1 / password123)
2. Passez en statut "Disponible"
3. Appelez les clients et terminez les services

### Clients
1. Sur `/client`, entrez votre nom
2. Recevez un ticket virtuel
3. Attendez l'appel (mise à jour automatique)

### Affichage
- `/display` : Mode plein écran pour salle d'attente
- Annonces vocales automatiques
- Son de notification (call.mp3)

## 🛠️ Stack Technique

- **Frontend** : Next.js 15, React 19, Tailwind CSS v4, DaisyUI v5
- **Backend** : Node.js, Express 5, TypeScript, Socket.io
- **Base de données** : MySQL 8
- **Sécurité** : bcrypt, express-validator
- **DevOps** : Docker, Docker Compose

## 📜 Licence

MIT License
