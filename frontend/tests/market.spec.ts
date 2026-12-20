import { test, expect, request } from "@playwright/test";
test("catalog, compare, finance and registration", async ({ page }) => {
  await page.goto("/");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await expect(page.locator(".card")).toHaveCount(9);
  await page
    .waitForResponse((r) => r.url().includes("/api/catalog"), { timeout: 4000 })
    .catch(() => {});
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 940 });
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if (process.env.CAPTURE)
      await page.screenshot({ path: "../docs/screens/" + width + ".png" });
  }
  await click("Comparar");
  await click("Comparar (1)");
  await click("Simular");
  await click("Calcular");
  await expect(page.getByRole("status")).toContainText("/ mês");
  await click("Fechar");
  await click("Entrar");
  await click("Criar conta");
  await page.getByLabel("E-mail").fill(crypto.randomUUID() + "@example.test");
  await page.getByLabel(/Senha/).fill(crypto.randomUUID());
  await click("Continuar");
  await expect(page.getByText("Minha conta")).toBeVisible();
  await click("Favoritar");
  await expect(page.getByRole("status")).toContainText("Tudo certo");
});
test("moderation, ownership, idempotency and competing offers", async ({
  baseURL,
}) => {
  const login = async (name: string) => {
    const session = await request.newContext({ baseURL });
    const token = async () => ({
      "X-CSRF-TOKEN": (await (await session.get("/api/session")).json()).token,
    });
    expect(
      (
        await session.post("/api/login", {
          headers: await token(),
          form: {
            username: name + "@example.test",
            password: process.env.DEMO_PASSWORD!,
          },
        })
      ).status(),
    ).toBe(204);
    const headers = await token();
    return (path: string, data = {}) =>
      session.post(
        "/api/" + path,
        path.startsWith("photos/")
          ? {
              headers,
              multipart: {
                file: {
                  name: "car.jpg",
                  mimeType: "image/jpeg",
                  buffer: require("node:fs").readFileSync("public/road.jpg"),
                },
              },
            }
          : { headers, data },
      );
  };
  const seller = await login("seller"),
    buyer = await login("buyer"),
    admin = await login("admin");
  const car = await seller("cars", {
    model: "Teste",
    year: 2022,
    price: 55000,
    km: 100,
    body: "SUV",
    city: "SP",
    gearbox: "Manual",
    fuel: "Flex",
  });
  expect(car.ok()).toBeTruthy();
  const id = await car.json();
  expect((await buyer("photos/" + id)).status()).toBe(409);
  expect((await seller("photos/" + id)).ok()).toBeTruthy();
  expect((await seller("submit/" + id)).ok()).toBeTruthy();
  expect((await buyer("admin/" + id + "?accept=true")).status()).toBe(403);
  expect((await admin("admin/" + id + "?accept=true")).ok()).toBeTruthy();
  const keys = [crypto.randomUUID(), crypto.randomUUID()];
  for (const key of [...keys, keys[0]])
    expect(
      (await buyer("offer/" + id + "?key=" + key, { amount: 50000 })).ok(),
    ).toBeTruthy();
  const result = await Promise.all(
    keys.map((k) => seller("decide/" + k + "?accept=true")),
  );
  expect(result.map((r) => r.status()).sort()).toEqual([200, 409]);
});
test("monthly ceiling is binding", async ({ request }) => {
  const csrf = (await (await request.get("/api/session")).json()).token;
  const res = await request.post("/api/match", {
    headers: { "X-CSRF-TOKEN": csrf },
    data: {
      budget: 3500,
      down: 30000,
      rate: 1.5,
      months: 48,
      running: 1100,
      preference: "SUV",
    },
  });
  const matches = await res.json();
  expect(matches.length).toBeGreaterThan(0);
  for (const car of matches) expect(car.monthly).toBeLessThanOrEqual(3500);
});
