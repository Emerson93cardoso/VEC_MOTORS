import { defineConfig } from "@playwright/test";
export default defineConfig({
  timeout: 60000,
  use: {
    baseURL: process.env.BASE_URL || "http://localhost:3000",
    launchOptions: { executablePath: process.env.CHROMIUM },
  },
});
