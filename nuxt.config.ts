// nuxt.config.ts
export default defineNuxtConfig({
  ssr: false, // Disable server-side rendering for static hosting
  // Folders that are not part of the site. Each holds its own copy of node_modules, and watching
  // them exhausts the dev server's file watchers ("EMFILE: too many open files").
  ignore: [".claude/**", "animation-samples/**"],
  vite: {
    server: { watch: { ignored: ["**/.claude/**", "**/animation-samples/**"] } },
  },
  nitro: {
    preset: "github-pages", // Simplifies GitHub Pages deployment
  },
  app: {
    baseURL: "/", // Root-level site (since repo name = austindi.github.io)
    head: {
      title: "Dave Austin | Software Engineer for Reliable Systems",
      titleTemplate: "%s",
      link: [
        // "DA" monogram. The previous icon is still at /favicon.png but is no longer linked.
        { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
        { rel: "icon", type: "image/png", sizes: "180x180", href: "/apple-touch-icon.png" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Geist:wght@400..700&family=Geist+Mono:wght@400..500&family=Caveat:wght@500..700&display=swap",
        },
      ],
      script: [
        {
          // Applies a saved light/dark choice before first paint. Without one, the page follows the system setting.
          innerHTML:
            'try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}',
        },
      ],
      meta: [
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        {
          name: "description",
          content:
            "Software engineer with a Ph.D. in computational physics building reliable systems across cloud platforms, data infrastructure, machine-learning and AI platforms, and distributed computing.",
        },
        { property: "og:site_name", content: "Dave Austin" },
        { property: "og:type", content: "website" },
        { property: "og:title", content: "Dave Austin | Software Engineer for Reliable Systems" },
        { property: "og:description", content: "Software engineer with a Ph.D. in computational physics building reliable systems across cloud platforms, data infrastructure, machine-learning and AI platforms, and distributed computing." },
        { property: "og:url", content: "https://austindi.github.io/" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: "Dave Austin | Software Engineer for Reliable Systems" },
        { name: "twitter:description", content: "Software engineer with a Ph.D. in computational physics building reliable systems across cloud platforms, data infrastructure, machine-learning and AI platforms, and distributed computing." },
      ],
    },
  },
  modules: ["@tresjs/nuxt"],
  css: ["@/assets/styles/main.css"],
});
