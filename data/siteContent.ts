export const siteUrl = "https://austindi.github.io";

export const roleLabels = [
  "Software Engineer",
  "Distributed Systems",
  "AI Infrastructure",
];

export const siteMeta = {
  name: "Dave Austin",
  fullName: "Dave Austin, Ph.D.",
  title: "Software Engineer building reliable systems for complex problems",
  description:
    "Software engineer with a Ph.D. in computational physics designing cloud platforms, data systems, AI infrastructure, and distributed workflows with scientific rigor and production ownership.",
  location: "Charleston, SC",
  email: "austindi1133@gmail.com",
  github: "https://github.com/austindi",
  linkedin: "https://www.linkedin.com/in/dave-austin-ph-d-616865a9",
};

export const hero = {
  headline: "Engineering reliable systems for complex problems.",
  supporting:
    "I’m a software engineer with a Ph.D. in computational physics, building cloud platforms, data systems, AI infrastructure, and production workflows. I bring first-principles reasoning, scientific rigor, and hands-on engineering to systems that need to work beyond the demo.",
  identity: roleLabels.join(" · "),
};

export const unifiedNarrative = [
  "My career has centered on building computational systems for difficult problems. During my Ph.D. in computational physics, I developed automated scientific workflows, managed long-running distributed computation, and learned to test models against real constraints instead of ideal assumptions.",
  "In industry, I have applied that same mindset to production data platforms, orchestration systems, internal developer tooling, and AI-assisted operational workflows. I design software as an engineered system: clear interfaces, explicit failure modes, reproducible behavior, and enough observability for other people to trust what it does.",
  "The throughline across research and production is reliability under uncertainty. Whether the source of failure is noisy partner data, a drifting schema, a scheduler timeout, or an ambiguous operational process, I work backward from constraints and build the smallest system that can be validated, operated, and extended safely.",
];

export const homepageHighlights = [
  {
    eyebrow: "Reliable systems",
    title: "I build production software for messy, high-variance environments.",
    body: "The strongest theme across my work is turning unstable inputs and manual workflows into systems that can be trusted in production.",
  },
  {
    eyebrow: "Scientific rigor",
    title: "I bring first-principles reasoning to architecture and failure analysis.",
    body: "My physics background is useful because it trained me to model constraints, isolate failure modes, and validate assumptions under uncertainty.",
  },
  {
    eyebrow: "Production ownership",
    title: "I care about operations, not just implementation.",
    body: "Deployment, retries, monitoring, governance, recovery, and long-term maintainability are part of the job, not cleanup work after shipping.",
  },
];

export const whatIBring = [
  {
    title: "First-Principles Reasoning",
    body: "I reduce complex problems to constraints, interfaces, and failure modes instead of defaulting to familiar patterns too early.",
  },
  {
    title: "Production Ownership",
    body: "I design for deployment, monitoring, recovery, maintainability, and operating cost, not only for local correctness.",
  },
  {
    title: "Cross-Domain Fluency",
    body: "I can move across software, infrastructure, data, AI workflows, networking, and scientific computing without losing system-level context.",
  },
  {
    title: "AI-Native Execution",
    body: "I use AI coding tools aggressively as leverage while retaining responsibility for architecture, validation, and correctness.",
  },
];

export const howIWork = [
  "Model the problem and make the constraints explicit.",
  "Identify likely failure modes before choosing the architecture.",
  "Design the smallest reliable system that can be observed and extended.",
  "Build with clear interfaces and reproducible behavior.",
  "Validate assumptions with tests, measurements, and representative data.",
  "Add observability so operators can understand real runtime behavior.",
  "Iterate from production feedback rather than from abstraction alone.",
];

export const strengths = [
  "Designs reliable systems for ambiguous, failure-prone environments rather than only implementing features.",
  "Brings real distributed systems and workflow-recovery experience from both production cloud systems and HPC environments.",
  "Owns platforms end to end, including Snowflake governance, orchestration patterns, monitoring, retries, and operational debugging.",
  "Uses AI pragmatically inside operational systems for diagnostics, automation, and recovery support instead of demo-first novelty.",
  "Translates scientific rigor into engineering judgment: modeling, validation, traceability, and reproducibility.",
];

