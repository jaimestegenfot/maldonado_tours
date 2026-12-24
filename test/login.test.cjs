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
    await driver.get(new URL('/auth/login', baseUrl).href);
    await driver.wait(until.elementLocated(By.id('login-email')), 10000);

    const emailInput = await driver.findElement(By.id('login-email'));
    const passwordInput = await driver.findElement(By.id('login-password'));
    const submitButton = await driver.findElement(
      By.css('button[type="submit"]'),
    );

    await emailInput.sendKeys('correo-invalido');
    await passwordInput.sendKeys('password123');
    await submitButton.click();
    await driver.wait(
      until.elementLocated(
        By.xpath("//*[normalize-space()='Ingresa un correo electrónico válido.']"),
      ),
      5000,
    );

    await emailInput.clear();
    await emailInput.sendKeys('prueba@example.com');
    await passwordInput.clear();
    await passwordInput.sendKeys('12345');
    await submitButton.click();
    await driver.wait(
      until.elementLocated(
        By.xpath("//*[normalize-space()='La contraseña debe tener al menos 6 caracteres.']"),
      ),
      5000,
    );

    console.log('Prueba Selenium correcta: validaciones del inicio de sesión.');
  } finally {
    await driver.quit();
  }
}

run().catch((error) => {
  console.error('Falló la prueba Selenium del login:', error);
  process.exitCode = 1;
});
