import { chromium } from 'playwright';

const PORT = 3000;

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto(`http://localhost:${PORT}`, { waitUntil: 'load', timeout: 10000 });

    const h1 = await page.locator('h1').first().textContent();
    console.log(`Page H1: "${h1}"`);

    // Get all input elements
    const inputs = await page.locator('input').all();
    console.log(`\nTotal inputs: ${inputs.length}`);

    for (let i = 0; i < inputs.length; i++) {
      const type = await inputs[i].getAttribute('type');
      const placeholder = await inputs[i].getAttribute('placeholder');
      const visible = await inputs[i].isVisible();
      if (visible || type === 'text' || type === 'password') {
        console.log(`  Input ${i}: type=${type}, placeholder="${placeholder}", visible=${visible}`);
      }
    }

    // Get buttons
    const buttons = await page.locator('button').allTextContents();
    console.log(`\nButtons found: ${buttons.filter(b => b.trim()).join(', ')}`);

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await browser.close();
  }
})();
