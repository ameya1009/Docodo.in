import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "node",
    testTimeout: 15000,
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});
