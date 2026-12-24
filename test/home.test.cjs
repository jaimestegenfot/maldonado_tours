const assert = require('node:assert/strict');
const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const baseUrl = process.env.BASE_URL || 'http://localhost:3000';

async function run() {
  const options = new chrome.Options().addArguments(
    /*'--headless=new',*/
    '--window-size=1440,1000',
  );
  const driver = await new Builder()
    .forBrowser('chrome')
    .setChromeOptions(options)
    .build();

  try {
    await driver.get(baseUrl);
    await driver.wait(until.elementLocated(By.css('main h1')), 10000);

    assert.match(await driver.getTitle(), /PEM Tours/i);

    const heading = await driver.findElement(By.css('main h1')).getText();
    assert.match(heading, /Explora la Amazonía y sus maravillas/);

    const exploreLink = await driver.findElement(
      By.linkText('Explorar Destinos'),
    );
    assert.equal(
      await exploreLink.getAttribute('href'),
      new URL('/zones', baseUrl).href,
    );

    console.log('Prueba Selenium correcta: la página principal está disponible.');
  } finally {
    await driver.quit();
  }
}

run().catch((error) => {
  console.error('Falló la prueba Selenium:', error);
  process.exitCode = 1;
});
