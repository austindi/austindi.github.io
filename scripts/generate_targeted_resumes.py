from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt


ROOT = Path(__file__).resolve().parents[1]
OUTPUT_DIR = ROOT / "public" / "resumes"


@dataclass
class Role:
    title: str
    company: str
    location: str
    date: str
    bullets: list[str]


@dataclass
class ResumeVariant:
    slug: str
    title: str
    summary: str
    target_roles: str
    skills: list[tuple[str, str]]
    roles: list[Role]
    projects: list[str]


CONTACT_LINE = (
    "Charleston, SC  |  austindi1133@gmail.com  |  "
    "linkedin.com/in/dave-austin-ph-d-616865a9  |  github.com/austindi"
)

EDUCATION_LINE = (
    "Ph.D. in Physics (Computational Materials Science), University of Central Florida, 2024  |  "
    "B.S. in Physics, College of Charleston, 2018  |  8 peer-reviewed publications"
)


COMMON_ROLE_1 = Role(
    title="Data Engineer / Software Engineer",
    company="Bear Cognition",
    location="Charleston, SC",
    date="March 2025 – Present",
    bullets=[
        "Own and architect the company data platform across ingestion, modeling, and transformation workflows supporting analytics, logistics, marketing, and reporting.",
        "Serve as primary technical owner of the Snowflake environment, establishing schema design, governance, and reliability patterns across batch, scheduled, and event-driven systems.",
        "Build AI-assisted monitoring and recovery workflows that analyze Prefect failures, surface diagnostic context, and reduce manual investigation of delayed or incomplete processing.",
        "Standardize workflow operations through retry logic, scheduling strategy, secret management, and internal tooling; also contribute backend and API improvements in a Nuxt + TypeScript application.",
    ],
)

COMMON_ROLE_2 = Role(
    title="Postdoctoral Scholar / Graduate Research Assistant — Scientific Computing & Data Systems",
    company="University of Central Florida",
    location="Orlando, FL",
    date="August 2018 – March 2025",
    bullets=[
        "Designed orchestration and recovery systems for DFT workloads across Stampede2/3, Perlmutter, and Anvil, managing dozens of concurrent long-running jobs with validation, timeout detection, and automated restarts.",
        "Built pipelines that transformed GB–TB simulation outputs into structured datasets and reproducible analysis artifacts used for modeling, visualization, and 8 peer-reviewed publications.",
        "Developed physics-informed validation, automated notifications, and experiment-tracking workflows that reduced manual monitoring and saved days of compute time per project.",
        "Mentored researchers on SLURM scheduling, workflow automation, and reproducible data practices for large-scale computational studies.",
    ],
)

