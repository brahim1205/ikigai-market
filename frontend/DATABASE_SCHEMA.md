# Schéma de Base de Données - IKIGAÏ Market

## Vue d'ensemble

Ce document décrit les tables de base de données nécessaires pour l'application IKIGAÏ Market, analysées à partir du code frontend côté administrateur et côté client.

## Tables Principales

### 1. Table `users` (Utilisateurs)
**Utilisation côté admin :** Gestion des comptes utilisateurs, authentification
**Utilisation côté client :** Connexion, profil utilisateur

```sql
CREATE TABLE users (
  id VARCHAR(255) PRIMARY KEY,
  phone VARCHAR(20) UNIQUE NOT NULL,
  full_name VARCHAR(255),
  email VARCHAR(255) UNIQUE,
  role ENUM('client', 'admin') DEFAULT 'client',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

**Champs requis par le frontend :**
- `id`, `phone`, `full_name`, `email`, `role`, `created_at`

---

### 2. Table `categories` (Catégories de produits)
**Utilisation côté admin :** Gestion des catégories, affichage dans le catalogue
**Utilisation côté client :** Navigation par catégories, affichage des produits

```sql
CREATE TABLE categories (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE,
  display_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

**Champs requis par le frontend :**
- `id`, `name`, `slug`, `display_order`, `is_active`

---

### 3. Table `products` (Produits)
**Utilisation côté admin :** CRUD complet des produits, gestion du catalogue
**Utilisation côté client :** Affichage des produits, recherche, panier, wishlist

```sql
CREATE TABLE products (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  original_price DECIMAL(10,2),
  discount DECIMAL(5,2),
  image VARCHAR(500),
  category_id INT,
  unit VARCHAR(50) DEFAULT 'pièce',
  stock INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (category_id) REFERENCES categories(id)
);
```

**Champs requis par le frontend :**
- `id`, `name`, `description`, `price`, `original_price`, `discount`, `image`, `category_id`, `unit`, `stock`, `is_active`, `created_at`, `updated_at`

---

### 4. Table `orders` (Commandes)
**Utilisation côté admin :** Gestion des commandes, statistiques de vente, suivi des statuts
**Utilisation côté client :** Historique des commandes, suivi des achats

```sql
CREATE TABLE orders (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  total DECIMAL(10,2) NOT NULL,
  status ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

**Champs requis par le frontend :**
- `id`, `user_id`, `total`, `status`, `created_at`, `updated_at`

---

### 5. Table `order_items` (Articles de commande)
**Utilisation côté admin :** Détails des commandes, statistiques de vente par produit
**Utilisation côté client :** Détails des commandes passées

```sql
CREATE TABLE order_items (
  id VARCHAR(255) PRIMARY KEY,
  order_id VARCHAR(255) NOT NULL,
  product_id INT NOT NULL,
  product_name VARCHAR(255) NOT NULL,
  quantity INT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  total DECIMAL(10,2) NOT NULL,

  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);
```

**Champs requis par le frontend :**
- `id`, `order_id`, `product_id`, `product_name`, `quantity`, `price`, `total`

---

### 6. Table `cart_items` (Articles du panier)
**Utilisation côté admin :** Non utilisé directement
**Utilisation côté client :** Persistance du panier entre sessions

```sql
CREATE TABLE cart_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id VARCHAR(255) NOT NULL,
  product_id INT NOT NULL,
  product_name VARCHAR(255) NOT NULL,
  product_price DECIMAL(10,2) NOT NULL,
  product_image VARCHAR(500),
  product_category VARCHAR(255),
  product_unit VARCHAR(50),
  quantity INT NOT NULL,
  original_price DECIMAL(10,2),
  discount DECIMAL(5,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);
```

**Champs requis par le frontend :**
- `id`, `user_id`, `product_id`, `product_name`, `product_price`, `product_image`, `product_category`, `product_unit`, `quantity`, `original_price`, `discount`

---

### 7. Table `wishlist_items` (Articles de la liste de souhaits)
**Utilisation côté admin :** Non utilisé directement
**Utilisation côté client :** Gestion de la wishlist

```sql
CREATE TABLE wishlist_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id VARCHAR(255) NOT NULL,
  product_id INT NOT NULL,
  product_name VARCHAR(255) NOT NULL,
  product_price DECIMAL(10,2) NOT NULL,
  product_image VARCHAR(500),
  product_category VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (product_id) REFERENCES products(id),

  UNIQUE KEY unique_wishlist_item (user_id, product_id)
);
```

**Champs requis par le frontend :**
- `id`, `user_id`, `product_id`, `product_name`, `product_price`, `product_image`, `product_category`, `created_at`

---

### 8. Table `promo_codes` (Codes promo)
**Utilisation côté admin :** Gestion des codes promo
**Utilisation côté client :** Application des réductions

```sql
CREATE TABLE promo_codes (
  id INT PRIMARY KEY AUTO_INCREMENT,
  code VARCHAR(50) UNIQUE NOT NULL,
  discount_type ENUM('percentage', 'fixed') NOT NULL,
  discount_value DECIMAL(10,2) NOT NULL,
  minimum_amount DECIMAL(10,2),
  maximum_discount DECIMAL(10,2),
  usage_limit INT,
  used_count INT DEFAULT 0,
  valid_from TIMESTAMP NOT NULL,
  valid_until TIMESTAMP NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Champs requis par le frontend :**
- `id`, `code`, `discount_type`, `discount_value`, `minimum_amount`, `maximum_discount`, `usage_limit`, `used_count`, `valid_from`, `valid_until`, `is_active`

---

### 9. Table `user_roles` (Rôles utilisateurs)
**Utilisation côté admin :** Gestion des permissions admin
**Utilisation côté client :** Non utilisé directement

```sql
CREATE TABLE user_roles (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'client',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id),
  UNIQUE KEY unique_user_role (user_id)
);
```

**Champs requis par le frontend :**
- `id`, `user_id`, `role`

---

## Tables pour le stockage des fichiers (optionnel)

### 10. Table `product_images` (Images des produits)
**Utilisation :** Gestion des images uploadées

```sql
CREATE TABLE product_images (
  id INT PRIMARY KEY AUTO_INCREMENT,
  product_id INT NOT NULL,
  filename VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100),
  size INT,
  path VARCHAR(500) NOT NULL,
  is_main BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (product_id) REFERENCES products(id)
);
```

---

## Vues et Requêtes Fréquentes

### Vue pour les statistiques clients
```sql
CREATE VIEW customer_stats AS
SELECT
  u.id,
  u.email,
  u.full_name,
  u.created_at as registration_date,
  COUNT(o.id) as total_orders,
  COALESCE(SUM(o.total), 0) as total_spent,
  MAX(o.created_at) as last_order_date
FROM users u
LEFT JOIN orders o ON u.id = o.user_id
GROUP BY u.id, u.email, u.full_name, u.created_at;
```

### Vue pour les statistiques produits
```sql
CREATE VIEW product_stats AS
SELECT
  p.id,
  p.name,
  p.category_id,
  c.name as category_name,
  p.stock,
  p.is_active,
  COUNT(oi.product_id) as total_sold,
  COALESCE(SUM(oi.total), 0) as total_revenue
FROM products p
LEFT JOIN categories c ON p.category_id = c.id
LEFT JOIN order_items oi ON p.id = oi.product_id
GROUP BY p.id, p.name, p.category_id, c.name, p.stock, p.is_active;
```

---

## Indexes Recommandés

```sql
-- Indexes pour les performances
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_active ON products(is_active);
CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);
CREATE INDEX idx_cart_items_user ON cart_items(user_id);
CREATE INDEX idx_wishlist_items_user ON wishlist_items(user_id);
CREATE INDEX idx_promo_codes_code ON promo_codes(code);
CREATE INDEX idx_promo_codes_active ON promo_codes(is_active);
```

---

## Données de Test

Les fichiers dans `src/lib/data/` contiennent des exemples de données pour chaque table, utilisées pour le développement et les tests de l'application frontend uniquement.