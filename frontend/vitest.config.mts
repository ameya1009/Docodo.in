import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "node",
    testTimeout: 15000,
    exclude: ["**/node_modules/**", "**/dist/**", "e2e/**"],
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});
