import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { templateCompilerOptions } from "@tresjs/core";

// templateCompilerOptions tells Vue that <TresMesh> and friends are Tres elements, not missing components.
export default defineConfig({
  plugins: [vue({ ...templateCompilerOptions })],
  // fs.allow lets sample 4 read the resume content from the main site's data folder, one level up.
  // host: true makes the page reachable from other devices on the same network, not only this machine.
  server: { host: true, port: 5173, strictPort: true, fs: { allow: [".."] } },
});
