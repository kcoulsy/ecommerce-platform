import { defineConfig } from "vite-plus";

const ignorePatterns = [
  "**/dist/**",
  "**/node_modules/**",
  "**/routeTree.gen.ts",
  ".turbo/**",
  "storybook-static/**",
  "products-admin-prototype.html",
  "products-admin-prototype.html.artifact.json",
  "ecommerce-site-build/**",
];

export default defineConfig({
  lint: {
    ignorePatterns,
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
  fmt: {
    ignorePatterns,
    printWidth: 100,
    semi: true,
    singleQuote: false,
    trailingComma: "all",
  },
});
