<template>
  <main>
    <section id="introduction" class="hero">
      <div class="container hero__layout">
        <div class="hero__copy">
          <p class="kicker">Data engineering, applied AI, and resilient workflow systems</p>
          <h1 class="h1">Dave Austin, Ph.D. builds systems that keep working when the data is messy and the workflow is not.</h1>
          <div class="hero__sub">
            <p>
              I design production data platforms, AI-assisted automation, and scientific computing workflows that turn fragile processes into stable, observable systems.
            </p>
            <p>
              My current work at Bear Cognition focuses on making operational data trustworthy enough for real business decisions. Before that, I built large-scale computational research pipelines across HPC environments at the University of Central Florida.
            </p>
            <p>
              Across both industry and research, the pattern is the same: isolate failure modes, instrument the system, and build recovery paths instead of hoping the happy path holds.
            </p>
          </div>

          <div class="cta hero__cta">
            <a href="#projects" class="btn btn--primary">View Representative Systems</a>
            <NuxtLink to="/phd-overview" class="btn">Research Foundations</NuxtLink>
            <NuxtLink to="/blogs" class="btn">Read Writing</NuxtLink>
          </div>

          <div class="pills hero__pills">
            <span class="pill">Reliable data pipelines</span>
            <span class="pill">AI-assisted operations</span>
            <span class="pill">Workflow orchestration</span>
            <span class="pill">Scientific computing</span>
          </div>
        </div>

        <aside class="hero__panel card">
          <div class="hero__photo" aria-label="Dave Austin portrait" />
          <div class="hero__panel-body">
            <p class="hero__panel-label">Currently</p>
            <h2>Software Engineer and Data Engineer at Bear Cognition</h2>
            <p>
              Building analytics-ready datasets, orchestration patterns, and automated recovery workflows for production operations.
            </p>

            <div class="hero__facts">
              <div class="hero__fact">
                <span class="hero__fact-label">Recent credential</span>
                <strong>Databricks Generative AI Fundamentals</strong>
                <span>March 3, 2026</span>
              </div>
              <div class="hero__fact">
                <span class="hero__fact-label">Education</span>
                <strong>Ph.D. in Physics</strong>
                <span>University of Central Florida</span>
              </div>
              <div class="hero__fact">
                <span class="hero__fact-label">Focus</span>
                <strong>Observability, reliability, and automation</strong>
                <span>From research compute to production cloud systems</span>
              </div>
            </div>

            <div class="cta hero__panel-actions">
              <div ref="resumeDropdownRef" class="resume-dropdown">
                <button
                  type="button"
                  class="btn btn--panel"
                  :class="{ 'resume-dropdown__trigger--open': resumeDropdownOpen }"
                  :aria-expanded="resumeDropdownOpen"
                  aria-haspopup="true"
                  @click="resumeDropdownOpen = !resumeDropdownOpen"
                >
                  Resume Versions <span class="resume-dropdown__caret">▾</span>
                </button>
                <div v-show="resumeDropdownOpen" class="resume-dropdown__menu" role="menu">
                  <a
                    v-for="opt in resumeOptions"
                    :key="opt.label"
                    :href="opt.path"
                    class="resume-dropdown__item"
                    role="menuitem"
                    download
                    @click="resumeDropdownOpen = false"
                  >
                    {{ opt.label }}
                  </a>
                </div>
              </div>
              <a href="mailto:austindi1133@gmail.com" class="btn btn--primary">Email</a>
            </div>
          </div>
        </aside>
      </div>
    </section>

    <section class="section section--tight">
      <div class="container">
        <div class="highlight-grid">
          <article v-for="item in highlights" :key="item.title" class="highlight-card card">
            <p class="highlight-card__eyebrow">{{ item.eyebrow }}</p>
            <h2>{{ item.title }}</h2>
            <p>{{ item.body }}</p>
          </article>
        </div>
      </div>
    </section>

    <section id="projects" class="section">
      <div class="container">
        <div class="section__head">
          <h2 class="section__title">Representative Systems</h2>
          <p class="section__eyebrow">Selected work</p>
        </div>
        <p class="section__desc section__lead">
          These projects span production data engineering, workflow automation, and computational research. The common thread is making complex systems observable, reproducible, and safe to operate at scale.
        </p>
        <div class="projects">
          <ProjectCard v-for="p in visibleProjects" :key="p.title" :project="p" />
        </div>
        <div v-if="projects.length > 6" class="projects-toggle">
          <button type="button" class="btn" @click="showAllProjects = !showAllProjects">
            {{ showAllProjects ? 'Show fewer projects' : 'Show more projects' }}
          </button>
        </div>
      </div>
    </section>

    <section id="experience" class="section">
      <div class="container section-grid">
        <div>
          <div class="section__head">
            <h2 class="section__title">Experience</h2>
            <p class="section__eyebrow">Career arc</p>
          </div>
          <p class="section__desc section__lead">
            My work has moved from computational physics research into production software and data engineering, but the core operating model has stayed consistent: rigorous instrumentation, repeatable workflows, and systems designed to recover.
          </p>
        </div>
        <div class="timeline">
          <div class="timeline__item timeline__item--current">
            <h3>Data Engineer and Software Engineer — Bear Cognition</h3>
            <p class="section__desc timeline__meta">April 2025 – Present</p>
            <ul class="timeline__bullets">
              <li>Architect and operate production pipelines that move API, partner, and event-driven data into trusted Snowflake datasets.</li>
              <li>Stabilize inconsistent operational inputs through normalization, validation, and retry-aware ingestion patterns.</li>
              <li>Build AI-assisted workflows for bid classification, workflow diagnostics, and recovery support.</li>
              <li>Improve reliability with monitoring, failure visibility, and actionable alerts for pipeline operators.</li>
            </ul>
          </div>

          <div class="timeline__item">
            <h3>Data Engineering and Scientific Computing — University of Central Florida</h3>
            <p class="section__desc timeline__meta">August 2018 – April 2025</p>
            <ul class="timeline__bullets">
              <li>Designed HPC workflow systems using SLURM to run and recover large simulation studies across supercomputing environments.</li>
              <li>Built reproducible post-processing pipelines that converted raw computational outputs into structured datasets for analysis and publication.</li>
              <li>Implemented logging, monitoring, and restart logic that reduced manual intervention across long-running jobs.</li>
              <li>Collaborated across experimental and computational teams to turn complex scientific outputs into usable, reproducible results.</li>
            </ul>
          </div>

          <div class="timeline__item">
            <h3>Technical Instruction and Mentorship</h3>
            <p class="section__desc timeline__meta">August 2014 – Present</p>
            <ul class="timeline__bullets">
              <li>Taught undergraduate physics laboratories and guided students through experimental design, analysis, and scientific reasoning.</li>
              <li>Mentored researchers and collaborators on reproducible computing, large-scale data workflows, and analytical problem-solving.</li>
              <li>Built documentation and onboarding practices that helped others operate technical systems independently.</li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <section id="skills" class="section">
      <div class="container">
        <div class="section__head">
          <h2 class="section__title">Skills and Tooling</h2>
          <p class="section__eyebrow">Execution surface</p>
        </div>
        <div class="skills-grid">
          <article v-for="group in skillGroups" :key="group.title" class="card skill-card">
            <p class="skill-card__eyebrow">{{ group.eyebrow }}</p>
            <h3>{{ group.title }}</h3>
            <p>{{ group.items }}</p>
          </article>
        </div>
      </div>
    </section>

    <section id="education" class="section">
      <div class="container split-panel">
        <div>
          <div class="section__head">
            <h2 class="section__title">Education</h2>
            <p class="section__eyebrow">Academic foundation</p>
          </div>
          <div class="timeline">
            <div v-for="edu in education" :key="edu.degree" class="timeline__item">
              <h3>{{ edu.degree }} — {{ edu.institution }}</h3>
              <p v-if="edu.field" class="section__desc">{{ edu.field }}</p>
              <p v-if="edu.dissertation" class="section__desc">
                <a v-if="edu.dissertation_link" :href="edu.dissertation_link" target="_blank" rel="noopener noreferrer">
                  {{ edu.dissertation }}
                </a>
                <span v-else>{{ edu.dissertation }}</span>
              </p>
              <p class="section__desc timeline__meta">{{ edu.date }}</p>
            </div>
          </div>
        </div>

        <div id="certifications">
          <div class="section__head">
            <h2 class="section__title">Certifications</h2>
            <p class="section__eyebrow">Recent progress</p>
          </div>
          <div class="card certification-panel">
            <p class="section__desc certification-panel__intro">
              Recent work includes cloud and GenAI credentials, with additional AWS and Snowflake certifications in progress.
            </p>
            <CertificationsCard />
          </div>
        </div>
      </div>
    </section>

    <section id="contact" class="section">
      <div class="container card contact-panel">
        <div>
          <p class="contact-panel__eyebrow">Contact</p>
          <h2 class="section__title">Open to engineering roles, consulting, and technical collaboration.</h2>
          <p class="section__desc contact-panel__copy">
            If you are building data infrastructure, orchestration systems, or AI-assisted operational tooling, I’m interested in the problem space.
          </p>
        </div>
        <div class="contact-panel__actions">
          <a href="mailto:austindi1133@gmail.com" class="btn btn--primary">austindi1133@gmail.com</a>
          <a href="https://www.linkedin.com/in/dave-austin-ph-d-616865a9" class="btn" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a href="https://github.com/austindi" class="btn" target="_blank" rel="noopener noreferrer">GitHub</a>
          <NuxtLink to="/photos" class="btn">Photo Gallery</NuxtLink>
        </div>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
