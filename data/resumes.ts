// The resume, in several versions. Each version is one box on the lab's storage shelf and one tab on
// the printable /resume page.
//
// A version does not carry its own copy of the work history. It picks roles and bullets out of the
// site's experience list (data/siteContent.ts) and puts the ones that matter most for that kind of
// job first. So a bullet is edited once, there, and every version follows. A version only owns its
// title, target roles, summary, skill lines and which projects it names.
//
// To add a version, add an entry to VERSIONS below. It becomes a new box automatically.
import { education, experience, projects, siteMeta } from "./siteContent";

type Pick = {
  // The start of the organisation's name and of the role title, as written in the experience list.
  org: string;
  role?: string;
  // Which of that role's bullets to show, by position (0 is the first), in the order to show them.
  bullets: number[];
};

type Version = {
  slug: string;
  // Short name written on the box.
  box: string;
  title: string;
  targets: string[];
  summary: string;
  skills: { label: string; items: string }[];
  roles: Pick[];
  // Case-study titles, as written in the projects list.
  projects: string[];
};

const VERSIONS: Version[] = [
  {
    slug: "software-engineer",
    box: "Software Engineer",
    title: "Software Engineer",
    targets: ["Software Engineer", "Backend Engineer", "Full-Stack Engineer", "Backend Platform Engineer"],
    summary:
      "Software engineer specializing in reliable systems for complex, failure-prone environments. Experience designing production applications, data and workflow platforms, cloud-integrated backend systems, and distributed compute pipelines across industry and HPC research. Applies first-principles reasoning, observability, and recovery-oriented design to systems that need to work beyond the demo.",
    skills: [
      { label: "Backend and Full-Stack", items: "Python, TypeScript, SQL, Nuxt / Vue, APIs, service integration" },
      { label: "Systems and Reliability", items: "distributed workflows, testing, observability, retries, recovery design, CI/CD" },
      { label: "Data and Platforms", items: "Snowflake, PostgreSQL, SQL Server, Prefect, Parquet, batch and event-driven pipelines" },
      { label: "Infrastructure", items: "AWS (Lambda, API Gateway, SQS, ECS), Terraform, Docker, Linux, SLURM" },
      { label: "AI-Assisted Systems", items: "LLM-assisted diagnostics, agentic recovery patterns, MLflow model platforms" },
    ],
    roles: [
      { org: "PowerPay", bullets: [0, 1, 4, 2, 6] },
      { org: "Coca-Cola", bullets: [0, 2] },
      { org: "Bear Cognition", bullets: [0, 4, 5] },
      { org: "University of Central Florida", role: "Postdoctoral", bullets: [0] },
      { org: "University of Central Florida", role: "Graduate Research", bullets: [0, 1, 4] },
    ],
    projects: ["Applicant Remarketing System", "E-Sign Platform & Document Rendering Service", "Prefect Workflow Ecosystem"],
  },
  {
    slug: "ai-infrastructure",
    box: "AI Infrastructure",
    title: "AI Infrastructure Engineer",
    targets: ["AI Engineer", "ML Infrastructure Engineer", "ML Platform Engineer", "Agent Engineer"],
    summary:
      "Software engineer focused on machine-learning platforms, AI-assisted operational systems, and the reliable infrastructure around them. Builds systems that connect models to production workflows through structured context, observability, and recovery paths people can trust. Combines scientific rigor with cloud, data, and automation experience to ship AI systems that are useful in real operating environments.",
    skills: [
      { label: "AI and ML Platforms", items: "MLflow model platforms, model serving and batch scoring, LLM-assisted workflows, agentic recovery patterns, RAG concepts" },
      { label: "Workflow Systems", items: "Prefect, orchestration, retries, scheduling, failure analysis, internal tooling" },
      { label: "Backend and Data", items: "Python, TypeScript, SQL, APIs, Snowflake, PostgreSQL" },
      { label: "Infrastructure", items: "AWS, Terraform, Docker, Linux, CI/CD, distributed compute workflows" },
      { label: "Engineering Foundations", items: "reliability, validation under uncertainty, reproducibility, observability" },
    ],
    roles: [
      { org: "PowerPay", bullets: [2, 3, 0] },
      { org: "Coca-Cola", bullets: [0] },
      { org: "Bear Cognition", bullets: [3, 4, 2] },
      { org: "University of Central Florida", role: "Postdoctoral", bullets: [1] },
      { org: "University of Central Florida", role: "Graduate Research", bullets: [0, 2] },
    ],
    projects: [
      "ML Model Platform (MLflow)",
      "Underwriting Default-Risk Model in Production",
      "Agentic Repair and Pipeline Recovery",
      "AI-Driven Pipeline Observability",
    ],
  },
  {
    slug: "platform-infrastructure",
    box: "Platform / Infrastructure",
    title: "Platform / Infrastructure Engineer",
    targets: ["Platform Engineer", "Infrastructure Engineer", "Cloud Engineer", "Site Reliability Engineer"],
    summary:
      "Software engineer building reliable infrastructure for distributed workflows, production data systems, and long-running compute workloads. Experience spans AWS services, infrastructure as code, orchestration platforms, Linux-based automation, observability, and recovery design across cloud and HPC environments. Approaches infrastructure as an operating system for engineering teams: standardized, observable, and resilient under failure.",
    skills: [
      { label: "Systems and Infrastructure", items: "AWS (ECS, Lambda, API Gateway, SQS), Terraform, Docker, Linux, CI/CD" },
      { label: "Reliability and Operations", items: "observability, retries, scheduling, recovery design, secret management, deploy and rollback workflows" },
      { label: "Orchestration", items: "Prefect, SLURM, batch systems, event-driven workflows, automation tooling" },
      { label: "Backend and Platforms", items: "Python, TypeScript, SQL, APIs, Snowflake administration, MLflow" },
      { label: "Engineering Foundations", items: "distributed systems, system design, performance analysis, reproducibility" },
    ],
    roles: [
      { org: "PowerPay", bullets: [0, 1, 2, 7, 6] },
      { org: "Coca-Cola", bullets: [2] },
      { org: "Bear Cognition", bullets: [1, 4, 0] },
      { org: "University of Central Florida", role: "Postdoctoral", bullets: [2] },
      { org: "University of Central Florida", role: "Graduate Research", bullets: [0, 1, 2] },
    ],
    projects: ["ML Model Platform (MLflow)", "Prefect Workflow Ecosystem", "HPC Orchestration Pipelines"],
  },
  {
    slug: "data-engineer",
    box: "Data Engineer",
    title: "Data Engineer",
    targets: ["Data Engineer", "Analytics Engineer", "Data Platform Engineer", "Data Infrastructure Engineer"],
    summary:
      "Data engineer building reliable platforms for ingestion, transformation, orchestration, and analytics-ready data. Experience spans Snowflake ownership, pipeline design, semi-structured data normalization, and automated monitoring across production and research environments. Brings distributed-systems rigor to data engineering by designing workflows that are reproducible, observable, and resilient to messy real-world inputs.",
    skills: [
      { label: "Data Platforms", items: "Snowflake, PostgreSQL, SQL Server, Parquet, schema design, governance" },
      { label: "Pipelines and Orchestration", items: "Python, SQL, Prefect, batch and event-driven pipelines, data quality" },
      { label: "Cloud and Infrastructure", items: "AWS, Terraform, Docker, Linux, CI/CD" },
      { label: "Automation", items: "normalization and validation, operational monitoring, retry and scheduling patterns" },
      { label: "ML and AI Operations", items: "model training and scoring pipelines, MLflow, LLM-assisted diagnostics" },
    ],
    roles: [
      { org: "PowerPay", bullets: [5, 1, 3, 0] },
      { org: "Coca-Cola", bullets: [3] },
      { org: "Bear Cognition", bullets: [0, 1, 2, 4] },
      { org: "University of Central Florida", role: "Postdoctoral", bullets: [0, 3] },
      { org: "University of Central Florida", role: "Graduate Research", bullets: [3, 0] },
    ],
    projects: ["Loan Reporting Engine & Data Engineering", "Automation for Messy Real-World Data", "Prefect Workflow Ecosystem"],
  },
];

