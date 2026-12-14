// nuxt.config.ts
export default defineNuxtConfig({
  ssr: false, // Disable server-side rendering for static hosting
  nitro: {
    preset: "github-pages", // Simplifies GitHub Pages deployment
  },
  app: {
    baseURL: "/", // Root-level site (since repo name = austindi.github.io)
    head: {
      title: "Dave Austin | Software Engineer for Reliable Systems",
      titleTemplate: "%s",
      link: [
        { rel: "icon", type: "image/png", href: "/favicon.png" },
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
  css: ["@/assets/styles/main.css"],
});
