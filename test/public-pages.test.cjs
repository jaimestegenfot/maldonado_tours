const assert = require('node:assert/strict');
const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
const pages = [
  { path: '/viajes', heading: 'Viajes y Naturaleza en la Amazonía' },
  { path: '/restaurantes', heading: 'Restaurantes Amazónicos' },
  { path: '/hospedajes', heading: 'Hospedajes en la Selva' },
];

async function run() {
  const options = new chrome.Options().addArguments(
    '--headless=new',
    '--window-size=1440,1000',
  );
  const driver = await new Builder()
    .forBrowser('chrome')
    .setChromeOptions(options)
    .build();

  try {
    for (const page of pages) {
      await driver.get(new URL(page.path, baseUrl).href);
      const heading = await driver.wait(
        until.elementLocated(By.css('main h1')),
        10000,
      );

      assert.equal(await heading.getText(), page.heading);
    }

    console.log('Prueba Selenium correcta: las páginas públicas cargan.');
  } finally {
    await driver.quit();
  }
}

run().catch((error) => {
  console.error('Falló la prueba Selenium de las páginas públicas:', error);
  process.exitCode = 1;
});
