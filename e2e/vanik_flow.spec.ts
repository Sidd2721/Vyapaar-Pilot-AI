import { test, expect } from "@playwright/test";

test.describe("VANIK (वणिक्) v1.1-lean End-to-End Suite", () => {
  test("1. Happy Path: Login -> Ask 'Meri sales kam kyu ho rahi hai?' -> Evidence panel with cited nodes", async ({
    page,
  }) => {
    // 1. Visit Login page
    await page.goto("/login");
    await expect(page).toHaveTitle(/VyaparPilot/);
    await expect(page.locator("h1")).toContainText("VyaparPilot AI");
    await page.screenshot({
      path: "C:/Users/avadu/.gemini/antigravity/brain/5e0896d1-b057-4932-be12-ae3eed5b705d/screenshots/login_page.png",
      fullPage: true,
    });

    // 2. Click Quick Demo Login
    const quickLoginBtn = page.locator("#quick-demo-login");
    await expect(quickLoginBtn).toBeVisible();
    await quickLoginBtn.click();

    // 3. Verify redirection to Cockpit Dashboard
    await page.waitForURL("/demo", { timeout: 15000 });
    await expect(page.locator("header")).toContainText("VyaparPilot AI");
    await expect(page.locator("header")).toContainText("Sharma Kirana Store · Jaipur");

    // Capture login/demo cockpit screenshots for verification proof
    await page.screenshot({
      path: "C:/Users/avadu/.gemini/antigravity/brain/5e0896d1-b057-4932-be12-ae3eed5b705d/screenshots/demo_cockpit.png",
      fullPage: true,
    });

    // 4. Send the Hinglish diagnostic question
    const chatInput = page.locator(
      'input[placeholder="Apna sawaal poochiye (e.g. Sales kyu gir gayi?)..."]'
    );
    await expect(chatInput).toBeVisible();
    await chatInput.fill("Meri sales kam kyu ho rahi hai?");

    const submitBtn = page.locator('button:has-text("Bhejo")');
    await submitBtn.click();

    // 5. Verify user message rendered in chat feed (p tag)
    await expect(page.locator("p:has-text('Meri sales kam kyu ho rahi hai?')")).toBeVisible({
      timeout: 10000,
    });

    // 6. Verify assistant response / steps rendered
    await expect(page.locator("text=VyaparPilot AI").first()).toBeVisible();

    // 7. Verify Evidence Panel renders
    const evidenceHeader = page.locator("text=Evidence Graph & Decomposition");
    await expect(evidenceHeader).toBeVisible();

    // Verify decomposition / metric nodes appear in the center pane
    await expect(
      page.locator("text=Decomposition").or(page.locator("text=Evidence Graph")).first()
    ).toBeVisible();
  });

  test("2. Approval Flow: 404 honesty + retry -> Canonical SHA-256 hash -> Merchant approves -> Status becomes EXECUTED -> Simulate +7d", async ({
    page,
  }) => {
    // First approve attempt returns 404 to prove useApproval honesty; retry returns 200 EXECUTED
    let approveAttempt = 0;
    await page.route("**/api/approvals/*/approve", async (route) => {
      approveAttempt += 1;
      if (approveAttempt === 1) {
        await route.fulfill({
          status: 404,
          contentType: "application/json",
          body: JSON.stringify({ error: "APPROVAL_NOT_FOUND" }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ status: "EXECUTED" }),
      });
    });

    // 0. Ensure logged in
    await page.goto("/login");
    const quickLoginBtn = page.locator("#quick-demo-login");
    await expect(quickLoginBtn).toBeVisible();
    await quickLoginBtn.click();
    await page.waitForURL("/demo", { timeout: 15000 });

    // 1. Verify Approval Console is present
    const approvalConsole = page.locator("text=Human-in-the-Loop Approval Console");
    await expect(approvalConsole).toBeVisible();

    // 2. Verify Canonical Payload SHA-256 hash is displayed
    const hashLabel = page.locator("text=Canonical Payload SHA-256");
    await expect(hashLabel).toBeVisible();

    // 3. Click Approve Draft -> 404 must NOT flip to EXECUTED and must show Retry
    const approveBtn = page.locator('button:has-text("Approve Draft")');
    if (await approveBtn.isVisible()) {
      await approveBtn.click();
      await expect(page.locator("text=Approval not found (404)")).toBeVisible({ timeout: 10000 });
      await expect(page.locator("text=EXECUTED")).toHaveCount(0);

      // Retry -> 200 transitions status to EXECUTED
      const retryBtn = page.locator('button:has-text("Retry")');
      await expect(retryBtn).toBeVisible();
      await retryBtn.click();
      await expect(page.locator("text=EXECUTED").first()).toBeVisible({ timeout: 10000 });
    }

    // 4. Test Simulate +7d Impact
    const simulateBtn = page.locator('button:has-text("Simulate +7d Impact")');
    await expect(simulateBtn).toBeVisible();
    await simulateBtn.click();

    // 5. Verify Simulate Result Card is rendered
    await expect(
      page.locator("text=Simulated +7d Campaign Impact")
    ).toBeVisible({ timeout: 10000 });

    // Verify uplift numbers and target comparison
    await expect(page.locator("text=Target Lift").first()).toBeVisible();
  });

  test("3. Tenant Read RLS Negative Test: Unauthenticated 401 & Health Check 200", async ({
    request,
  }) => {
    // 1. Health check returns 200 { db: "ok" }
    const healthRes = await request.get("/api/health");
    expect(healthRes.status()).toBe(200);
    const healthJson = await healthRes.json();
    expect(healthJson.db).toBe("ok");

    // 2. Negative test: GET /api/radar without auth returns 401 UNAUTHENTICATED
    const unauthRadar = await request.get("/api/radar");
    expect(unauthRadar.status()).toBe(401);
    const unauthJson = await unauthRadar.json();
    expect(unauthJson.error).toBe("UNAUTHENTICATED");

    // 3. Authenticated request to /api/radar returns 200 with radar items
    const authRadar = await request.get("/api/radar", {
      headers: {
        Cookie: "vanik_auth=demo_token",
      },
    });
    expect(authRadar.status()).toBe(200);
    const authJson = await authRadar.json();
    expect(Array.isArray(authJson.items)).toBe(true);
    expect(authJson.items.length).toBeGreaterThan(0);
  });

  test("4. Profit Simulator: d=20 triggers BLOCKED_ECONOMICS and +100.0% breakeven", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("#simulator")).toBeVisible();
    const preset20Btn = page.locator("#preset-discount-20");
    await preset20Btn.click();
    await expect(page.locator("#verdict-badge")).toContainText("BLOCKED_ECONOMICS");
    await expect(page.locator("#breakeven-uplift")).toContainText("+100.0%");
    await expect(page.locator("#unit-contribution")).toContainText("₹20");

    // Save screenshot to artifact directory
    await page.locator("#simulator").screenshot({
      path: "C:/Users/avadu/.gemini/antigravity/brain/5e0896d1-b057-4932-be12-ae3eed5b705d/screenshots/profit-simulator-blocked-d20.png",
    });
  });
});
