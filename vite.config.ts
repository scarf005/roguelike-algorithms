import { defineConfig } from "vite-plus"
import solid from "vite-plugin-solid"

// https://vite.dev/config/
export default defineConfig({
  base: "./",
  plugins: [solid()],
  fmt: {
    semi: false,
    printWidth: 80,
    ignorePatterns: [
      "dist/**",
      "public/brogue/brogue.js",
      ".brogue-build/**",
      "vendor/**",
      "src/brogue/fixtures/**",
      "docs/phase1-evidence/**",
    ],
  },
  lint: {
    ignorePatterns: [
      "dist/**",
      "public/brogue/brogue.js",
      ".brogue-build/**",
      "vendor/**",
    ],
    options: { typeAware: true, typeCheck: true },
  },
  test: {
    environment: "node",
    testTimeout: 120_000,
    include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
  },
  staged: { "*": "vp check --no-error-on-unmatched-pattern" },
})
