import { expect, test } from "@playwright/test";

test("pages send hardened browser security headers", async ({ request }) => {
  const response = await request.get("/");
  expect(response.ok()).toBeTruthy();

  const headers = response.headers();
  const csp = headers["content-security-policy"];

  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("script-src-attr 'none'");
  expect(csp).toContain("connect-src 'self' https://app.rybbit.io");
  const connectDirective = csp.split(";").find((directive) => directive.trim().startsWith("connect-src"));
  expect(connectDirective?.trim()).toBe("connect-src 'self' https://app.rybbit.io");
  expect(headers["access-control-allow-origin"]).toBeUndefined();
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
});

test("contact endpoint rejects requests from foreign origins without enabling CORS", async ({ request }) => {
  const response = await request.post("/api/contact", {
    headers: { Origin: "https://attacker.example" },
    form: {
      name: "Security Test",
      email: "security@example.com",
      subject: "Origin test",
      message: "This request must be rejected before an email is sent.",
    },
  });

  expect(response.status()).toBe(403);
  expect(response.headers()["access-control-allow-origin"]).toBeUndefined();
  await expect(response.json()).resolves.toEqual({ error: "Cross-origin requests are not allowed." });
});

test("analytics is restricted to the approved Rybbit account", async ({ page }) => {
  await page.goto("/");
  const script = page.locator('script[src="https://app.rybbit.io/api/script.js"]');

  await expect(script).toHaveCount(1);
  await expect(script).toHaveAttribute("data-site-id", "6ab9d2374e06");
});