VARIANTS = [
    ResumeVariant(
        slug="Dave_Austin_Software_Engineer_Resume",
        title="Software Engineer",
        target_roles="Target roles: Software Engineer, Backend Engineer, Backend Platform Engineer, Enterprise Software Engineer",
        summary=(
            "Software engineer specializing in reliable systems for complex, failure-prone environments. "
            "Experience designing production data and workflow platforms, cloud-integrated backend systems, and distributed compute pipelines across industry and HPC research. "
            "Applies first-principles reasoning, observability, and recovery-oriented design to systems that need to work beyond the demo."
        ),
        skills=[
            ("Backend Engineering", "Python, TypeScript, SQL, APIs, service integration, backend debugging"),
            ("Systems & Reliability", "distributed workflows, testing mindset, observability, retries, recovery design, CI/CD"),
            ("Data & Platforms", "Snowflake, PostgreSQL, Prefect, data modeling, Parquet, batch and event-driven pipelines"),
            ("Infrastructure", "AWS, Docker, Linux, SLURM, secure remote execution"),
            ("AI-Assisted Systems", "OpenAI API, LangChain, LLM-assisted diagnostics, RAG concepts"),
        ],
        roles=[
            COMMON_ROLE_1,
            COMMON_ROLE_2,
        ],
        projects=[
            "Prefect Workflow Ecosystem — standardized pipeline scaffolding, CI/CD, secret handling, monitoring, and retry behavior so new workflows inherit reliable operational defaults.",
            "Agentic Repair & Pipeline Recovery — translates runtime telemetry into structured diagnostic context and recovery recommendations for pipeline operators.",
        ],
    ),
    ResumeVariant(
        slug="Dave_Austin_AI_Infrastructure_Resume",
        title="AI Infrastructure Engineer",
        target_roles="Target roles: AI Engineer, LLM Engineer, Generative AI Engineer, Agent Engineer, ML Infrastructure Engineer",
        summary=(
            "Software engineer focused on AI-assisted operational systems, workflow orchestration, and reliable infrastructure around LLM-powered tooling. "
            "Builds systems that connect models to production workflows through structured context, observability, and human-trustworthy recovery paths. "
            "Combines scientific rigor with cloud, data, and automation experience to ship AI systems that are useful in real operating environments."
        ),
        skills=[
            ("AI Infrastructure", "OpenAI API, LangChain, LLM workflows, agentic automation, RAG concepts, diagnostic summarization"),
            ("Workflow Systems", "Prefect, orchestration, retries, scheduling, failure analysis, internal tooling"),
            ("Backend & Data", "Python, TypeScript, SQL, APIs, Snowflake, PostgreSQL, structured logging"),
            ("Infrastructure", "AWS, Docker, Linux, CI/CD, distributed compute workflows"),
            ("Engineering Foundations", "reliability, validation, reproducibility, observability, human-in-the-loop system design"),
        ],
        roles=[
            Role(
                title=COMMON_ROLE_1.title,
                company=COMMON_ROLE_1.company,
                location=COMMON_ROLE_1.location,
                date=COMMON_ROLE_1.date,
                bullets=[
                    "Designed intelligent data and workflow systems integrating APIs, orchestration, and analytics infrastructure to support business operations.",
                    "Built LLM-assisted monitoring systems that analyze Prefect logs, summarize operational risk, and generate recovery recommendations for delayed or failed workflows.",
                    "Created internal CLI and automation patterns for workflow scaffolding, CI/CD, secrets, and consistent deployment behavior across pipelines.",
                    "Implemented automated ticketing, runtime tracking, and normalization logic that turned inconsistent partner data into reliable production datasets.",
                ],
            ),
            Role(
                title=COMMON_ROLE_2.title,
                company=COMMON_ROLE_2.company,
                location=COMMON_ROLE_2.location,
                date=COMMON_ROLE_2.date,
                bullets=[
                    "Built reusable pipelines that converted quantum simulation outputs into structured datasets for modeling, visualization, and reproducible analysis.",
                    "Designed monitoring, validation, and recovery workflows for long-running distributed simulations where incomplete or non-converged runs required physics-informed checks.",
                    "Used large-scale computational workflows to bridge raw system telemetry with interpretable outputs, a pattern directly transferable to AI-assisted operational systems.",
                ],
            ),
        ],
        projects=[
            "Agentic Repair & Pipeline Recovery — converts workflow telemetry into structured failure context and recovery recommendations rather than leaving operators to interpret raw logs manually.",
            "AI-Driven Pipeline Observability — aggregates warnings and execution metadata, then uses LLM assistance to generate daily diagnostics around missing data and operational risk.",
        ],
    ),
    ResumeVariant(
        slug="Dave_Austin_Platform_Infrastructure_Resume",
        title="Platform / Infrastructure Engineer",
        target_roles="Target roles: Platform Engineer, Infrastructure Engineer, Cloud Engineer, Systems Engineer, Site Reliability Engineer",
        summary=(
            "Software engineer building reliable infrastructure for distributed workflows, production data systems, and long-running compute workloads. "
            "Experience spans AWS-connected services, orchestration platforms, Linux-based automation, observability, and recovery design across cloud and HPC environments. "
            "Approaches infrastructure as an operating system for engineering teams: standardized, observable, and resilient under failure."
        ),
        skills=[
            ("Systems & Infrastructure", "AWS, Linux, Docker, CI/CD, secure remote execution, distributed systems"),
            ("Reliability & Operations", "observability, retries, scheduling, recovery design, secret management, workflow monitoring"),
            ("Orchestration", "Prefect, SLURM, batch systems, event-driven workflows, automation tooling"),
            ("Backend & Platforms", "Python, TypeScript, SQL, APIs, service integration, Snowflake administration"),
            ("Engineering Foundations", "system design, maintainability, validation, reproducibility, failure analysis"),
        ],
        roles=[
            Role(
                title=COMMON_ROLE_1.title,
                company=COMMON_ROLE_1.company,
                location=COMMON_ROLE_1.location,
                date=COMMON_ROLE_1.date,
                bullets=[
                    "Architect and operate production workflow infrastructure across batch, scheduled, and event-driven systems supporting core business operations.",
                    "Established reliability patterns spanning retries, scheduling, secret management, monitoring, and failure visibility for data workflows and orchestration services.",
                    "Administer the Snowflake platform and surrounding cloud integrations as production infrastructure with attention to governance, performance, and maintainability.",
                    "Built operational automation and backend tooling that reduced manual intervention across ingestion, monitoring, and recovery workflows.",
                ],
            ),
            Role(
                title=COMMON_ROLE_2.title,
                company=COMMON_ROLE_2.company,
                location=COMMON_ROLE_2.location,
                date=COMMON_ROLE_2.date,
                bullets=[
                    "Designed orchestration and recovery systems across national supercomputers, coordinating submission, monitoring, restart, and data movement for long-running distributed workloads.",
                    "Reduced compute waste through validation logic, automated notifications, selective artifact transfer, and reproducible metadata tracking.",
                    "Optimized the operational behavior of research infrastructure so large experiments could run with less manual supervision and higher reliability.",
                ],
            ),
        ],
        projects=[
            "Prefect Workflow Ecosystem — internal platform layer that standardizes deployment, monitoring, testing, and secret handling for new workflows.",
            "HPC Orchestration Pipelines — automated job submission, validation, recovery, and structured output collection for large simulation workloads across distributed supercomputers.",
        ],
    ),
    ResumeVariant(
        slug="Dave_Austin_Data_Engineer_Resume",
        title="Data Engineer",
        target_roles="Target roles: Data Engineer, Analytics Engineer, Data Platform Engineer, Data Infrastructure Engineer",
        summary=(
            "Data engineer building reliable platforms for ingestion, transformation, orchestration, and analytics-ready data. "
            "Experience spans Snowflake ownership, pipeline design, semi-structured data normalization, and automated monitoring across production and research environments. "
            "Brings distributed-systems rigor to data engineering by designing workflows that are reproducible, observable, and resilient to messy real-world inputs."
        ),
        skills=[
            ("Data Platforms", "Snowflake, PostgreSQL, Parquet, JSON, schema design, governance foundations"),
            ("Pipelines & Orchestration", "Python, SQL, Prefect, ETL/ELT, batch and event-driven systems, data quality"),
            ("Cloud & Infrastructure", "AWS, Docker, Linux, CI/CD, secure data transfer"),
            ("Automation", "normalization logic, validation workflows, operational monitoring, retry and scheduling patterns"),
            ("AI-Assisted Operations", "OpenAI API, LangChain, workflow diagnostics, agentic automation"),
        ],
        roles=[
            Role(
                title=COMMON_ROLE_1.title,
                company=COMMON_ROLE_1.company,
                location=COMMON_ROLE_1.location,
                date=COMMON_ROLE_1.date,
                bullets=[
                    "Own and architect the company data platform across ingestion, modeling, and transformation workflows supporting analytics, logistics, marketing, and reporting teams.",
                    "Serve as primary technical owner of the Snowflake environment, establishing scalable data organization, schema design practices, and production reliability patterns.",
                    "Engineered normalization and validation logic that transformed inconsistent partner inputs into production-ready data models for downstream reporting and decision support.",
                    "Built monitoring, retry, and scheduling patterns that improved visibility into delayed or incomplete processing across Prefect-managed workflows.",
                ],
            ),
            Role(
                title=COMMON_ROLE_2.title,
                company=COMMON_ROLE_2.company,
                location=COMMON_ROLE_2.location,
                date=COMMON_ROLE_2.date,
                bullets=[
                    "Developed ingestion pipelines that parsed GB–TB simulation outputs into structured datasets used for reproducible analysis and publication.",
                    "Built orchestration, validation, and recovery tooling that made large-scale computational data generation more reliable and less manual.",
                    "Automated secure movement of large artifacts across HPC and local environments while preserving traceability across experiment configurations.",
                ],
            ),
        ],
        projects=[
            "Automation for Messy Real-World Data — normalization and validation workflows that convert semi-structured partner inputs into trusted production datasets.",
            "Prefect Workflow Ecosystem — repeatable orchestration framework for pipeline creation, deployment, monitoring, and recovery.",
        ],
    ),
]


