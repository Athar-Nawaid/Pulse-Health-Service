import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const width of [1440, 375]) {
    const page = await browser.newPage({ viewport: { width, height: 950 } });
    page.on("pageerror", console.error);
    await page.goto("http://127.0.0.1:3000");
    await page.waitForSelector("tbody tr:nth-child(8)", { timeout: 5000 });
    const state = () =>
      page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.querySelector(".recharts-wrapper").clientWidth,
        ...Array.from(document.querySelectorAll("strong"), (n) => n.innerText),
      ]);
    console.log(width, await state());
    assert.equal((await state())[0], width);
    assert.ok((await state())[1] > 180);
    await page.getByText("View service").click();
    await page.waitForSelector("tbody tr:only-child");
    await page.getByLabel("from", { exact: true }).fill("2026-10-30");
    await page.getByText("1 day selected").first().waitFor({ timeout: 3000 });
    console.log(await state());
    await page.getByPlaceholder("Search services...").fill("zz");
    await page.getByText(/No matching/).waitFor({ timeout: 3000 });
    await page.getByRole("button", {name: "Reset"}).click();
    await page.waitForSelector("tbody tr:nth-child(8)");
    await page.getByText("Data quality", { exact: true }).click();
    assert.ok(await page.locator("dialog").isVisible());
  }
} finally {
  await browser.close();
}
