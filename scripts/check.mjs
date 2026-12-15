import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const baseUrl = process.env.PREVIEW_URL ?? "http://127.0.0.1:4173";
const screenshotDir = path.resolve("artifacts", "screenshots");
const qaDir = path.resolve("artifacts", "qa");
await fs.mkdir(screenshotDir, { recursive: true });
await fs.mkdir(qaDir, { recursive: true });

function assert(condition, message) {
  if (!condition) throw new Error(`Assertion failed: ${message}`);
}

async function checkOverflow(page, label) {
  const result = await page.evaluate(() => ({
    viewport: window.innerWidth,
    html: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  assert(result.html <= result.viewport + 1 && result.body <= result.viewport + 1, `${label} horizontal overflow: ${JSON.stringify(result)}`);
  return result;
}

async function captureSection(page, selector, fileName, offset = 72) {
  await page.locator(selector).evaluate((element, topOffset) => {
    document.documentElement.style.scrollBehavior = "auto";
    const top = element.getBoundingClientRect().top + window.scrollY - topOffset;
    window.scrollTo(0, Math.max(0, top));
  }, offset);
  await page.waitForTimeout(450);
  await page.screenshot({ path: path.join(screenshotDir, fileName) });
}

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
  locale: "zh-CN",
  timezoneId: "Asia/Shanghai",
  colorScheme: "light",
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(`console: ${message.text()}`);
});

const results = {};
await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
await page.waitForSelector(".platform-card");
await page.waitForTimeout(1500);

results.desktopOverflow = await checkOverflow(page, "desktop");
results.stats = {
  platforms: await page.locator("#platformStat").innerText(),
  commands: await page.locator("#commandStat").innerText(),
  roadmap: await page.locator("#roadmapStat").innerText(),
};
assert(results.stats.platforms === "25", "25 platforms should load");
assert(results.stats.commands === "46", "46 commands should load");
assert(results.stats.roadmap === "4", "4 roadmap stages should load");
assert((await page.locator(".platform-card").count()) === 9, "first platform page should render nine cards");
assert((await page.locator("#platformMore").innerText()).includes("16"), "load more should report 16 remaining platforms");
await page.locator("#platformMore").click();
assert((await page.locator(".platform-card").count()) === 18, "platform load more should add nine cards");

// Platform category filter and keyword search.
await page.locator('[data-category="前端"]').click();
assert((await page.locator(".platform-card").count()) === 5, "frontend filter should show five platforms");
await page.locator('[data-category="全部"]').click();
await page.locator("#platformSearch").fill("Python");
assert((await page.locator(".platform-card").count()) === 3, "Python search should show three platforms");
await page.locator("#clearPlatformSearch").click();
assert((await page.locator(".platform-card").count()) === 9, "clearing search restores the first nine platforms");

// Favorite, drawer, and local persistence.
await page.locator('[data-favorite="mdn"]').click();
assert((await page.locator("#favoriteCount").innerText()) === "1", "favorite count should become one");
await page.locator("#favoriteEntry").click();
await page.waitForSelector(".favorites-drawer");
assert((await page.locator(".favorite-item").count()) === 1, "favorite drawer should show MDN");
assert((await page.locator(".favorite-item").innerText()).includes("MDN Web Docs"), "favorite item name should match");
await page.locator("#favoritesClose").click();
assert(await page.locator("#favoritesLayer").getAttribute("hidden") !== null, "favorite drawer should close");

// Commands: pill filter, copy, keyword search, and load more.
assert((await page.locator(".command-card").count()) === 8, "Git category should initially show eight commands");
await page.locator('[data-copy="git-init"]').click();
await page.waitForSelector('[data-copy="git-init"].is-copied');
assert((await page.locator('[data-copy="git-init"]').innerText()).includes("已复制"), "copy button should show confirmation");
await page.locator('[data-command-category="全部"]').click();
assert((await page.locator(".command-card").count()) === 8, "all category starts with eight visible rows");
assert((await page.locator("#commandMore").innerText()).includes("38"), "load more should report 38 remaining commands");
await page.locator("#commandMore").click();
assert((await page.locator(".command-card").count()) === 16, "load more should show sixteen commands");
await page.locator("#resetCommandFilters").evaluate(() => {});
await page.locator('[data-command-category="SQL"]').click();
assert((await page.locator(".command-card").count()) === 8, "SQL category should show eight commands");
await page.locator("#commandSearch").fill("创建数据表");
assert((await page.locator(".command-card").count()) === 1, "command keyword search should narrow to one result");
assert((await page.locator(".command-card").innerText()).includes("CREATE TABLE"), "command search result should match CREATE TABLE");
await page.locator("#clearCommandSearch").click();

// Global search jumps to a platform and highlights it.
await page.locator("#globalSearch").fill("MDN");
await page.waitForSelector(".search-result");
assert((await page.locator(".search-result").first().innerText()).includes("MDN"), "global search should find MDN");
await page.locator(".search-result").first().click();
await page.waitForTimeout(550);
assert(await page.locator('.platform-card[data-id="mdn"]').evaluate((node) => node.classList.contains("is-flash")), "global search should flash target card");

// Keyboard shortcut focuses command search.
await page.locator(".hero h1").click();
await page.keyboard.press("/");
assert((await page.evaluate(() => document.activeElement?.id)) === "commandSearch", "slash shortcut should focus command search");

// Roadmap completion and persistence.
await page.locator('[data-roadmap-toggle="foundation"]').click();
await page.locator('[data-roadmap-toggle="language"]').click();
assert((await page.locator("#roadmapProgressText").innerText()).includes("2 / 4"), "roadmap progress should update to 2 of 4");
assert((await page.locator("#roadmapProgressPercent").innerText()) === "50%", "roadmap percentage should be 50%");
results.storedBeforeReload = await page.evaluate(() => ({
  favorites: JSON.parse(localStorage.getItem("devstart:favorites") || "[]"),
  roadmap: JSON.parse(localStorage.getItem("devstart:roadmap") || "[]"),
}));
assert(results.storedBeforeReload.favorites.includes("mdn"), "favorite stored in localStorage");
assert(results.storedBeforeReload.roadmap.length === 2, "roadmap progress stored in localStorage");

// Reload and confirm persisted state plus clean final screenshots.
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector(".platform-card");
await page.waitForTimeout(1400);
assert((await page.locator("#favoriteCount").innerText()) === "1", "favorite count persists after reload");
assert((await page.locator("#roadmapProgressText").innerText()).includes("2 / 4"), "roadmap progress persists after reload");

await page.evaluate(() => {
  document.documentElement.style.scrollBehavior = "auto";
  window.scrollTo(0, 0);
  document.querySelectorAll(".reveal").forEach((element) => element.classList.add("is-visible"));
});
await page.waitForTimeout(180);
await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
await page.waitForTimeout(300);
results.heroScrollBeforeShot = await page.evaluate(() => window.scrollY);
await page.screenshot({ path: path.join(screenshotDir, "01-hero.png") });
await page.screenshot({ path: path.join(screenshotDir, "02-full-page.png"), fullPage: true });

await captureSection(page, "#platforms", "03-platforms.png");
await captureSection(page, "#commands", "04-commands.png");
await captureSection(page, "#roadmap", "05-roadmap.png");

await page.locator("#favoriteEntry").click();
await page.waitForSelector(".favorites-drawer");
await page.waitForTimeout(250);
await page.screenshot({ path: path.join(screenshotDir, "06-favorites.png") });
await page.locator("#favoritesClose").click();

// Dark theme.
await page.evaluate(() => {
  document.documentElement.style.scrollBehavior = "auto";
  window.scrollTo(0, 0);
  document.querySelectorAll(".reveal").forEach((element) => element.classList.add("is-visible"));
});
await page.waitForTimeout(350);
await page.locator("#themeToggle").click();
await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
await page.waitForTimeout(350);
await page.screenshot({ path: path.join(screenshotDir, "07-dark-hero.png") });
assert((await page.evaluate(() => JSON.parse(localStorage.getItem("devstart:theme") || "null"))) === "dark", "dark theme should persist");
await page.locator("#themeToggle").click();

// Mobile layout and navigation.
await page.setViewportSize({ width: 390, height: 844 });
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector(".platform-card");
await page.waitForTimeout(1200);
await page.evaluate(() => {
  document.documentElement.style.scrollBehavior = "auto";
  window.scrollTo(0, 0);
  document.querySelectorAll(".reveal").forEach((element) => element.classList.add("is-visible"));
});
await page.waitForTimeout(750);
results.mobileOverflow = await checkOverflow(page, "mobile");
await page.screenshot({ path: path.join(screenshotDir, "09-mobile-hero.png") });
await page.screenshot({ path: path.join(screenshotDir, "08-mobile-full.png"), fullPage: true });
await page.locator("#mobileMenuButton").click();
assert((await page.locator("#mobileMenuButton").getAttribute("aria-expanded")) === "true", "mobile menu should open");
await page.locator('#mobilePanel a[href="#commands"]').click();
await page.waitForTimeout(300);
assert((await page.locator("#mobileMenuButton").getAttribute("aria-expanded")) === "false", "mobile menu should close after navigation");

results.errors = errors;
assert(errors.length === 0, `browser errors: ${errors.join(" | ")}`);
await fs.writeFile(path.join(qaDir, "browser-check.json"), JSON.stringify(results, null, 2), "utf8");
console.log(JSON.stringify(results, null, 2));
await browser.close();
