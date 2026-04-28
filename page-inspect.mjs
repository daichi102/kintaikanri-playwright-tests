import { chromium } from 'playwright';

const PORT = 3000;

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    await page.goto(`http://localhost:${PORT}`, { waitUntil: 'load', timeout: 10000 });

    // Get all input elements with details
    const inputs = await page.locator('input').all();
    console.log(`Total inputs: ${inputs.length}`);

    for (let i = 0; i < inputs.length; i++) {
      const type = await inputs[i].getAttribute('type');
      const placeholder = await inputs[i].getAttribute('placeholder');
      const id = await inputs[i].getAttribute('id');
      const visible = await inputs[i].isVisible();
      console.log(`  Input ${i}: type=${type}, placeholder=${placeholder}, id=${id}, visible=${visible}`);
    }

    // Get all buttons with text
    const buttons = await page.locator('button').all();
    console.log(`\nTotal buttons: ${buttons.length}`);

    for (let i = 0; i < buttons.length && i < 5; i++) {
      const text = await buttons[i].textContent();
      const type = await buttons[i].getAttribute('type');
      const visible = await buttons[i].isVisible();
      console.log(`  Button ${i}: type=${type}, text="${text.trim().substring(0, 30)}", visible=${visible}`);
    }

    // Check if page has error
    const errors = await page.locator('[role="alert"]').allTextContents();
    console.log(`\nAlert messages: ${errors.join(', ')}`);

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await browser.close();
  }
})();
