# austindi.github.io

Personal portfolio site for Dave Austin, Ph.D., live at <https://austindi.github.io>.

Built with [Nuxt 3](https://nuxt.com) as a client-rendered static site and deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.

## Local development

```bash
npm install
npm run dev        # http://localhost:3000
npm run generate   # static build in .output/public
```

## Where things live

- `data/siteContent.ts`: profile, experience, education, skills, resume links and project summaries.
- `pages/`: one page per route, including a detail page for each project.
- `public/`: resume PDFs, images, and the JSON data (publications, presentations, Prefect stats) that pages load at runtime.
- `scripts/`: helper scripts for refreshing Prefect stats and generating targeted resumes (see `scripts/README.md`).
