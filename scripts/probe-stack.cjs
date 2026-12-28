const puppeteer = require("puppeteer-core");
(async () => {
  const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
  const p = await b.newPage();
  await p.setViewport({ width: 1440, height: 780 });
  for (const route of ["/bulan/3", "/bulan/9"]) {
    await p.goto("http://localhost:3100" + route, { waitUntil: "networkidle0" });
    await new Promise(r => setTimeout(r, 2500));
    const out = await p.evaluate(() => ({
      deckItem: document.querySelectorAll(".stack-card-deck-item").length,
      inner: document.querySelectorAll(".stack-card-inner").length,
      sticky: [...document.querySelectorAll("[class*=stack]")].slice(0,3).map(e=>e.className),
      sts: window.ScrollTrigger ? window.ScrollTrigger.getAll().length : -1,
    }));
    console.log(route, JSON.stringify(out));
  }
  await b.close();
})();
