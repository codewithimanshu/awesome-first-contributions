const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  url = require("node:url").pathToFileURL(__dirname + "/index.html").href;
(async () => {
  const browser = await chromium.launch({ channel: "chromium" });
  try {
    for (const width of [1440, 390, 320]) {
      const page = await browser.newPage({
        viewport: { width, height: 850 },
        offline: true,
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(url);
      const $ = (s) => page.locator(s);
      const market = (await page.title()).includes("Market");
      const n = market ? 3 : 6;
      assert.equal(await $("#results button").count(), n);
      const fits = async () =>
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
      for (let i = 0; i < n; i++) {
        await $("#results button").nth(i).click();
        await fits();
        assert.equal(await $("#detail a").count(), market ? 2 : 3);
        if (market) {
          await $("#run").click();
          assert.match(await $("#report").innerText(), /→/);
          await $("#bad").click();
          assert.match(await $("#report").innerText(), /Missing/);
        } else
          assert.match(
            await $("#detail a").first().getAttribute("href"),
            /pull\/\d+\/files/,
          );
      }
      for (const id of ["#kind", "#setup"]) {
        await $(id).selectOption({ index: 1 });
        const count = await $("#results button").count();
        assert(count > 0 && count < n);
        await $("#reset").click();
      }
      await $("#q").fill("nothing matches");
      assert.equal(await $("#results button").count(), 0);
      await $("#reset").click();
      assert.equal(await $("#results button").count(), n);
      assert.deepEqual(errors, []);
      console.log(width, n, "entries passed");
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