export const weaknesses = [
  "Industry tenure is still relatively short, so some hiring managers will want clearer evidence of long-term production ownership at larger scale.",
  "The resume versions fragment the story into data engineering, data science, and AI engineering instead of presenting one coherent systems profile.",
  "Several bullets describe responsibilities without enough hard impact, scale, or before-and-after outcomes.",
  "The site and resumes both over-list technologies, which can make the work look tool-driven instead of decision-driven.",
  "Academic work is strong but can be misread as domain science rather than evidence of software and infrastructure depth.",
];

export const undersoldAreas = [
  "Primary ownership of the company data platform and Snowflake environment.",
  "Reliability design across retries, validation, scheduling, secret management, and workflow recovery.",
  "Internal platform and CLI work that standardizes how new pipelines are created and deployed.",
  "Operational judgment in handling noisy partner data and semi-structured production inputs.",
  "The direct connection between HPC orchestration work and modern distributed systems thinking.",
];

export const overemphasizedTechnologyAreas = [
  "Long skill lists crowd out architecture and ownership.",
  "Project summaries often name tools before explaining the engineering problem being solved.",
  "AI work is sometimes framed as 'LLM' usage rather than as operational diagnostics and recovery design.",
  "Scientific computing sections can sound like software was incidental to the research rather than central to execution.",
  "Cloud services are mentioned individually when the more important point is system integration and operating responsibility.",
];

export const likelyMisunderstandings = [
  "A big-company reviewer may misread the Ph.D. as a career transition story instead of a foundation for systems work.",
  "A startup reviewer may assume the profile is purely data engineering rather than backend and platform engineering.",
  "An AI hiring manager may not realize the AI work is grounded in production workflow systems rather than experimentation alone.",
  "A staff-level reviewer may question scale because hard business metrics are limited in the current materials.",
  "A generalist hiring manager may not understand that the research experience involved real orchestration, automation, and data platform problems.",
];

export const missingCaseStudies = [
  "Owning and shaping the Snowflake environment as a production platform.",
  "Building the internal Prefect ecosystem and CLI to standardize deployment and reliability patterns.",
  "Designing LLM-assisted observability and repair workflows for production operations.",
  "Normalizing inconsistent partner data into trusted production data models.",
  "Running large-scale HPC workloads with retry, validation, restart, and reproducibility guarantees.",
];

export const evaluations = [
  {
    audience: "Big Tech hiring manager",
    wouldInterview: "Maybe, but only after the narrative is tightened.",
    concerns:
      "The current materials do not make scale, ownership boundaries, or backend/system design depth obvious fast enough.",
    missingEvidence:
      "Clear impact metrics, stronger platform-language around architecture decisions, and direct examples of systems operated over time.",
    credibilityChange:
      "Lead with production ownership, platform decisions, and reliability patterns rather than data tooling labels.",
  },
  {
    audience: "Startup CTO",
    wouldInterview: "Yes, if the site emphasizes end-to-end problem solving and operating autonomy.",
    concerns:
      "May worry that the profile is too research-heavy or too specialized in data workflows without enough product engineering range.",
    missingEvidence:
      "Examples of moving quickly from ambiguity to deployed systems, plus stronger signals around product-minded tradeoffs and execution speed.",
    credibilityChange:
      "Show case studies where you defined the problem, chose the architecture, and carried it into production with limited process overhead.",
  },
  {
    audience: "Staff Engineer",
    wouldInterview: "Likely, because the systems thinking is there.",
    concerns:
      "Will want stronger evidence of broad technical leadership, architectural influence, and measurable platform improvements.",
    missingEvidence:
      "Sharper before-and-after outcomes, explicit design tradeoffs, and more examples of standardizing systems for other engineers.",
    credibilityChange:
      "Frame the work as platform design and reliability engineering with clear operational consequences and adoption value.",
  },
  {
    audience: "AI infrastructure engineering manager",
    wouldInterview: "Yes, if the AI sections are framed as infrastructure and workflow systems rather than prompt work.",
    concerns:
      "May worry that the AI experience is too application-level or too dependent on vendor APIs.",
    missingEvidence:
      "More detail on orchestration, observability, tool interfaces, evaluation discipline, and how AI components fit into reliable production systems.",
    credibilityChange:
      "Make the AI story about systems integration, diagnostics, recovery, and operator trust instead of model enthusiasm.",
  },
];