definePageMeta({
  title: "Dave Austin | Data Engineering, Workflow Systems, and Applied AI",
  description: "Personal site of Dave Austin, Ph.D. covering data engineering, workflow orchestration, AI-assisted systems, and scientific computing.",
});

const projects = [
  {
    title: "Prefect Workflow Ecosystem",
    tagline:
      "Internal orchestration platform standardizing how data pipelines are created, deployed, and operated, including a custom CLI, automated secret management, CI/CD generation, and built-in testing frameworks.",
    stack: ["Prefect", "Python", "Docker", "AWS", "Doppler", "GitHub Actions", "Snowflake"],
    link: "/prefect-workflow-ecosystem",
    inProgress: true,
  },
  {
    title: "RPA Workflow Capture and Execution System",
    link: "/rpa-workflow-capture",
    tagline:
      "Browser-based automation platform that captures human workflows, converts them into structured execution events, and persists them for replay, monitoring, and evolution.",
    stack: ["TypeScript", "Chrome Extension APIs", "Nuxt", "Python", "Prefect", "REST APIs", "OpenAI API"],
    inProgress: true,
  },
  {
    title: "Agentic Repair and Pipeline Recovery",
    link: "/agentic-repair",
    tagline:
      "Automated reliability layer that detects pipeline failures, analyzes workflow context, and proposes recovery actions through an AI-assisted operations loop.",
    stack: ["Prefect", "Python", "OpenAI API", "MCP", "Structured Logging", "Observability"],
    inProgress: true,
  },
  {
    title: "AI-Driven Pipeline Observability",
    tagline:
      "Monitoring system that analyzes workflow logs, identifies warnings and incomplete processing, and produces daily diagnostic summaries for operators.",
    stack: ["Prefect", "Python", "OpenAI API", "MCP", "Structured Logging", "Email Automation"],
    link: "/ai-driven-pipeline-observability",
    inProgress: true,
  },
  {
    title: "Workflow Observability and Incident Automation",
    tagline:
      "Operational monitoring workflow that creates context-rich incident tickets, tracks per-customer run behavior, and shortens manual triage time across production flows.",
    stack: ["Prefect", "Python", "OpenAI API", "Linear API", "AWS", "Snowflake"],
  },
  {
    title: "Automation for Messy Real-World Data",
    tagline:
      "Resilient ingestion pipelines for inconsistent APIs, logistics feeds, and spreadsheet inputs, producing analytics-ready datasets for downstream reporting.",
    stack: ["Python", "Pandas", "Snowflake", "SQL", "REST APIs", "AWS S3", "Parquet"],
    link: "/automation-messy-data",
  },
  {
    title: "HPC Orchestration Pipelines",
    tagline:
      "Distributed workflow systems for large scientific computation, including automated job scheduling, monitoring, and data generation across HPC environments.",
    stack: ["Python", "SLURM", "Bash", "Linux", "VASP", "Quantum ESPRESSO"],
    link: "/hpc-orchestration-pipelines",
  },
  {
    title: "STM and STS Simulation Platform",
    tagline:
      "Computational pipeline for simulating STM and STS measurements directly from DFT outputs, including post-processing, visualization, and experiment-theory comparison.",
    stack: ["Python", "ASE", "VASP", "Quantum ESPRESSO", "NumPy", "Matplotlib"],
    link: "/stm-sts-simulation-analysis-platform",
  },
];

