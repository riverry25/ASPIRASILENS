import { test, expect } from "@playwright/test";
import { publicItems, seedAspirations } from "../src/community/data";
test("Tanpa WebGL, warga tetap bisa membaca laporan wilayah", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      kind: string,
      ...args: unknown[]
    ) {
      if (kind.startsWith("webgl")) return null;
      return Reflect.apply(getContext, this, [kind, ...args]);
    } as typeof getContext;
  });
  await page.goto("/review/atlas/a");
  await expect(page.getByText("Daftar wilayah tersedia.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "3D", exact: true }),
  ).toBeDisabled();
  await page
    .locator(".ll-cities")
    .getByRole("button", { name: "Makassar" })
    .press("Enter");
  await expect(page.locator("#pulse h2")).toContainText("Makassar");
});
const rows = publicItems(seedAspirations());
const prefix = "/review/atlas";
test("Edisi A mempertahankan filter saat membuka arsip lengkap", async ({
  page,
}) => {
  await page.goto(prefix + "/a");
  await page.getByLabel("Wilayah", { exact: true }).selectOption("Bandung");
  const category = rows.find((r) => r.region === "Bandung")!.category;
  await page.getByLabel("Kategori", { exact: true }).selectOption(category);
  await page.getByRole("link", { name: /Buka daftar lengkap/ }).click();
  const url = new URL(page.url());
  expect(url.pathname).toBe("/demo/aspirasi");
  expect(url.searchParams.get("wilayah")).toBe("Bandung");
  expect(url.searchParams.get("kategori")).toBe(category);
});
test("Edisi A menautkan putusan ke bukti dan mengungkap cakupan simulasi", async ({
  page,
}) => {
  await page.goto(prefix + "/a");
  const cases = page.locator(".ll-verification");
  await page.getByLabel("Pilih kasus").selectOption("seluruh-ruas");
  await cases.locator("summary").press("Enter");
  await expect(cases).toContainText("Bertentangan dengan bukti");
  await expect(cases.locator(".ll-citation")).toHaveCount(2);
  await expect(cases.getByRole("link")).toHaveAttribute(
    "href",
    "/demo/factcheck?contoh=seluruh-ruas",
  );
  await expect(page.locator(".ll-journal img")).toHaveAttribute(
    "loading",
    "lazy",
  );
  await expect(page.locator("#trust")).toContainText(
    rows.length + " laporan simulasi",
  );
  await page.locator("#graph").scrollIntoViewIfNeeded();
  await page.locator(".ll-word-list summary").press("Enter");
  await expect(page.locator(".ll-word-list li").first()).toContainText(
    /\d+ judul/,
  );
});
test("Pilihan konsep, foto sampul, dan galeri perbandingan", async ({
  page,
}) => {
  await page.goto(prefix);
  await expect(page.locator(".ll-proof a")).toHaveCount(3);
  for (const img of await page.locator(".ll-proof img").all()) {
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((i) => (i as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
  }
  await page.getByRole("link", { name: /Bandingkan tangkapan/ }).click();
  await page.getByLabel("Konsep").selectOption("b");
  await page.getByLabel("Tampilan").selectOption("wire");
  await expect
    .poll(() =>
      page
        .locator("#new img")
        .evaluate((i) => (i as HTMLImageElement).naturalWidth),
    )
    .toBe(430);
});
test("Pilihan kota menghubungkan atlas, jumlah, filter dan catatan publik", async ({
  page,
}) => {
  await page.goto(prefix + "/a");
  await expect(page.locator(".ll-map-label").first()).toBeAttached();
  expect(
    (await page.locator(".ll-map-canvas").boundingBox())?.height,
  ).toBeGreaterThan(150);
  await page.getByRole("button", { name: "2D", exact: true }).click();
  await expect(page.locator(".ll-map-caption")).toContainText("Luas lingkaran");
  await page.getByRole("button", { name: "3D", exact: true }).click();
  const city = "Bandung",
    count = rows.filter((r) => r.region === city).length;
  await page
    .locator(".ll-cities")
    .getByRole("button", { name: city })
    .press("Enter");
  await expect(page.locator(".ll-place")).toContainText(count + " laporan");
  await expect(page.getByLabel("Wilayah", { exact: true })).toHaveValue(city);
  const cat = [...new Set(rows.map((r) => r.category))].find(
    (c) => !rows.some((r) => r.region === city && r.category === c),
  );
  expect(cat).toBeTruthy();
  await page.getByLabel("Kategori", { exact: true }).selectOption(cat!);
  await expect(page.locator("#pulse")).toContainText(
    "Belum ada laporan yang cocok",
  );
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(page.locator(".ll-count")).toContainText(
    rows.length + " dari " + rows.length,
  );
  await page.getByRole("button", { name: "Reset kamera" }).click();
  await page.getByRole("link", { name: "Baca rekaman" }).click();
  await expect(page).toHaveURL(/aspirasi\?id=/);
  await expect(page.getByRole("dialog")).toBeVisible();
});
test("Daftar kota tetap berfungsi ketika geografi gagal dan percobaan ulang berhasil", async ({
  page,
}) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/indonesia-geo.json", async (route) => {
    await gate;
    await route.fulfill({ status: 503, body: "" });
  });
  await page.goto(prefix + "/a");
  await expect(
    page.getByRole("status").filter({ hasText: "Memuat garis pantai" }),
  ).toBeVisible();
  release();
  await expect(page.getByText("Daftar wilayah tersedia.")).toBeVisible();
  await page
    .locator(".ll-cities")
    .getByRole("button", { name: "Medan" })
    .click();
  await expect(page.getByLabel("Wilayah", { exact: true })).toHaveValue(
    "Medan",
  );
  await page.unroute("**/indonesia-geo.json");
  await page.getByRole("button", { name: "Muat ulang peta" }).click();
  await expect(page.locator(".ll-map-label").first()).toBeAttached();
});
test("Jurnal membuka wilayah cerita pilihan dan bukti yang dirujuk", async ({
  page,
}) => {
  await page.goto(prefix + "/b");
  const story = page.locator(".ll-story-index button").last();
  const city = await story.locator("small").innerText();
  await story.click();
  await page.locator(".ll-human-lead>.ll-cta").click();
  await expect(page.locator(".ll-place b")).toHaveText(new RegExp(city, "i"));
  await expect(page.getByLabel("Wilayah", { exact: true })).toHaveValue(
    new RegExp(city, "i"),
  );
  await page.locator("#evidence summary").press("Enter");
  await expect(page.locator("#evidence details")).toHaveAttribute("open", "");
  await expect(page.locator("#evidence progress")).toBeVisible();
});
test("Esai mengubah naskah lokal, menelusuri tahap, dan memilih istilah dengan keyboard", async ({
  page,
}) => {
  await page.goto(prefix + "/c");
  await page.getByRole("button", { name: "Sunting contoh" }).click();
  await page
    .getByRole("textbox", { name: "Teks simulasi" })
    .fill("Sampah menumpuk. Hubungi contoh@example.invalid.");
  await page.getByRole("button", { name: "Tahap berikutnya" }).press("Enter");
  await expect(page.locator(".ll-manuscript blockquote")).toContainText(
    "[email disamarkan]",
  );
  await page.getByRole("button", { name: "Tahap berikutnya" }).click();
  await expect(page.locator(".ll-tokens")).toContainText("sampah");
  await page.getByRole("button", { name: "Tahap berikutnya" }).click();
  await expect(page.locator(".ll-manuscript")).toContainText(
    "Kategori kandidat",
  );
  await page.getByRole("button", { name: "Tahap berikutnya" }).click();
  await expect(page.locator(".ll-manuscript li").first()).toBeVisible();
  await page.getByLabel("Ikuti tahap saat menggulir").check();
  await page.locator('[data-step="1"]').scrollIntoViewIfNeeded();
  await expect(page.locator(".ll-journey-tabs button").nth(1)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByLabel("Ikuti tahap saat menggulir").uncheck();
  await page.locator("#graph").scrollIntoViewIfNeeded();
  const term = page.locator(".ll-graph-plot button").last();
  await term.press("Enter");
  await expect(page.locator(".ll-word-detail b")).toHaveText(
    await term.innerText(),
  );
  await page.reload();
  await expect(page.locator(".ll-manuscript blockquote")).not.toContainText(
    "example.invalid",
  );
});
test("Menu ponsel dapat ditutup dengan Escape dan tautan FAQ menerima fokus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto(prefix + "/b");
  const menu = page.getByRole("button", { name: "Menu navigasi" });
  await menu.press("Enter");
  await page
    .getByRole("navigation", { name: "Navigasi konsep" })
    .getByText("Beranda")
    .focus();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await menu.click();
  await page
    .getByRole("navigation", { name: "Navigasi konsep" })
    .getByText("Transparansi")
    .click();
  await expect(page).toHaveURL(/#trust$/);
  await page.locator("#trust summary").first().press("Enter");
  await expect(page.locator("#trust details").first()).toHaveAttribute(
    "open",
    "",
  );
});
