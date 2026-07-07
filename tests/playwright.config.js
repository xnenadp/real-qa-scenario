const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: ".",
  timeout: 30000,
  // One retry keeps the suite stable if a service needs an extra moment.
  retries: 1,
  use: {
    // Inside Docker Compose the frontend is reachable by its service name.
    // Override with BASE_URL=http://localhost:5173 when running locally.
    baseURL: process.env.BASE_URL || "http://frontend:5173",
    trace: "on-first-retry",
  },
  reporter: [["list"], ["html", { open: "never" }]],
});