export const experience = [
  {
    role: "Data Engineer / Software Engineer",
    org: "Bear Cognition",
    location: "Charleston, SC",
    date: "March 2025 – Present",
    summary:
      "Owns production data and workflow infrastructure spanning ingestion, transformation, orchestration, governance, and internal automation.",
    bullets: [
      "Architect and operate the company data platform across ingestion, modeling, and transformation workflows that support analytics, logistics, marketing, and reporting teams.",
      "Serve as primary technical owner of the Snowflake environment, shaping data organization, governance, performance, and reliability standards across batch, scheduled, and event-driven pipelines.",
      "Design normalization and validation systems that convert inconsistent partner and operational inputs into trusted production data models for downstream reporting and decision support.",
      "Build AI-assisted operational workflows that analyze pipeline logs, surface failure context, and recommend recovery paths for pipeline operators.",
      "Create orchestration and developer tooling that standardizes retries, scheduling, secret management, deployment patterns, and monitoring behavior across new workflows.",
      "Partner with engineering and business stakeholders to translate manual processes and ambiguous operational needs into reliable software systems.",
    ],
  },
  {
    role: "Postdoctoral Scholar — Scientific Computing & Data Systems",
    org: "University of Central Florida",
    location: "Orlando, FL",
    date: "August 2024 – March 2025",
    summary:
      "Extended large-scale computational research systems with emphasis on reproducible analysis, validation, and structured data generation.",
    bullets: [
      "Built analysis pipelines that converted raw quantum simulation outputs into structured datasets for modeling, visualization, and publication.",
      "Developed validation and monitoring checks that detected incomplete or non-converged simulations using physics-informed criteria rather than superficial success signals.",
      "Maintained reproducible workflows that regenerated analysis artifacts from tracked configuration metadata, preserving traceability across experiments.",
      "Managed large HPC-derived datasets and mentored researchers on workflow automation, scalable data processing, and reproducible computational practices.",
    ],
  },
  {
    role: "Graduate Research Assistant — Scientific Computing & Data Engineering",
    org: "University of Central Florida",
    location: "Orlando, FL",
    date: "August 2018 – August 2024",
    summary:
      "Designed orchestration, recovery, and data-processing systems for long-running DFT studies across distributed national supercomputers.",
    bullets: [
      "Designed automated HPC orchestration systems for density functional theory workloads across Stampede2, Stampede3, Perlmutter, and Anvil.",
      "Built Python tooling to submit, monitor, validate, restart, and recover dozens of concurrent long-running simulations under SLURM scheduling constraints.",
      "Eliminated manual monitoring through logging, automated notifications, timeout detection, and restart workflows that saved days of compute time per project.",
      "Developed ingestion pipelines that parsed GB–TB simulation outputs into structured datasets used for reproducible analysis, visualization, and publication.",
      "Created simulation-to-observation tooling that generated STM and STS predictions from electronic structure data and supported eight peer-reviewed publications.",
      "Mentored graduate and undergraduate researchers on scheduling, debugging, workflow design, and reproducible engineering practices.",
    ],
  },
  {
    role: "Teaching Assistant",
    org: "University of Central Florida",
    location: "Orlando, FL",
    date: "August 2019 – May 2020",
    summary:
      "Taught quantitative reasoning and experimental analysis in undergraduate physics laboratories.",
    bullets: [
      "Led undergraduate laboratories focused on measurement, uncertainty, and quantitative reasoning.",
      "Built structured evaluation and feedback practices that improved consistency across technical instruction.",
    ],
  },
];

