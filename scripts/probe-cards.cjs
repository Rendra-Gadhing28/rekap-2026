const puppeteer = require("puppeteer-core");
(async () => {
  const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
  const p = await b.newPage();
  await p.setViewport({ width: 1440, height: 780 });
  await p.goto("http://localhost:3100/", { waitUntil: "networkidle0" });
  await new Promise(r => setTimeout(r, 3000));
  const out = await p.evaluate(() =>
    [...document.querySelectorAll("[data-month-card]")].map(c => ({
      ds: c.dataset.monthCard,
      type: typeof c.dataset.monthCard,
      hasContent: !!c.querySelector("[data-card-content]"),
      frame: !!c.querySelector("[data-card-content]")?.parentElement,
    }))
  );
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})();
