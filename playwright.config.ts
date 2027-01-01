import { defineConfig, devices } from "@playwright/test";

const env = { DATABASE_URL: "postgres://localhost:5432/spv_test", ADMIN_PASSWORD_HASH: "", SESSION_SECRET: "e2e-secret-e2e-secret-e2e-secret-1234", ALLOW_LOCAL_UPLOADS: "1", CLOUDINARY_CLOUD_NAME: "", PAYSTACK_SECRET_KEY: "", PAYSTACK_WEBHOOK_SECRET: "", NEXT_PUBLIC_SITE_URL: "http://localhost:3100" };

export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  use: { baseURL: "http://localhost:3100", screenshot: "only-on-failure" },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
  webServer: { command: "tsx tests/e2e/reset.ts && next dev -p 3100", url: "http://localhost:3100", reuseExistingServer: false, env, timeout: 120_000 },
});