export const education = [
  {
    degree: "Ph.D. in Physics",
    institution: "University of Central Florida",
    field: "Computational materials science",
    date: "2024",
    note:
      "Dissertation: First Principles Studies of Nano-Scale Phenomena At Surfaces: From Characteristics of Single Atom Catalysts to Molecular Structure Formation",
  },
  {
    degree: "B.S. in Physics",
    institution: "College of Charleston",
    field: "",
    date: "2018",
    note: "",
  },
];

export const skillGroups = [
  {
    title: "Systems and Infrastructure",
    items: [
      "Linux",
      "Docker",
      "AWS",
      "deployment workflows",
      "CI/CD",
      "observability",
      "workflow orchestration",
      "networked and remote execution",
    ],
  },
  {
    title: "Backend and Data",
    items: [
      "Python",
      "TypeScript",
      "SQL",
      "APIs",
      "Snowflake",
      "PostgreSQL",
      "Parquet",
      "data pipelines",
      "semi-structured data normalization",
    ],
  },
  {
    title: "AI Platforms",
    items: [
      "LLM-assisted workflows",
      "operational diagnostics",
      "agentic recovery patterns",
      "tool interfaces",
      "RAG concepts",
      "model-serving aware design",
    ],
  },
  {
    title: "Engineering Foundations",
    items: [
      "distributed systems",
      "system design",
      "reliability",
      "testing",
      "performance analysis",
      "validation under uncertainty",
      "reproducibility",
    ],
  },
  {
    title: "Languages and Tools",
    items: ["Python", "TypeScript", "SQL", "Bash", "Git", "Rust (developing)"],
  },
];

export const resumeDownloads = [
  {
    label: "Software and Data Systems",
    path: "/Data_Engineering_Resume.pdf",
    note: "Best fit for backend, platform, data, and distributed-systems roles.",
  },
  {
    label: "Applied AI and Automation",
    path: "/AI_Engineering_Resume.pdf",
    note: "Best fit for AI infrastructure, workflow automation, and internal platform roles.",
  },
  {
    label: "Quantitative and Analytics",
    path: "/Data_Science_Resume.pdf",
    note: "Best fit for analytical, modeling, and experimentation-heavy roles.",
  },
];

