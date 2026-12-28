/* Scroll-length diagnostics: total + per-segment scroll for every route. */
const puppeteer = require("puppeteer-core");

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.MEASURE_BASE || "http://localhost:3100";
const ROUTES = ["/", ...Array.from({ length: 11 }, (_, i) => `/bulan/${i + 2}`)];

function interactionPx(template, photoCount, vw) {
  switch (template) {
    case "wheel":
      return 1500;
    case "parallax":
    case "stack":
    case "mosaic":
      return 960;
    case "film":
      return Math.max(720, photoCount * (vw >= 768 ? 364 : 276) + 96 - vw);
    case "table":
      return 0;
    case "ending":
      return 360;
  }
  return 0;
}

const TEMPLATES = {
  1: "wheel", 2: "parallax", 3: "stack", 4: "table", 5: "film", 6: "mosaic",
  7: "wheel", 8: "parallax", 9: "stack", 10: "table", 11: "film", 12: "mosaic",
  ending: "ending",
};
const PHOTOS = { 1: 12, 2: 18, 3: 6, 4: 6, 5: 8, 6: 12, 7: 12, 8: 12, 9: 6, 10: 6, 11: 8, 12: 12, ending: 0 };

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 780 });

  for (const route of ROUTES) {
    await page.goto(BASE + route, { waitUntil: "networkidle0", timeout: 90000 });
    await page.evaluate(() => document.fonts.ready);
    // dev server: wait until hydration + measurement settled
    await page
      .waitForFunction(
        () =>
          window.gsap &&
          (location.pathname !== "/" ||
            document.documentElement.scrollHeight > window.innerHeight * 2),
        { timeout: 60000, polling: 300 }
      )
      .catch(() => console.error("WARN settle timeout: " + route));
    await new Promise((r) => setTimeout(r, 2000));

    const data = await page.evaluate(() => {
      const doc = document.documentElement;
      const sts = (window.ScrollTrigger?.getAll() || []).map((st, i) => ({
        i,
        trigger:
          typeof st.trigger === "string"
            ? st.trigger
            : st.trigger
              ? (st.trigger.tagName +
                 (st.trigger.id ? "#" + st.trigger.id : "") +
                 (typeof st.trigger.className === "string" && st.trigger.className
                   ? "." + st.trigger.className.trim().split(/\s+/).slice(0, 3).join(".")
                   : ""))
              : "(scroller)",
        start: Math.round(st.start),
        end: Math.round(st.end),
        pin: Boolean(st.pin),
        scrub: st.vars?.scrub ?? false,
        dur: st.animation ? +st.animation.duration().toFixed(2) : null,
        prog: +st.progress.toFixed(3),
      }));
      const cards = [...document.querySelectorAll("[data-month-card]")].map((card) => {
        const content = card.querySelector("[data-card-content]");
        const frame = content?.parentElement;
        if (!content || !frame) return null;
        return {
          id: Number(card.dataset.monthCard),
          contentH: content.scrollHeight,
          frameH: frame.clientHeight,
          overflowY: Math.max(0, Math.ceil(content.scrollHeight - frame.clientHeight)),
        };
      }).filter(Boolean);
      return {
        path: location.pathname,
        scrollH: doc.scrollHeight,
        innerH: window.innerHeight,
        maxScroll: doc.scrollHeight - window.innerHeight,
        sts,
        cards,
      };
    });

    // deck segment math (mirror contentGate.ts)
    let segments = null;
    if (data.cards.length >= 12) {
      segments = [];
      let acc = 0;
      for (const c of data.cards) {
        const key = isNaN(c.id) ? "ending" : c.id;
        const tpl = TEMPLATES[key];
        if (!tpl) console.error("DEBUG no template for key=", JSON.stringify(key), "raw id=", c.id);
        const inter = interactionPx(tpl, PHOTOS[key] ?? 0, 1440);
        const internalPx = Math.max(240, c.overflowY + inter);
        const isLast = key === "ending";
        const flipPx = isLast ? 0 : 480;
        const startPx = acc;
        const flipStartPx = startPx + internalPx;
        const endPx = flipStartPx + flipPx;
        segments.push({
          month: key, tpl, overflowY: c.overflowY, inter,
          internalPx, startPx, flipStartPx, endPx,
        });
        acc = endPx;
      }
    }

    console.log("### " + data.path);
    console.log(
      `doc: scrollH=${data.scrollH} innerH=${data.innerH} maxScroll=${data.maxScroll}`
    );
    if (segments) {
      console.log("segments (deck):");
      for (const s of segments) {
        console.log(
          `  m${String(s.month).padStart(2)} ${String(s.tpl).padEnd(8)} overflow=${String(s.overflowY).padStart(5)} inter=${String(s.inter).padStart(4)} internal=${String(s.internalPx).padStart(5)} [${s.startPx}..${s.flipStartPx}] flip->${s.endPx}`
        );
      }
      const total = segments[segments.length - 1].endPx;
      console.log(
        `totalDistance=${total} expectedDoc=${data.innerH + total} actualDoc=${data.scrollH} gap=${data.scrollH - (data.innerH + total)}`
      );
      console.log(`STs=${data.sts.length}`);
      for (const st of data.sts) console.log("  ST", JSON.stringify(st));
    } else {
      console.log(`STs=${data.sts.length}`);
      for (const st of data.sts) {
        const flag = st.end > data.maxScroll ? "  <-- END > MAXSCROLL (animasi tak selesai)" : "";
        console.log("  ST", JSON.stringify(st), flag);
      }
    }
    console.log("");
  }

  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
