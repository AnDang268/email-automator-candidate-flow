import { chromium, expect } from '@playwright/test';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    console.log('Navigating to Bulk QR Printing page...');
    await page.goto('http://localhost:5173/bulk-printing');

    console.log('Waiting for page content...');
    // Expect the header to be visible
    await expect(page.locator('h1:has-text("Bulk QR Printing")')).toBeVisible({ timeout: 10000 });

    console.log('Checking for filter dropdowns...');
    // Be more specific about locators
    await expect(page.locator('label:has-text("Product Group")')).toBeVisible();
    await expect(page.locator('label:has-text("Warehouse")')).toBeVisible();
    await expect(page.locator('label:has-text("Lot No")')).toBeVisible();

    console.log('Taking screenshot...');
    await page.screenshot({ path: 'verification.png', fullPage: true });

    console.log('Verification successful!');
  } catch (error) {
    console.error('Verification failed:', error);
    process.exit(1);
  } finally {
    await browser.close();
  }
})();
