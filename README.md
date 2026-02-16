## NOCIBE Supply Backend

API NestJS pilotant l'authentification, le catalogue produits et le cycle de vie des commandes pour les interfaces client & admin.

### Prérequis

- Node.js 20+
- MySQL 8 (ou instance compatible)
- npm 10+

### Installation

```bash
npm install
cp .env.example .env        # renseigner DATABASE_URL, JWT_SECRET, etc.
```

### Scripts utiles

```bash
npm run start:dev            # serveur en watch mode
npm run build && npm start   # build + mode production
npm run lint                 # ESLint
npm run test                 # tests unitaires

# Prisma
npm run prisma:generate      # génère le client
npm run migrate:dev          # crée/alimente les migrations en local
npm run prisma:migrate       # applique les migrations dans l'environnement cible
npm run db:seed              # insère les comptes/admin + produits de démo
```

### Base de données

1. Assurez-vous que `DATABASE_URL` pointe vers une base vide (`mysql://user:pass@host:3306/nocibe`).
2. Exécutez `npm run migrate:dev` pour créer le schéma (`prisma/migrations/20260211000000_init`).
3. (Optionnel en CI/Prod) utilisez `npm run prisma:migrate` pour appliquer les migrations sans état local.
4. Lancez `npm run db:seed` pour créer l'admin `admin@nocibe.com`, un client de test et les produits de référence.

Les migrations Prisma étant versionnées, il suffit de reproduire les étapes ci-dessus pour reconstituer l'environnement.

### Structure principale

- `src/auth`, `src/users`, `src/products`, `src/orders` : modules métier (JWT, rôles, CRUD, flux de commande).
- `prisma/schema.prisma` : modèle de données (utilisateurs, produits, commandes, historique, paniers).
- `prisma/seed.ts` : données initiales (admin + client + catalogue + commande exemple).

### Débogage & outils

- `npm run prisma:studio` ouvre Prisma Studio pour consulter/éditer les tables.
- `POST /auth/login` retourne un JWT à utiliser dans les appels protégés (`Authorization: Bearer ...`).
- `POST /orders` permet de créer des commandes clients (vérifie les stocks, journalise l'historique).

### Tests

```bash
npm run test         # unitaires
npm run test:e2e     # e2e (Testcontainers + Supertest)
npm run test:cov     # couverture
```

> Les tests e2e démarrent un MySQL éphémère via Docker (Testcontainers). Assurez-vous que Docker Desktop est lancé et accessible avant d'exécuter `npm run test:e2e`.

### Notes de déploiement

- Configurer les variables d'environnement (`PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`).
- Exécuter `npm run prisma:migrate` puis `npm run db:seed` (si nécessaire) avant de démarrer l'API (`npm run start:prod`).
- Prévoir un job récurrent pour surveiller les stocks critiques ou déléguer cela au front-office admin.