const highlights = [
  {
    eyebrow: "Production data",
    title: "Reliable systems for unreliable inputs",
    body: "I work on the hard part of data engineering: inconsistent schemas, partial records, silent failures, and manual business processes that need to become dependable software.",
  },
  {
    eyebrow: "Applied AI",
    title: "Automation that helps operators recover",
    body: "I use LLMs where they are useful operationally: diagnostics, classification, incident context, and guided recovery inside observable workflow systems.",
  },
  {
    eyebrow: "Scientific rigor",
    title: "A research mindset applied to engineering",
    body: "My physics background informs how I build: define the signal, measure the failure modes, and make every important system reproducible enough to inspect and improve.",
  },
];

const skillGroups = [
  {
    eyebrow: "Languages",
    title: "Implementation",
    items: "Python, SQL, TypeScript, JavaScript, Bash, C++, Fortran, MATLAB, and Mathematica.",
  },
  {
    eyebrow: "Platforms",
    title: "Data and cloud",
    items: "Snowflake, Databricks, DuckDB, AWS, GCP, Docker, Linux, REST APIs, MongoDB, Firestore, and modern data tooling.",
  },
  {
    eyebrow: "Systems",
    title: "Reliability and orchestration",
    items: "Prefect, SLURM, event-driven pipelines, schema normalization, observability, structured logging, retry design, and automated recovery workflows.",
  },
  {
    eyebrow: "AI",
    title: "LLM-assisted workflows",
    items: "OpenAI API integrations, prompt pipelines, workflow diagnostics, retrieval-aware design concepts, and agentic operational tooling.",
  },
];