export const projects = [
  {
    title: "Prefect Workflow Ecosystem",
    category: "Developer Tools · Data Platforms",
    problem:
      "Each new data workflow was recreating orchestration, secret handling, deployment, and monitoring logic from scratch.",
    design:
      "Built an internal platform layer around Prefect with standardized templates, CLI scaffolding, deployment automation, and shared operational defaults.",
    decisions:
      [
        "Standardized repository structure and initialization to reduce hidden operational variance.",
        "Made retries, testing hooks, secret injection, and deployment patterns part of the default path instead of optional cleanup work.",
        "Optimized for repeatability and onboarding speed rather than maximum per-pipeline flexibility.",
      ],
    result:
      "Turned new pipeline creation into a platform capability instead of repeated infrastructure work, improving consistency and reliability across workflows.",
    technologies: ["Prefect", "Python", "Docker", "GitHub Actions", "Doppler", "Snowflake"],
    link: "/prefect-workflow-ecosystem",
    status: "In progress",
  },
  {
    title: "Agentic Repair and Pipeline Recovery",
    category: "AI Infrastructure · Reliability",
    problem:
      "Pipeline failures still required engineers to manually inspect logs, reconstruct context, and decide on recovery actions.",
    design:
      "Built an AI-assisted operational layer that converts structured runtime signals into diagnostic context and recovery recommendations.",
    decisions:
      [
        "Kept the system human-in-the-loop to preserve operator trust and avoid unsafe autonomous actions.",
        "Focused on structured context building before LLM analysis so recommendations are grounded in real execution state.",
        "Treated the AI layer as a diagnostic system, not a replacement for operational telemetry.",
      ],
    result:
      "Reduced the gap between alerting and understanding, making failure investigation faster and more repeatable.",
    technologies: ["Python", "Prefect", "OpenAI API", "MCP", "structured logging"],
    link: "/agentic-repair",
    status: "In progress",
  },
  {
    title: "AI-Driven Pipeline Observability",
    category: "AI Infrastructure · Operations",
    problem:
      "Warnings, skipped data, and incomplete processing created real downstream risk without producing clear operational explanations.",
    design:
      "Scheduled analysis flows aggregate workflow signals, summarize risk with LLM assistance, and produce operator-facing diagnostics.",
    decisions:
      [
        "Prioritized signal aggregation and filtering to reduce alert noise.",
        "Used LLM analysis for interpretation, not as the system of record.",
        "Framed outputs around likely impact and recommended follow-up rather than generic summaries.",
      ],
    result:
      "Improved operational visibility and reduced manual log review for distributed production workflows.",
    technologies: ["Python", "Prefect", "OpenAI API", "structured logging", "email automation"],
    link: "/ai-driven-pipeline-observability",
    status: "In progress",
  },
  {
    title: "Automation for Messy Real-World Data",
    category: "Data Platforms",
    problem:
      "Partner and operational datasets arrived with inconsistent structure, missing fields, and weak guarantees, making downstream reporting fragile.",
    design:
      "Built normalization, validation, and ingestion patterns that convert semi-structured inputs into stable production data models.",
    decisions:
      [
        "Treated schema inconsistency as a core system constraint rather than an edge case.",
        "Separated validation and normalization concerns so failures surface clearly.",
        "Designed around long-term maintainability instead of one-off vendor fixes.",
      ],
    result:
      "Created more trustworthy analytics-ready data for business operations and reporting.",
    technologies: ["Python", "SQL", "Snowflake", "Parquet", "REST APIs", "AWS S3"],
    link: "/automation-messy-data",
  },
  {
    title: "HPC Orchestration Pipelines",
    category: "Distributed Systems · Scientific Computing",
    problem:
      "Long-running scientific workloads across national supercomputers were expensive to monitor manually and easy to derail through timeouts or partial failures.",
    design:
      "Built orchestration and recovery tooling around SLURM to submit, monitor, validate, restart, and collect outputs from distributed simulation jobs.",
    decisions:
      [
        "Used physics-informed validation rather than trusting scheduler state alone.",
        "Automated restart and transfer behavior to reduce wasted compute and operator effort.",
        "Tracked metadata and outputs in structured forms to preserve reproducibility across large experiment sets.",
      ],
    result:
      "Saved days of compute time per project, improved throughput, and supported reproducible large-scale parameter studies.",
    technologies: ["Python", "SLURM", "Linux", "SSH/SCP", "VASP", "Quantum ESPRESSO"],
    link: "/hpc-orchestration-pipelines",
  },
  {
    title: "STM and STS Simulation Platform",
    category: "Scientific Computing · Modeling",
    problem:
      "Raw electronic structure calculations were not directly usable for comparing theoretical predictions against experimental STM and STS measurements.",
    design:
      "Built reproducible post-processing and simulation workflows that transformed quantum calculations into experimentally meaningful visual and spectral outputs.",
    decisions:
      [
        "Focused on structured intermediate data so analysis could be regenerated from metadata and configurations.",
        "Connected computational outputs to observable measurements rather than stopping at raw simulation artifacts.",
        "Designed for reuse across multiple studies and publication workflows.",
      ],
    result:
      "Supported peer-reviewed research by turning complex calculations into interpretable, reproducible analysis artifacts.",
    technologies: ["Python", "ASE", "NumPy", "Matplotlib", "VASP", "Quantum ESPRESSO"],
    link: "/stm-sts-simulation-analysis-platform",
  },
];
