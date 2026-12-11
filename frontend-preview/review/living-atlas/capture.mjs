// Capture only the local review server. The default browser uses a fresh demo profile.
import { chromium } from "playwright";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const folder = fileURLToPath(new URL("./", import.meta.url));
const tmp = await mkdtemp(join(tmpdir(), "living-atlas-"));
const shots = join(folder, "shots");
await mkdir(shots, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const results = [];
const boxes = {};
try {
  for (const width of [1440, 390, 320, 768, 1280, 1920]) {
    const height = width <= 390 ? 844 : 900;
    for (const kind of ["baseline", "a", "b", "c"]) {
      const page = await browser.newPage({
        viewport: { width, height },
        reducedMotion: "reduce",
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });
      await page.route(/^https?:\/\//, (route) => {
        if (new URL(route.request().url()).hostname === "localhost")
          return route.continue();
        errors.push("External " + new URL(route.request().url()).hostname);
        return route.abort();
      });
      await page.goto(
        "http://localhost:5173/" +
          (kind === "baseline" ? "review/atlas/sebelumnya" : kind === "a" ? "" : "review/atlas/" + kind),
      );
      await page.locator("h1").first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      if (kind === "a") {
        await page.waitForSelector(".ll-map-label");
        await page.waitForFunction(
          () => document.querySelector(".ll-map-canvas").clientHeight > 150,
        );
      }
      await page.evaluate(async () => {
        await Promise.all(
          [...document.images]
            .filter((i) => i.loading !== "lazy")
            .map((i) => i.decode().catch(() => {})),
        );
      });
      await page.waitForTimeout(450);
      const name = kind + "-" + width;
      const snap = (file, fullPage = false) =>
        page.screenshot({
          path: join(tmp, file + ".jpg"),
          type: "jpeg",
          quality: 86,
          fullPage,
          animations: "disabled",
        });
      await snap(name);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      results.push({ kind, width, height, overflow, errors });
      if (kind === "b" || kind === "c")
        await page.getByRole("button", { name: "Buka atlas wilayah" }).click();
      if(kind !== "baseline"){
        await page.waitForSelector(".ll-map-label");
        for(const [label,selector] of Object.entries({atlas:"#atlas", pulse:"#pulse", angka:".ll-figures", jejaring:"#graph", bahasa:"#journey", bukti:"#evidence", transparansi:"#trust", ...(kind==="a" ? {faq:"#faq"} : {})})){
          const section=page.locator(selector);
          await section.scrollIntoViewIfNeeded();
          if(label==="jejaring")await page.locator(".ll-graph-plot button").first().waitFor();
          const box=await section.boundingBox();
          if(!box||box.width<100||box.height<50)errors.push("Section "+label+" berukuran tidak wajar");
          if(kind==="a" && (width===1440||width===390)){
            await section.locator("img").evaluateAll(images => Promise.all(images.map(image => image.decode())));
            await section.screenshot({path:join(tmp,"bagian-"+label+"-"+width+".jpg"),type:"jpeg",quality:85,animations:"disabled",style:".ll-head { visibility:hidden !important }"});
          }
        }
      }
      if (width === 1440 || width === 390) {
        await page.evaluate(() =>
          window.scrollTo({ top: 0, behavior: "instant" }),
        );
        await page.waitForTimeout(300);
        await snap(kind + (width === 1440 ? "-full" : "-mobile-full"), true);
        if (width === 1440)
          boxes[kind] = await page.evaluate(() => {
            const elements = document.querySelectorAll(
              "header,footer,section,main>div,aside,nav,h1,h2,h3,figure,img,canvas,blockquote,select,textarea,progress,article,dl,ul,.ll-graph-plot,.ll-manuscript",
            );
            return {
              width: innerWidth,
              height: document.documentElement.scrollHeight,
              elements: [...elements]
                .map((e) => {
                  const r = e.getBoundingClientRect();
                  return {
                    tag: e.tagName,
                    x: r.x,
                    y: r.y + scrollY,
                    w: r.width,
                    h: r.height,
                  };
                })
                .filter((r) => r.w > 8 && r.h > 4),
            };
          });
      }
      await page.close();
      console.log(name, overflow, errors.length);
    }
  }
} finally {
  await browser.close();
}
await writeFile(join(tmp, "geometry.json"), JSON.stringify(boxes));
await writeFile(
  join(folder, "checks.json"),
  JSON.stringify(results, null, 2) + "\n",
);
execFileSync("python", ["-X", "utf8", join(folder, "images.py"), tmp, folder], {
  stdio: "inherit",
});
if (results.some((r) => r.overflow > 1 || r.errors.length))
  process.exitCode = 1;
