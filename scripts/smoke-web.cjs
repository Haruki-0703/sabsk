/**
 * Web版のスモークテスト: `npx expo export --platform web --output-dir <dir>` 済みのディレクトリを
 * 配信し、主要画面をライト/ダークで開いて JS エラーが無いこと・主要テキストが出ることを確認する。
 * 使い方: NODE_PATH=$(npm root -g) node scripts/smoke-web.cjs <exportDir> [screenshotDir]
 * （playwright はグローバルにある前提。プロジェクトの依存ではない）
 */
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");

const root = path.resolve(process.argv[2] || "dist-web");
const shots = process.argv[3] ? path.resolve(process.argv[3]) : null;
if (shots) fs.mkdirSync(shots, { recursive: true });

const iso = (d) => new Date(Date.now() + d * 864e5).toISOString();
const seed = JSON.stringify([
  { id: "a1", name: "Netflix", amount: 1490, currency: "JPY", cycle: "monthly", nextBillingDate: iso(7), category: "video", createdAt: iso(-30), updatedAt: iso(-30) },
  { id: "a2", name: "Spotify", amount: 980, currency: "JPY", cycle: "monthly", nextBillingDate: iso(14), category: "music", createdAt: iso(-30), updatedAt: iso(-30) },
  { id: "a3", name: "iCloud+", amount: 12000, currency: "JPY", cycle: "yearly", nextBillingDate: iso(60), category: "cloud", createdAt: iso(-30), updatedAt: iso(-30) },
]);

const checks = [
  { route: "/", expect: ["月額", "Netflix", "Spotify"], name: "home" },
  { route: "/report", expect: ["レポート"], name: "report" },
  { route: "/settings", expect: ["設定", "支払い履歴", "バックアップと復元"], name: "settings" },
  { route: "/add", expect: [], name: "add" },
  { route: "/detail/a1", expect: ["Netflix"], name: "detail" },
  { route: "/payment-history", expect: [], name: "payment-history" },
  { route: "/cloud-backup-settings", expect: ["書き出し"], name: "backup" },
  { route: "/notification-settings", expect: [], name: "notifications" },
];

const server = http
  .createServer((q, r) => {
    let f = path.join(root, decodeURIComponent(q.url.split("?")[0]));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      const html = f + ".html";
      f = fs.existsSync(html) ? html : path.join(root, "index.html");
    }
    r.end(fs.readFileSync(f));
  })
  .listen(0, async () => {
    const base = `http://localhost:${server.address().port}`;
    const browser = await chromium.launch();
    let failures = 0;
    for (const scheme of ["light", "dark"]) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme });
      await ctx.addInitScript((s) => {
        localStorage.setItem("subscriptions", s);
        localStorage.setItem("@subsk_onboarding_completed", "true");
      }, seed);
      const page = await ctx.newPage();
      const errors = [];
      const knownHydration = new Set();
      let current = "";
      page.on("pageerror", (e) => {
        // 既知: Web静的ビルドでスタック画面を直接開くと hydration 不一致(#418)が出る。v1.5.0以前から存在し、iOSには影響しない。
        if (e.message.includes("#418")) return void knownHydration.add(current);
        errors.push(`${current}: ${e.message.slice(0, 80)}`);
      });
      for (const c of checks) {
        current = c.route;
        await page.goto(base + c.route);
        await page.waitForTimeout(1500);
        const body = await page.innerText("body");
        const missing = c.expect.filter((t) => !body.includes(t));
        if (shots) await page.screenshot({ path: path.join(shots, `${scheme}-${c.name}.png`) });
        if (missing.length) {
          failures++;
          console.log(`FAIL [${scheme}] ${c.route}: missing ${missing.join(", ")}`);
        } else console.log(`ok   [${scheme}] ${c.route}`);
      }
      if (knownHydration.size) console.log(`note [${scheme}] known hydration warning (#418) on: ${[...knownHydration].join(", ")}`);
      if (errors.length) {
        failures++;
        console.log(`FAIL [${scheme}] page errors:`, errors.slice(0, 3));
      }
      await ctx.close();
    }
    await browser.close();
    server.close();
    process.exit(failures ? 1 : 0);
  });