const education = [
  {
    degree: "Ph.D. in Physics",
    institution: "University of Central Florida",
    field: "Computational physics and density functional theory",
    date: "August 2018 – August 2024",
    dissertation:
      "First Principles Studies of Nano-Scale Phenomena At Surfaces: From Characteristics of Single Atom Catalysts to Molecular Structure Formation",
    dissertation_link:
      "https://stars.library.ucf.edu/cgi/viewcontent.cgi?article=1500&context=etd2023",
  },
  {
    degree: "M.S. in Physics",
    institution: "University of Central Florida",
    field: "",
    date: "August 2018 – May 2020",
  },
  {
    degree: "B.S. in Physics",
    institution: "College of Charleston",
    field: "",
    date: "August 2014 – May 2018",
  },
];

const resumeOptions = [
  { label: "Data Engineering Resume", path: "/Data_Engineering_Resume.pdf" },
  { label: "Data Science Resume", path: "/Data_Science_Resume.pdf" },
  { label: "AI Engineering Resume", path: "/AI_Engineering_Resume.pdf" },
];

const showAllProjects = ref(false);
const visibleProjects = computed(() =>
  showAllProjects.value ? projects : projects.slice(0, 6)
);

const resumeDropdownOpen = ref(false);
const resumeDropdownRef = ref<HTMLElement | null>(null);

function handleClickOutside(event: MouseEvent) {
  if (resumeDropdownRef.value && !resumeDropdownRef.value.contains(event.target as Node)) {
    resumeDropdownOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener("click", handleClickOutside);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", handleClickOutside);
});
</script>

