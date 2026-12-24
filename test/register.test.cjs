const assert = require('node:assert/strict');
const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const baseUrl = process.env.BASE_URL || 'http://localhost:3000';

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
    await driver.get(new URL('/auth/register', baseUrl).href);
    await driver.wait(until.elementLocated(By.id('register-name')), 10000);

    await driver.findElement(By.id('register-name')).sendKeys('Ana Prueba');
    await driver.findElement(By.id('register-email')).sendKeys('ana@example.com');
    await driver.findElement(By.id('register-password')).sendKeys('clave123');
    await driver
      .findElement(By.id('register-confirm-password'))
      .sendKeys('clave456');
    await driver.findElement(By.css('button[type="submit"]')).click();

    await driver.wait(
      until.elementLocated(
        By.xpath("//*[normalize-space()='Las contraseñas no coinciden.']"),
      ),
      5000,
    );

    await driver.findElement(By.id('register-confirm-password')).clear();
    await driver
      .findElement(By.id('register-confirm-password'))
      .sendKeys('clave123');
    await driver.findElement(By.css('button[type="submit"]')).click();

    await driver.wait(
      until.elementLocated(
        By.xpath(
          "//*[normalize-space()='Debes aceptar los términos de servicio y la política de privacidad.']",
        ),
      ),
      5000,
    );

    console.log('Prueba Selenium correcta: validaciones del registro.');
  } finally {
    await driver.quit();
  }
}

run().catch((error) => {
  console.error('Falló la prueba Selenium del registro:', error);
  process.exitCode = 1;
});
