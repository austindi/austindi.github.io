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
    "Software engineer with a Ph.D. in computational physics designing cloud platforms, data systems, machine-learning and AI infrastructure, and distributed workflows with scientific rigor and production ownership.",
  location: "Charleston, SC",
  email: "austindi1133@gmail.com",
  github: "https://github.com/austindi",
  linkedin: "https://www.linkedin.com/in/dave-austin-ph-d-616865a9",
};

export const hero = {
  headline: "I build reliable software systems for complex technical problems.",
  supporting:
    "I design and operate cloud platforms, data systems, machine-learning infrastructure, and full-stack applications that need to hold up in production, not just in a demo.",
  identity: roleLabels.join(" · "),
};

// Headline numbers on the home page. Each one comes from a case study or role below.
export const impactStats = [
  {
    value: "0.85 s",
    label: "Model scoring latency per call, down from about 2.3 s",
    link: "/ml-model-platform",
  },
  {
    value: "716k",
    label: "Loan applications rescored with the live underwriting model",
    link: "/underwriting-risk-model",
  },
  {
    value: "~140",
    label: "Scheduled servicing and investor reports supported",
    link: "/loan-reporting-engine",
  },
  {
    value: "8",
    label: "Peer-reviewed publications backed by my computational work",
    link: "/phd-overview",
  },
];

export const unifiedNarrative = [
  "My career has centered on building computational systems for difficult problems. During my Ph.D. in computational physics, I developed automated scientific workflows, managed long-running distributed computation, and learned to test models against real constraints instead of ideal assumptions.",
  "In industry, I have applied that same mindset to production data platforms, machine-learning model infrastructure, customer-facing applications, orchestration systems, and AI-assisted operational workflows, most recently in consumer lending, where correctness, auditability, and security are requirements rather than extras. I design software as an engineered system: clear interfaces, explicit failure modes, reproducible behavior, and enough observability for other people to trust what it does.",
  "The throughline across research and production is reliability under uncertainty. Whether the source of failure is noisy partner data, a drifting schema, a scheduler timeout, or an ambiguous operational process, I work backward from constraints and build the smallest system that can be validated, operated, and extended safely.",
];

