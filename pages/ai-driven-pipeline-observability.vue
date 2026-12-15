<template>
  <div class="case-study">
    <section class="section hero">
      <div class="container">
        <div class="page-header">
          <BackButton to="/projects" label="All projects" />
        </div>
        <h1 class="h1">AI-Driven Pipeline Observability</h1>
        <p class="section__desc project-lead">
          I built a monitoring system that converts workflow logs and warning signals into daily diagnostics so operators can see risk, missing data, and likely failure patterns without digging through raw logs.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Why This System Exists</h2>
        <p class="section__desc proj-desc">
          Traditional monitoring systems surface failures but do not explain them. Engineers are left parsing logs manually, correlating warnings across services, and determining whether missing data represents a true failure or a recoverable condition.
        </p>
        <p class="section__desc proj-desc">
          As pipeline complexity grows, operational awareness becomes the bottleneck rather than computation.
        </p>
        <p class="section__desc proj-desc">
          This system exists to convert raw operational telemetry into actionable understanding, reducing cognitive load and enabling faster decision-making.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Goal</h2>
        <p class="section__desc proj-desc">
          Transform workflow logs and warning signals into structured operational intelligence that identifies risk, summarizes failures, and highlights potential downstream data impact automatically.
        </p>
        <p class="section__desc proj-desc">
          The objective is to move from monitoring systems to diagnostic systems.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">System Overview</h2>
        <p class="section__desc proj-desc">
          Prefect workflows continuously collect runtime logs, warnings, and execution metadata across production pipelines. A scheduled analysis flow aggregates these signals and submits structured context to an LLM.
        </p>
        <p class="section__desc proj-desc">
          The LLM evaluates:
        </p>
        <ul class="capability-list">
          <li>Warning patterns</li>
          <li>Skipped or delayed data</li>
          <li>Abnormal execution behavior</li>
          <li>Potential business impact</li>
        </ul>
        <p class="section__desc proj-desc">
          The system generates daily operational summaries and sends automated reports outlining detected risks, likely causes, and recommended follow-up actions.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Architecture Concept</h2>
        <ArchFlow>Pipeline Runs → Log & Warning Aggregation → Context Structuring Layer → LLM Analysis → Diagnostic Summaries → Automated Reporting</ArchFlow>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Engineering Tradeoffs</h2>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Signal richness vs noise</h3>
          <p class="section__desc proj-desc">Too many logs overwhelm analysis; aggregation requires intelligent filtering.</p>
        </div>
        <div class="tradeoff-block">
          <h3 class="capability-heading">LLM reasoning vs deterministic alerts</h3>
          <p class="section__desc proj-desc">AI improves interpretation but must remain advisory rather than authoritative.</p>
        </div>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Automation vs operator trust</h3>
          <p class="section__desc proj-desc">Outputs emphasize explanations to maintain human confidence in decisions.</p>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Key Capabilities</h2>
        <ul class="capability-list">
          <li>Aggregate warnings across distributed workflows</li>
          <li>Detect potential missed or incomplete data processing</li>
          <li>Produce human-readable operational summaries</li>
          <li>Identify recurring failure patterns</li>
          <li>Reduce manual log investigation</li>
          <li>Improve visibility into system health over time</li>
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
  title: "AI-Driven Pipeline Observability — Dave Austin",
  description: "Transforms workflow logs into structured operational intelligence through LLM analysis.",
});

const technologies = [
  "Prefect",
  "Python",
  "Structured Logging",
  "OpenAI API",
  "MCP Integration",
  "Email Automation",
  "Event Scheduling",
];
</script>
