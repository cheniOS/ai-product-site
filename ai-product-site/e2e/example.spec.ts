import { test, expect } from "@playwright/test";

/**
 * 占位用例：验证 CI 里 Playwright 能跑通。
 * 你抓取抖音并写 JSON 时，可在此目录新增脚本，并在 CI 里改为跑你的命令（见 README 或 workflow 注释）。
 */
test("has title", async ({ page }) => {
  await page.goto("https://example.com");
  await expect(page).toHaveTitle(/Example Domain/);
});
