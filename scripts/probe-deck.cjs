const puppeteer = require("puppeteer-core");
(async () => {
  const browser = await puppeteer.launch({
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    headless: true,
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 780 });
  await page.goto("http://localhost:3100/", { waitUntil: "networkidle0" });
  await page.waitForSelector("[data-month-card]", { timeout: 30000 });
  await page
    .waitForFunction(() => window.ScrollTrigger && window.ScrollTrigger.getAll().length > 0, {
      timeout: 45000,
      polling: 500,
    })
    .catch(async () => {
      console.log("ST global:", await page.evaluate(() => typeof window.ScrollTrigger));
      console.log("gsap global:", await page.evaluate(() => typeof window.gsap));
    });
  await new Promise((r) => setTimeout(r, 3000));
  const out = await page.evaluate(() => {
    const decks = [...document.querySelectorAll("div")].filter((d) =>
      (d.getAttribute("style") || "").includes("100dvh +")
    );
    const sts = window.ScrollTrigger.getAll().map((st, i) => ({
      i,
      start: Math.round(st.start),
      end: Math.round(st.end),
      connected: st.trigger ? st.trigger.isConnected : null,
      triggerIsDeck: decks.includes(st.trigger),
      triggerCls: st.trigger ? st.trigger.className : null,
      triggerStyle: st.trigger ? (st.trigger.getAttribute("style") || "").slice(0, 80) : null,
      animDur: st.animation ? st.animation.duration() : null,
      animParentIsMaster: st.animation ? st.animation.parent === window.gsap.globalTimeline : null,
      tweenCount: st.animation ? st.animation.getChildren(true, true, true).length : null,
      id: st.vars.id ?? null,
    }));
    return {
      deckCount: decks.length,
      deckStyles: decks.map((d) => d.getAttribute("style")),
      cards: document.querySelectorAll("[data-month-card]").length,
      sts,
    };
  });
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