<style scoped>
.hero__layout {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(320px, 0.9fr);
  gap: 32px;
  align-items: start;
}

.hero__copy {
  min-width: 0;
}

.hero__cta,
.hero__pills {
  margin-top: 24px;
}

.hero__panel {
  padding: 22px;
  position: sticky;
  top: 96px;
  z-index: 5;
  overflow: visible;
}

.hero__panel-body {
  display: grid;
  gap: 16px;
  margin-top: 18px;
}

.hero__panel-body h2 {
  margin: 0;
  font-size: 1.35rem;
  line-height: 1.25;
}

.hero__panel-label,
.highlight-card__eyebrow,
.skill-card__eyebrow,
.contact-panel__eyebrow {
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--accent);
}

.hero__facts {
  display: grid;
  gap: 12px;
}

.hero__fact {
  display: grid;
  gap: 4px;
  padding: 14px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--surface-strong);
}

.hero__fact-label {
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: 0.72rem;
  color: var(--muted);
}

.hero__fact strong {
  font-size: 1rem;
  line-height: 1.35;
}

.hero__fact span:last-child {
  color: var(--muted);
  font-size: 0.92rem;
}

.hero__panel-actions {
  justify-content: flex-start;
}

.btn--panel {
  background: var(--surface-strong);
}

.section--tight {
  padding-top: 0;
}

.highlight-grid,
.skills-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.highlight-card,
.skill-card {
  padding: 22px;
}

.highlight-card h2,
.skill-card h3 {
  margin: 6px 0 12px;
}

.highlight-card p:last-child,
.skill-card p:last-child {
  margin-bottom: 0;
  color: var(--muted);
  line-height: 1.7;
}

.section__eyebrow {
  margin: 0;
  color: var(--accent);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: 0.75rem;
  font-weight: 700;
}

.section__lead {
  max-width: 70ch;
  margin-top: 0;
  margin-bottom: 24px;
}

.section-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.72fr) minmax(0, 1.28fr);
  gap: 28px;
}

.split-panel {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 28px;
}

.certification-panel {
  padding: 22px;
}

.certification-panel__intro {
  margin-top: 0;
  margin-bottom: 18px;
}

.contact-panel {
  padding: 28px;
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) auto;
  gap: 24px;
  align-items: center;
}

.contact-panel__copy {
  margin-bottom: 0;
  max-width: 62ch;
}

.contact-panel__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 12px;
}

.resume-dropdown {
  position: relative;
  display: inline-block;
}

.resume-dropdown__caret {
  display: inline-block;
  margin-left: 4px;
  opacity: 0.8;
  transition: transform 0.2s ease;
}

.resume-dropdown__trigger--open .resume-dropdown__caret {
  transform: rotate(180deg);
}

.resume-dropdown__menu {
  position: absolute;
  top: calc(100% + 10px);
  left: 0;
  min-width: 240px;
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 14px;
  box-shadow: var(--shadow-lg);
  padding: 8px 0;
  z-index: 100;
}

.resume-dropdown__item {
  display: block;
  padding: 10px 16px;
  color: var(--text);
  text-decoration: none;
  font-weight: 600;
}

.resume-dropdown__item:hover {
  background: var(--hover-bg);
  color: var(--accent);
  text-decoration: none;
}

.timeline__item h3 {
  margin: 0;
}

.timeline__meta {
  font-size: 0.92rem;
}

@media (max-width: 1080px) {
  .hero__layout,
  .section-grid,
  .split-panel,
  .contact-panel {
    grid-template-columns: 1fr;
  }

  .hero__panel {
    position: static;
  }

  .contact-panel__actions {
    justify-content: flex-start;
  }
}

@media (max-width: 820px) {
  .highlight-grid,
  .skills-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .hero__panel,
  .highlight-card,
  .skill-card,
  .certification-panel,
  .contact-panel {
    padding: 18px;
  }

  .resume-dropdown,
  .resume-dropdown__menu {
    width: 100%;
  }

  .resume-dropdown__menu {
    min-width: 0;
  }
}
</style>
