# IKIGAÏ Market API - Documentation des Endpoints

## Vue d'ensemble

API REST pour l'application IKIGAÏ Market, développée avec Node.js, TypeScript et Express.

**Base URL** : `http://localhost:3001/api/v1`

**Version** : v1

**Authentification** : JWT (Bearer Token)

---

## 🔐 Endpoints d'Authentification

### 1. Inscription (Register)

**Endpoint** : `POST /api/v1/auth/register`

**Description** : Créer un nouveau compte utilisateur

**Headers** :
```
Content-Type: application/json
```

**Body** :
```json
{
  "phone": "771234567",
  "full_name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

**Validation** :
- `phone` : string, 10-20 caractères, requis
- `full_name` : string, 2-255 caractères, optionnel
- `email` : email valide, optionnel, unique
- `password` : string, minimum 8 caractères, requis

**Réponse - Succès (201)** :
```json
{
  "success": true,
  "code": "AUTH_REGISTER_SUCCESS",
  "message": "Inscription réussie",
  "data": {
    "user": {
      "id": "uuid-string",
      "phone": "771234567",
      "full_name": "John Doe",
      "email": "john@example.com",
      "role": "client"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Réponse - Erreur (400)** :
```json
{
  "success": false,
  "code": "VALIDATION_ERROR",
  "message": "Données invalides",
  "errors": [
    {
      "field": "phone",
      "message": "Numéro de téléphone requis"
    }
  ]
}
```

**Réponse - Erreur (409)** :
```json
{
  "success": false,
  "code": "AUTH_USER_ALREADY_EXISTS",
  "message": "Utilisateur déjà existant"
}
```

---

### 2. Connexion (Login)

**Endpoint** : `POST /api/v1/auth/login`

**Description** : Authentifier un utilisateur existant

**Headers** :
```
Content-Type: application/json
```

**Body** :
```json
{
  "phone": "771234567",
  "password": "password123"
}
```

**Validation** :
- `phone` : string, requis
- `password` : string, requis

**Réponse - Succès (200)** :
```json
{
  "success": true,
  "code": "AUTH_LOGIN_SUCCESS",
  "message": "Connexion réussie",
  "data": {
    "user": {
      "id": "uuid-string",
      "phone": "771234567",
      "full_name": "John Doe",
      "email": "john@example.com",
      "role": "client"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Réponse - Erreur (401)** :
```json
{
  "success": false,
  "code": "AUTH_INVALID_CREDENTIALS",
  "message": "Email ou mot de passe incorrect"
}
```

---

### 3. Rafraîchir Token (Refresh Token)

**Endpoint** : `POST /api/v1/auth/refresh`

**Description** : Générer un nouveau token d'accès avec un refresh token valide

**Headers** :
```
Content-Type: application/json
```

**Body** :
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Validation** :
- `refreshToken` : string JWT valide, requis

**Réponse - Succès (200)** :
```json
{
  "success": true,
  "code": "AUTH_REFRESH_SUCCESS",
  "message": "Token rafraîchi avec succès",
  "data": {
    "user": {
      "id": "uuid-string",
      "phone": "771234567",
      "full_name": "John Doe",
      "email": "john@example.com",
      "role": "client"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Réponse - Erreur (401)** :
```json
{
  "success": false,
  "code": "AUTH_INVALID_TOKEN",
  "message": "Token de rafraîchissement invalide"
}
```

---

### 4. Déconnexion (Logout)

**Endpoint** : `POST /api/v1/auth/logout`

**Description** : Invalider les tokens de l'utilisateur connecté

**Headers** :
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Body** : Aucun

**Réponse - Succès (200)** :
```json
{
  "success": true,
  "code": "AUTH_LOGOUT_SUCCESS",
  "message": "Déconnexion réussie"
}
```

**Réponse - Erreur (401)** :
```json
{
  "success": false,
  "code": "UNAUTHORIZED",
  "message": "Token manquant"
}
```

---

## 🔑 Tokens JWT

### Access Token
- **Durée** : 15 minutes
- **Payload** : `{ userId, role }`
- **Utilisation** : Dans le header `Authorization: Bearer <token>`

### Refresh Token
- **Durée** : 7 jours
- **Payload** : `{ userId }`
- **Stockage** : Hashé en base de données
- **Utilisation** : Pour régénérer l'access token

---

## 🛡️ Gestion des Erreurs

### Codes d'Erreur

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `VALIDATION_ERROR` | 400 | Données invalides |
| `AUTH_INVALID_CREDENTIALS` | 401 | Identifiants incorrects |
| `AUTH_INVALID_TOKEN` | 401 | Token invalide/expiré |
| `AUTH_INSUFFICIENT_PERMISSIONS` | 403 | Permissions insuffisantes |
| `AUTH_USER_ALREADY_EXISTS` | 409 | Utilisateur déjà existant |
| `NOT_FOUND` | 404 | Ressource non trouvée |
| `INTERNAL_SERVER_ERROR` | 500 | Erreur serveur |

### Format d'Erreur
```json
{
  "success": false,
  "code": "ERROR_CODE",
  "message": "Message d'erreur",
  "errors": [
    {
      "field": "nom_du_champ",
      "message": "Message de validation"
    }
  ]
}
```

---

## 🧪 Exemples de Test

### Test avec cURL

```bash
# 1. Inscription
curl -X POST http://localhost:3001/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "771234567",
    "full_name": "Test User",
    "email": "test@example.com",
    "password": "password123"
  }'

# 2. Connexion
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "771234567",
    "password": "password123"
  }'

# 3. Utiliser l'access token pour une requête protégée
curl -X POST http://localhost:3001/api/v1/auth/logout \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### Test avec JavaScript (fetch)

```javascript
// Inscription
const register = async () => {
  const response = await fetch('http://localhost:3001/api/v1/auth/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      phone: '771234567',
      full_name: 'Test User',
      email: 'test@example.com',
      password: 'password123'
    })
  });

  const data = await response.json();
  console.log(data);
};

// Connexion
const login = async () => {
  const response = await fetch('http://localhost:3001/api/v1/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      phone: '771234567',
      password: 'password123'
    })
  });

  const data = await response.json();
  console.log(data);
};
```

---

## 🔒 Sécurité

- **Mots de passe** : Hashés avec bcrypt (12 rounds)
- **Tokens** : JWT signés avec secrets dédiés
- **Validation** : Zod pour la validation des entrées
- **Rate limiting** : Implémenté (configurable)
- **CORS** : Configuré pour le frontend
- **Headers** : Sécurité avec Helmet

---

## 📊 Base de Données

Le schéma de base de données inclut :

- `users` : Utilisateurs (avec password hashé)
- `refresh_tokens` : Tokens de rafraîchissement (hashés)
- `categories` : Catégories de produits
- `products` : Produits
- `orders` : Commandes
- `order_items` : Articles de commande
- `cart_items` : Articles du panier
- `wishlist_items` : Liste de souhaits
- `promo_codes` : Codes promo
- `user_roles` : Rôles utilisateurs

---

## 🚀 Démarrage

```bash
# Installation
npm install

# Configuration DB
# Modifier .env avec DATABASE_URL

# Générer Prisma client
npm run db:generate

# Appliquer schéma DB
npm run db:push

# Démarrer serveur
npm run dev
```

**Serveur** : http://localhost:3001

---

*Documentation générée automatiquement - IKIGAÏ Market Backend v1.0.0*