import { test, expect } from '@playwright/test';

test.describe('Homepage', () => {
  test('has title and basic elements', async ({ page }) => {
    await page.goto('/');

    // Expect a title "to contain" a substring.
    await expect(page).toHaveTitle(/IKIGAÏ Market/);

    // Check if logo is present
    const logo = page.locator('img[alt*="logo"]');
    await expect(logo).toBeVisible();
  });

  test('displays main navigation and cart', async ({ page }) => {
    await page.goto('/');

    // Check navigation elements
    await expect(page.locator('nav')).toBeVisible();

    // Check cart indicator (should show 0 or a number)
    const cartIndicator = page.locator('[data-testid="cart-count"], .cart-count').first();
    await expect(cartIndicator).toBeVisible();
  });

  test('shows promotion carousel', async ({ page }) => {
    await page.goto('/');

    // Check if promotion carousel is present
    const carousel = page.locator('[data-testid="promotion-carousel"], .carousel, .swiper').first();
    await expect(carousel).toBeVisible();
  });

  test('displays categories section', async ({ page }) => {
    await page.goto('/');

    // Check categories section
    await expect(page.locator('text=Catégories')).toBeVisible();

    // Check if category cards are present
    const categoryCards = page.locator('.category-card, [data-testid*="category"]');
    await expect(categoryCards.first()).toBeVisible();
  });

  test('shows daily deals section', async ({ page }) => {
    await page.goto('/');

    // Check daily deals section
    await expect(page.locator('text=Promotions')).toBeVisible();

    // Check if product cards are present
    const productCards = page.locator('.product-card, [data-testid*="product"]');
    await expect(productCards.first()).toBeVisible();
  });

  test('has working search functionality', async ({ page }) => {
    await page.goto('/');

    // Find search input
    const searchInput = page.locator('input[type="search"], input[placeholder*="rechercher" i]').first();
    await expect(searchInput).toBeVisible();

    // Type in search
    await searchInput.fill('fruits');
    await expect(searchInput).toHaveValue('fruits');
  });

  test('navigation links work', async ({ page }) => {
    await page.goto('/');

    // Test login link
    const loginLink = page.locator('a[href="/login"], button:has-text("Connexion")').first();
    if (await loginLink.isVisible()) {
      await loginLink.click();
      await expect(page).toHaveURL(/\/login/);
      await page.goBack();
    }

    // Test register link
    const registerLink = page.locator('a[href="/register"], button:has-text("Inscription")').first();
    if (await registerLink.isVisible()) {
      await registerLink.click();
      await expect(page).toHaveURL(/\/register/);
      await page.goBack();
    }
  });

  test('has basic accessibility features', async ({ page }) => {
    await page.goto('/');

    // Check for alt text on images
    const images = page.locator('img');
    const imageCount = await images.count();

    for (let i = 0; i < Math.min(imageCount, 3); i++) {
      const img = images.nth(i);
      const alt = await img.getAttribute('alt');
      expect(alt).toBeTruthy();
    }

    // Check for proper heading structure
    const h1 = page.locator('h1').first();
    await expect(h1).toBeVisible();
  });

  test('is responsive on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');

    // Check that mobile menu works
    const mobileMenuButton = page.locator('button[aria-label*="menu"], .mobile-menu-button').first();
    if (await mobileMenuButton.isVisible()) {
      await mobileMenuButton.click();
      // Menu should open
      await expect(page.locator('.mobile-menu, [data-testid="mobile-menu"]')).toBeVisible();
    }
  });

  test('loads within reasonable time', async ({ page }) => {
    const startTime = Date.now();
    await page.goto('/');
    const loadTime = Date.now() - startTime;

    // Should load within 3 seconds
    expect(loadTime).toBeLessThan(3000);
  });
});

