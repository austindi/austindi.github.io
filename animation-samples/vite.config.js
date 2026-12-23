import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { templateCompilerOptions } from "@tresjs/core";

// templateCompilerOptions tells Vue that <TresMesh> and friends are Tres elements, not missing components.
export default defineConfig({
  plugins: [vue({ ...templateCompilerOptions })],
  // fs.allow lets sample 4 read the resume content from the main site's data folder, one level up.
  // host: "localhost" keeps the page on this machine only. Other devices on the network cannot open it,
  // which matters because fs.allow above lets the dev server read files from the repo folder.
  server: { host: "localhost", port: 5173, strictPort: true, fs: { allow: [".."] } },
});
