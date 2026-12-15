<template>
  <div class="case-study">
    <section class="section hero">
      <div class="container">
        <div class="page-header">
          <BackButton to="/projects" label="All projects" />
        </div>
        <h1 class="h1">Automation for Messy Real-World Data</h1>
        <p class="section__desc project-lead">
          I built ingestion and normalization pipelines that turn inconsistent APIs, spreadsheets, and logistics feeds into trustworthy production data for reporting and downstream automation.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Why This System Exists</h2>
        <p class="section__desc proj-desc">
          Most real operational data is not clean, stable, or well-defined. Vendor feeds change formats, APIs return incomplete records, spreadsheets contain hidden assumptions, and schemas evolve without notice.
        </p>
        <p class="section__desc proj-desc">
          Traditional pipelines assume structured inputs. Real businesses operate on inconsistent data sources that break deterministic systems.
        </p>
        <p class="section__desc proj-desc">
          This platform exists to transform unreliable inputs into trustworthy, analytics-ready datasets without constant manual intervention.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Goal</h2>
        <p class="section__desc proj-desc">
          Build resilient ingestion and validation infrastructure capable of continuously normalizing inconsistent operational data while preserving correctness, traceability, and long-term maintainability.
        </p>
        <p class="section__desc proj-desc">
          The objective is reliability under uncertainty, not perfect upstream data.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">System Overview</h2>
        <p class="section__desc proj-desc">
          The system ingests data from APIs, logistics platforms, spreadsheets, and third-party integrations. Incoming data passes through layered validation and normalization stages that:
        </p>
        <ul class="capability-list">
          <li>Detect schema drift</li>
          <li>Validate required business constraints</li>
          <li>Standardize naming and structure</li>
          <li>Flag ambiguous or incomplete records</li>
        </ul>
        <p class="section__desc proj-desc">
          LLM-assisted normalization is used selectively where deterministic rules fail — particularly for semi-structured or human-generated inputs.
        </p>
        <p class="section__desc proj-desc">
          Processed data is stored in Snowflake as standardized models supporting reporting, analytics, and downstream automation.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Architecture Concept</h2>
        <ArchFlow>External Sources (APIs, files, vendors) → Ingestion Pipelines → Validation & Schema Detection → Normalization Layer → Structured Data Models → Analytics & Reporting Systems</ArchFlow>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Engineering Tradeoffs</h2>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Strict validation vs ingestion continuity</h3>
          <p class="section__desc proj-desc">Rejecting bad data protects quality but risks blocking operations.</p>
        </div>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Rule-based logic vs adaptive interpretation</h3>
          <p class="section__desc proj-desc">LLM assistance improves flexibility but requires guardrails.</p>
        </div>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Early normalization vs downstream flexibility</h3>
          <p class="section__desc proj-desc">Standardizing early simplifies analytics but increases pipeline complexity.</p>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Key Capabilities</h2>
        <ul class="capability-list">
          <li>Handle schema drift and inconsistent vendor formats</li>
          <li>Normalize semi-structured operational inputs</li>
          <li>Validate business-critical fields automatically</li>
          <li>Detect missing or ambiguous data conditions</li>
          <li>Maintain analytics-ready datasets despite unstable upstream systems</li>
          <li>Enable scalable ingestion without manual cleanup</li>
        </ul>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Technologies</h2>
        <div class="tech-list">
          <span v-for="t in technologies" :key="t" class="badge">{{ t }}</span>
        </div>
      </div>
    </section>
    <CaseStudyNav />
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  title: "Automation for Messy Real-World Data — Dave Austin",
  description: "Resilient data ingestion and normalization for inconsistent operational data sources.",
});

const technologies = [
  "Python",
  "Pandas/Polars",
  "Snowflake",
  "SQL",
  "REST APIs",
  "AWS S3",
  "Prefect Monitoring",
  "OpenAI API (LLM-assisted normalization)",
  "Parquet",
];
</script>
