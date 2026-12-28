const puppeteer = require("puppeteer-core");
(async () => {
  const browser = await puppeteer.launch({
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    headless: true,
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 780 });
  const logs = [];
  page.on("console", (m) => logs.push(m.type() + ": " + m.text().slice(0, 200)));
  page.on("pageerror", (e) => logs.push("PAGEERROR: " + String(e).slice(0, 300)));

  await page.goto("http://localhost:3100/", { waitUntil: "networkidle0" });

  // sample ST growth over time
  const samples = [];
  for (let t = 0; t < 24; t++) {
    const s = await page.evaluate(() => ({
      t: Date.now(),
      n: window.ScrollTrigger ? window.ScrollTrigger.getAll().length : -1,
      ends: window.ScrollTrigger
        ? window.ScrollTrigger.getAll().map((x) => Math.round(x.end))
        : [],
      cards: document.querySelectorAll("[data-month-card]").length,
      total: (document.querySelector("div[style*='100dvh +']")?.getAttribute("style") || "").match(/\d+px/)?.[0],
    }));
    samples.push(s);
    await new Promise((r) => setTimeout(r, 500));
  }

  const cardInfo = await page.evaluate(() => {
    const deck = document.querySelector("div[style*='100dvh +']");
    const all = [...document.querySelectorAll("[data-month-card]")];
    return {
      deckCards: deck ? deck.querySelectorAll("[data-month-card]").length : -1,
      outside: all
        .filter((c) => !deck || !deck.contains(c))
        .map((c) => ({
          id: c.dataset.monthCard,
          cls: c.className.slice(0, 60),
          parentCls: c.parentElement?.className.slice(0, 60),
          html: c.outerHTML.slice(0, 120),
        })),
      ids: all.map((c) => c.dataset.monthCard),
      reactRoot: !!document.querySelector("#__next") || !!document.querySelector("[data-reactroot]"),
      bodyChildren: [...document.body.children].map((c) => c.tagName + "." + String(c.className).slice(0, 40)),
    };
  });

  console.log("=== samples (every 500ms) ===");
  for (const s of samples)
    console.log(`n=${s.n} total=${s.total} cards=${s.cards} ends=[${s.ends.join(",")}]`);
  console.log("=== cardInfo ===");
  console.log(JSON.stringify(cardInfo, null, 2));
  console.log("=== console (first 30) ===");
  console.log(logs.slice(0, 30).join("\n"));
  await browser.close();
})();