def set_run_font(run, name: str, size_pt: float, bold: bool = False, italic: bool = False) -> None:
    run.font.name = name
    run.font.size = Pt(size_pt)
    run.font.bold = bold
    run.font.italic = italic
    rfonts = run._element.rPr.rFonts
    rfonts.set(qn("w:ascii"), name)
    rfonts.set(qn("w:hAnsi"), name)


def set_paragraph_spacing(paragraph, before=0, after=0, line=1.0) -> None:
    fmt = paragraph.paragraph_format
    fmt.space_before = Pt(before)
    fmt.space_after = Pt(after)
    fmt.line_spacing_rule = WD_LINE_SPACING.MULTIPLE
    fmt.line_spacing = line


def add_section_heading(doc: Document, text: str) -> None:
    p = doc.add_paragraph()
    set_paragraph_spacing(p, before=5, after=2, line=1.0)
    run = p.add_run(text.upper())
    set_run_font(run, "Arial", 9.5, bold=True)
    p.paragraph_format.keep_with_next = True
    pPr = p._element.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "6")
    bottom.set(qn("w:space"), "1")
    bottom.set(qn("w:color"), "7F7F7F")
    pBdr.append(bottom)
    pPr.append(pBdr)


def add_body_paragraph(doc: Document, text: str, *, size=9.4, bold_prefix: str | None = None) -> None:
    p = doc.add_paragraph()
    set_paragraph_spacing(p, before=0, after=1.5, line=1.02)
    if bold_prefix and text.startswith(bold_prefix):
        prefix = p.add_run(bold_prefix)
        set_run_font(prefix, "Arial", size, bold=True)
        rest = p.add_run(text[len(bold_prefix):])
        set_run_font(rest, "Arial", size)
    else:
        run = p.add_run(text)
        set_run_font(run, "Arial", size)