// A pick that no longer matches anything (a role renamed, a bullet removed) is left out rather than
// shown blank, so an edit to the experience list cannot leave a hole in a resume.
function build(version: Version) {
  const roles = version.roles.flatMap((pick) => {
    const job = experience.find((entry) => entry.org.startsWith(pick.org) && entry.role.startsWith(pick.role ?? ""));
    if (!job) return [];
    const bullets = pick.bullets.map((index) => job.bullets[index]).filter(Boolean);
    return [{ role: job.role, org: job.org, location: job.location, date: job.date, bullets }];
  });
  const chosen = version.projects.flatMap((title) => {
    const project = projects.find((entry) => entry.title === title);
    return project ? [{ title: project.title, result: project.result, link: project.link }] : [];
  });
  return {
    slug: version.slug,
    box: version.box,
    title: version.title,
    targets: version.targets,
    summary: version.summary,
    skills: version.skills,
    roles,
    projects: chosen,
  };
}

export type Resume = ReturnType<typeof build>;

export const resumes: Resume[] = VERSIONS.map(build);

// The top and bottom of the page are the same in every version.
export const resumeHeader = {
  name: siteMeta.fullName,
  contact: [
    { label: siteMeta.location },
    { label: siteMeta.email, href: `mailto:${siteMeta.email}` },
    { label: siteMeta.linkedin.replace("https://www.", ""), href: siteMeta.linkedin },
    { label: siteMeta.github.replace("https://", ""), href: siteMeta.github },
  ],
  education: education.map((entry) => ({
    line: `${entry.degree}${entry.field ? ` (${entry.field})` : ""}, ${entry.institution}, ${entry.date}`,
  })),
  publications: "8 peer-reviewed publications",
};
