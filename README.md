# 🚛 FleetTrack - Système de Suivi de Flotte Géo-localisé

**FleetTrack** est une application complète de gestion et de suivi de flotte de véhicules en temps réel. Elle utilise une architecture moderne combinant la puissance de **React** pour l'interface et **PostGIS** pour les calculs géographiques avancés.

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![Tech](https://img.shields.io/badge/Stack-React%20%7C%20Node.js%20%7C%20PostgreSQL-green.svg)

## 🌟 Fonctionnalités Clés

- **Carte en Direct (Live Tracking) :** Visualisation de toute la flotte sur une carte interactive (Leaflet).
- **Trajectoires Réalistes :** Historique des déplacements tracé sur la carte avec simulation de mouvement continu.
- **Gestion de Flotte :** Interface CRUD complète pour ajouter, modifier ou supprimer des véhicules.
- **Recherche Géographique :**
  - Recherche par rayon (ex: "Quels camions sont à moins de 10km ?").
  - Recherche du véhicule le plus proche d'un point cliqué sur la carte.
- **Authentification Sécurisée :** Système d'inscription et de connexion pour les opérateurs.
- **Design Premium :** Interface claire (Light Mode) avec une esthétique moderne et soignée.

## 🛠️ Stack Technique

### Frontend
- **Framework :** React + TypeScript
- **Cartographie :** React-Leaflet (OpenStreetMap / CartoVoyager)
- **Styling :** Vanilla CSS (Design "Glassmorphism" & Premium)
- **API Client :** Axios

### Backend
- **Serveur :** Node.js + Express
- **Base de Données :** PostgreSQL + **PostGIS** (Extension spatiale)
- **Sécurité :** JWT (JSON Web Tokens) & Bcrypt pour le hachage des mots de passe

## 🚀 Installation & Configuration

### 1. Prérequis
- [Node.js](https://nodejs.org/) (v16+)
- [PostgreSQL](https://www.postgresql.org/) avec l'extension **PostGIS** installée.

### 2. Configuration de la Base de Données
1. Créez une base de données nommée `fleet_db`.
2. Exécutez le script d'initialisation :
   ```bash
   psql -U postgres -d fleet_db -f backend/migrations/init.sql
   ```

### 3. Lancement du Backend
```bash
cd backend
npm install
npm run dev
```
*Le backend tournera sur `http://localhost:5000`.*

### 4. Lancement du Frontend
```bash
cd first
npm install
npm run dev
```
*L'application sera accessible sur `http://localhost:5173`.*

## 🔑 Comptes de Test
- **Admin :** `admin` / `password`
- **Opérateur :** `operator` / `password`
- *Vous pouvez également cliquer sur **"S'inscrire"** pour créer votre propre compte.*

---

## 📸 Aperçu de l'Interface
- **Carte :** Design clair centré sur Abidjan, Côte d'Ivoire.
- **Recherche :** Outil de zone interactive (cercle orange).
- **Véhicules :** Tableau de bord de gestion avec statuts (Actif, Maintenance, Inactif).

---
*Projet réalisé dans le cadre du cours de Système Informatique et Géolocalisation.*
