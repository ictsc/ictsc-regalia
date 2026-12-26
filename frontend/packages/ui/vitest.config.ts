import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // grid.test.ts reads the stylesheets as text; without this Vitest
    // replaces every CSS module, ?raw included, with an empty string.
    css: { include: [/\.css(\?.*)?$/] },
  },
});