export const homepageHighlights = [
  {
    eyebrow: "Reliable systems",
    title: "I turn unreliable processes into dependable systems.",
    body: "The recurring pattern in my work is taking noisy inputs, hidden operational risk, and manual workflows and making them trustworthy.",
  },
  {
    eyebrow: "Scientific rigor",
    title: "I use first-principles reasoning in architecture and debugging.",
    body: "My physics background helps me model constraints, isolate failure modes, and validate assumptions under uncertainty.",
  },
  {
    eyebrow: "Production ownership",
    title: "I care about operating what I build.",
    body: "Deployment, retries, monitoring, recovery, and maintainability are core engineering work, not cleanup after shipping.",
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

export const experience = [
  {
    role: "Software Engineer",
    org: "PowerPay",
    location: "Wayne, PA",
    date: "August 2026 – Present",
    summary:
      "Builds production data, machine-learning and application platforms for a consumer lending fintech, from loan servicing integrations to underwriting models.",
    bullets: [
      "Built and operate an applicant remarketing system in production that has remarketed to 20,000 potential loans: Prefect flows re-offer approved applicants who never signed, and a Nuxt app verifies identity with one-time codes and address checks before embedded e-signing. Deployed with Terraform across three AWS accounts.",
      "Built the call-center dialer integration: a daily sync of about 117,000 contacts from Snowflake and a real-time update API (API Gateway, Lambda, SQS FIFO queues) that handles thousands of requests a day. Wrote the postmortem and regression tests after an outage.",
      "Built the company's MLflow model platform, where a controller turns each registered model version into its own scoring endpoint; cut scoring latency from about 2.3 s to 0.85 s per call.",
      "Took the underwriting probability-of-default model to production with Prefect training, live and batch scoring, and nightly scores in Snowflake; rescored about 716,000 applications with the live version.",
      "Building an in-house e-signature platform and a Word-based document rendering service to replace a third-party signing vendor for loan documents.",
      "Support the reporting engine behind about 140 scheduled servicing and investor reports: root-caused empty reports to a data replication gap, cataloged every report, and cut one query from about 4 minutes to 10 seconds.",
      "Replaced a broken bankruptcy-notification integration with a webhook pipeline that updates loan status automatically, so customers in bankruptcy are no longer called.",
      "Moved plaintext credentials out of Lambda configuration into Secrets Manager and added OIDC-based deploy and rollback workflows with secret-scanning gates.",
    ],
  },
  {
    role: "Research Software Engineer / Data Engineer",
    org: "Coca-Cola",
    location: "Atlanta, GA",
    showOnHome: false,
    date: "June 2026 – August 2026",
    summary:
      "Built local-first research tools for scientists under strict corporate security constraints.",
    bullets: [
      "Built a desktop application in Python and TypeScript with pywebview that scores and compares research quality, implementing an algorithm developed by the team's data scientist.",
      "Built a second application for comparing experimental data across molecules of interest.",
      "Designed both apps to run entirely on the user's machine with local storage, working within the company's security limits on servers and cloud services.",
      "Created a sync mechanism through Google Docs so each app's data stayed consistent across devices without a backend.",
    ],
  },
  {
    role: "Data Engineer / Software Engineer",
    org: "Bear Cognition",
    location: "Charleston, SC",
    date: "March 2025 – June 2026",
    summary:
      "Owned production data and workflow infrastructure spanning ingestion, transformation, orchestration, governance, and internal automation.",
    bullets: [
      "Architected and operated the company data platform across ingestion, modeling, and transformation workflows that support analytics, logistics, marketing, and reporting teams.",
      "Served as primary technical owner of the Snowflake environment, shaping data organization, governance, performance, and reliability standards across batch, scheduled, and event-driven pipelines.",
      "Designed normalization and validation systems that convert inconsistent partner and operational inputs into trusted production data models for downstream reporting and decision support.",
      "Built AI-assisted operational workflows that analyze pipeline logs, surface failure context, and recommend recovery paths for pipeline operators.",
      "Created orchestration and developer tooling that standardizes retries, scheduling, secret management, deployment patterns, and monitoring behavior across new workflows.",
      "Partnered with engineering and business stakeholders to translate manual processes and ambiguous operational needs into reliable software systems.",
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
      "Terraform",
      "networked and remote execution",
    ],
  },
  {
    title: "Backend and Data",
    items: [
      "Python",
      "TypeScript",
      "SQL",
      "Nuxt / Vue",
      "APIs",
      "Snowflake",
      "PostgreSQL",
      "SQL Server",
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
      "MLflow model platforms",
      "model serving and batch scoring",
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

// Not shown on the site at the moment: the resume download sections on the home and About pages are hidden.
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
    title: "Applicant Remarketing System",
    category: "PowerPay · Full-Stack · Platforms",
    problem:
      "Approved loan applicants who never signed their contract were simply lost, with nothing following up on volume the company had already paid to acquire.",
    design:
      "Prefect flows reprice and re-offer unsigned applications by email and send daily reminders. A Nuxt app behind an encrypted link verifies the applicant with an address check and a one-time code, then takes them through embedded e-signing. An admin console controls the schedule and compares email versions.",
    decisions: [
      "Work out who is due a reminder from the email ledger on every run, so a schedule change applies the next day.",
      "Re-check every application right before sending and skip the send when anything is off.",
      "Halt the run if the ledger cannot be written, so no send goes unrecorded and gets repeated.",
    ],
    result:
      "In production end to end, deployed with Terraform across three AWS accounts; the test suite grew from 73 to 427 tests.",
    technologies: ["Prefect", "Python", "Nuxt", "TypeScript", "PostgreSQL", "Redis", "AWS ECS", "Terraform"],
    link: "/applicant-remarketing-system",
    status: "In production",
  },
  {
    title: "ML Model Platform (MLflow)",
    category: "PowerPay · AI Infrastructure · Platforms",
    problem:
      "Every model carried its own serving stack, so packaging, infrastructure, promotion and rollback were rebuilt for each one.",
    design:
      "MLflow for tracking and registry, plus a controller that builds one image per model version, runs each aliased version as its own service, and routes scoring to the version marked live.",
    decisions: [
      "The platform knows a model only by its contract and wheel, so it stays model-agnostic.",
      "Contract examples are proven when the image is built, so a broken model fails before it reaches production.",
      "Promotion and rollback are alias moves rather than redeploys.",
    ],
    result:
      "In production serving the underwriting model; scoring latency dropped from about 2.3 s to 0.85 s per call and MLflow page loads from 11–17 s to about 1 s.",
    technologies: ["MLflow", "Python", "Docker", "AWS ECS", "CodeBuild", "Terraform", "Prefect"],
    link: "/ml-model-platform",
    status: "In production",
  },
  {
    title: "Underwriting Default-Risk Model in Production",
    category: "PowerPay · Machine Learning · Credit Risk",
    problem:
      "Underwriting relied on fixed yes/no rules that could not weigh an applicant's strengths against each other.",
    design:
      "Took a probability-of-default model from research code to Prefect training, a live scoring endpoint, batch scoring and nightly scores in Snowflake.",
    decisions: [
      "Used only information known before the offer, to avoid leakage.",
      "Kept the approval cutoff outside the model so the risk team can tune it without retraining.",
      "Rescored the full history in one transaction so scores never mix model versions.",
    ],
    result:
      "In production with an out-of-fold AUC of about 0.81; about 716,000 applications scored with the live version.",
    technologies: ["Python", "LightGBM", "scikit-learn", "Snowflake", "Prefect", "MLflow", "Terraform"],
    link: "/underwriting-risk-model",
    status: "In production",
  },
  {
    title: "E-Sign Platform & Document Rendering Service",
    category: "PowerPay · Full-Stack · Platforms",
    problem:
      "Loan documents depended on a third-party e-signature vendor, and templates authored in Word had to be rebuilt by hand whenever wording changed.",
    design:
      "A document service that versions Word sections and renders PDFs on demand, paired with an e-sign platform for envelopes, embedded signing, audit trails and webhooks.",
    decisions: [
      "Kept Word as the only authoring tool instead of building an editor.",
      "Rendered documents fresh on every request so published changes apply immediately.",
      "Matched the old vendor's webhook contract so downstream systems can switch over without rewrites.",
    ],
    result:
      "Running in the development environment with CI, a WAF, database health checks and 562 passing tests in the document service.",
    technologies: ["Nuxt", "TypeScript", "PostgreSQL", "Prisma", "AWS", "Terraform", "Okta"],
    link: "/esign-document-platform",
    status: "In progress",
  },
  {
    title: "Loan Reporting Engine & Data Engineering",
    category: "PowerPay · Data Engineering · Operations",
    problem:
      "About 140 scheduled servicing and investor reports ran across two databases with little documentation, and failures were hard to trace.",
    design:
      "Traced the scheduler, queue, runner and delivery chain, cataloged every report, and built and optimized the queries and flows behind them.",
    decisions: [
      "Documented each report's source, schedule, parameters, destinations and SQL in one place.",
      "Recovered hidden warehouse procedure source from query history.",
      "Rewrote a slow stored procedure as a read-only query before moving it to Snowflake.",
    ],
    result:
      "Root-caused empty reports to a data replication gap, and cut one query from 217–250 seconds to about 10.",
    technologies: ["SQL Server", "Snowflake", "SQL", "Python", "Prefect", "AWS", "Terraform"],
    link: "/loan-reporting-engine",
  },
  {
    title: "Prefect Workflow Ecosystem",
    category: "Bear Cognition · Developer Tools · Data Platforms",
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
  },
  {
    title: "Agentic Repair and Pipeline Recovery",
    category: "Bear Cognition · AI Infrastructure · Reliability",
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
  },
  {
    title: "AI-Driven Pipeline Observability",
    category: "Bear Cognition · AI Infrastructure · Operations",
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
  },
  {
    title: "Automation for Messy Real-World Data",
    category: "Bear Cognition · Data Platforms",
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
    category: "UCF Research · Distributed Systems · Scientific Computing",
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
    category: "UCF Research · Scientific Computing · Modeling",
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