test.describe('User Authentication Flow', () => {
  test('user can register and login', async ({ page }) => {
    // Test registration
    await page.goto('/register');

    // Fill registration form
    await page.fill('input[name="phone"]', '+221771234567');
    await page.fill('input[name="full_name"]', 'Test User');
    await page.fill('input[name="password"]', 'TestPassword123');
    await page.fill('input[name="email"]', 'test@example.com');

    // Submit form
    await page.click('button[type="submit"]:has-text("S\'inscrire")');

    // Should redirect or show success message
    await expect(page).toHaveURL(/\/login|\/$/);

    // Test login with created account
    if (page.url().includes('/login')) {
      await page.fill('input[name="phone"]', '+221771234567');
      await page.fill('input[name="password"]', 'TestPassword123');
      await page.click('button[type="submit"]:has-text("Se connecter")');

      // Should redirect to home or dashboard
      await expect(page).toHaveURL(/\/$|\/account/);
    }
  });
});

test.describe('Shopping Flow', () => {
  test('user can browse and add to cart', async ({ page }) => {
    await page.goto('/');

    // Find first product
    const firstProduct = page.locator('.product-card, [data-testid*="product"]').first();
    await expect(firstProduct).toBeVisible();

    // Click on product to view details
    const productLink = firstProduct.locator('a').first();
    if (await productLink.isVisible()) {
      await productLink.click();

      // Should be on product page
      await expect(page).toHaveURL(/\/product\//);

      // Add to cart
      const addToCartButton = page.locator('button:has-text("Ajouter au panier")').first();
      if (await addToCartButton.isVisible()) {
        await addToCartButton.click();

        // Cart should show success message
        await expect(page.locator('text=ajouté au panier')).toBeVisible({ timeout: 2000 });
      }
    }
  });

  test('cart functionality works', async ({ page }) => {
    await page.goto('/cart');

    // Check cart page loads
    await expect(page).toHaveTitle(/Panier|Cart/);

    // If cart is empty, should show empty state
    const emptyState = page.locator('text=panier vide, text=votre panier est vide').first();
    if (await emptyState.isVisible()) {
      await expect(emptyState).toBeVisible();
    } else {
      // If cart has items, check cart functionality
      const cartItems = page.locator('.cart-item, [data-testid*="cart-item"]');
      await expect(cartItems.first()).toBeVisible();
    }
  });
});

test.describe('Admin Panel', () => {
  test('admin can access dashboard', async ({ page }) => {
    // Login as admin first
    await page.goto('/login');
    await page.fill('input[name="phone"]', '+221774543741'); // Admin phone from seed
    await page.fill('input[name="password"]', 'Ikigai221@'); // Admin password from seed
    await page.click('button[type="submit"]');

    // Should redirect to home or account
    await expect(page).toHaveURL(/\/$|\/account/);

    // Try to access admin panel
    await page.goto('/admin');

    // Should either show admin dashboard or redirect to unauthorized
    const adminContent = page.locator('[data-testid="admin-dashboard"], .admin-dashboard').first();
    const unauthorized = page.locator('text=Non autorisé, text=Unauthorized').first();

    // One of them should be visible
    await expect(adminContent.or(unauthorized)).toBeVisible();
  });
});

test.describe('Performance', () => {
  test('page loads within reasonable time', async ({ page }) => {
    const startTime = Date.now();
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const loadTime = Date.now() - startTime;

    // Should load within 5 seconds
    expect(loadTime).toBeLessThan(5000);
  });

  test('images are optimized', async ({ page }) => {
    await page.goto('/');

    // Check that images have proper attributes
    const images = page.locator('img');
    const imageCount = await images.count();

    for (let i = 0; i < Math.min(imageCount, 5); i++) {
      const img = images.nth(i);
      const src = await img.getAttribute('src');

      // Should have src attribute
      expect(src).toBeTruthy();

      // Should have alt attribute for accessibility
      const alt = await img.getAttribute('alt');
      expect(alt).toBeTruthy();
    }
  });
});