def add_bullet(doc: Document, text: str) -> None:
    p = doc.add_paragraph(style="List Bullet")
    set_paragraph_spacing(p, before=0, after=0.5, line=1.0)
    p.paragraph_format.left_indent = Inches(0.18)
    p.paragraph_format.first_line_indent = Inches(-0.12)
    run = p.add_run(text)
    set_run_font(run, "Arial", 9.05)


def add_role(doc: Document, role: Role) -> None:
    p = doc.add_paragraph()
    set_paragraph_spacing(p, before=2, after=0, line=1.0)
    p.paragraph_format.keep_with_next = True

    left = p.add_run(f"{role.title} — {role.company}")
    set_run_font(left, "Arial", 9.5, bold=True)
    mid = p.add_run(f"  |  {role.location}  |  ")
    set_run_font(mid, "Arial", 9.2)
    right = p.add_run(role.date)
    set_run_font(right, "Arial", 9.2, italic=True)

    for bullet in role.bullets:
        add_bullet(doc, bullet)


def build_resume(variant: ResumeVariant) -> Path:
    doc = Document()
    section = doc.sections[0]
    section.top_margin = Inches(0.5)
    section.bottom_margin = Inches(0.5)
    section.left_margin = Inches(0.55)
    section.right_margin = Inches(0.55)
    section.header_distance = Inches(0.2)
    section.footer_distance = Inches(0.2)
    section.start_type = WD_SECTION.CONTINUOUS

    styles = doc.styles
    styles["Normal"].font.name = "Arial"
    styles["Normal"].font.size = Pt(9.4)
    styles["List Bullet"].font.name = "Arial"
    styles["List Bullet"].font.size = Pt(9.05)

    title = doc.add_paragraph()
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_paragraph_spacing(title, before=0, after=1, line=1.0)
    run = title.add_run("Dave Austin, Ph.D.")
    set_run_font(run, "Arial", 18, bold=True)

    subtitle = doc.add_paragraph()
    subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_paragraph_spacing(subtitle, before=0, after=0.5, line=1.0)
    run = subtitle.add_run(variant.title)
    set_run_font(run, "Arial", 10.5, bold=True)

    contact = doc.add_paragraph()
    contact.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_paragraph_spacing(contact, before=0, after=3, line=1.0)
    run = contact.add_run(CONTACT_LINE)
    set_run_font(run, "Arial", 8.9)

    targets = doc.add_paragraph()
    targets.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_paragraph_spacing(targets, before=0, after=4, line=1.0)
    run = targets.add_run(variant.target_roles)
    set_run_font(run, "Arial", 8.8, italic=True)

    add_section_heading(doc, "Summary")
    add_body_paragraph(doc, variant.summary, size=9.25)

    add_section_heading(doc, "Core Skills")
    for label, items in variant.skills:
        add_body_paragraph(doc, f"{label}: {items}", size=9.0, bold_prefix=f"{label}:")

    add_section_heading(doc, "Experience")
    for role in variant.roles:
        add_role(doc, role)

    add_section_heading(doc, "Selected Projects")
    for project in variant.projects:
        add_bullet(doc, project)

    add_section_heading(doc, "Education")
    add_body_paragraph(doc, EDUCATION_LINE, size=8.95)

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    out_path = OUTPUT_DIR / f"{variant.slug}.docx"
    doc.save(out_path)
    return out_path


def main() -> None:
    for variant in VARIANTS:
        build_resume(variant)


if __name__ == "__main__":
    main()
