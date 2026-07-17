<template>
  <div>
    <section class="section hero">
      <div class="container">
        <div class="page-header">
          <BackButton />
        </div>
        <h1 class="h1">Agentic Repair & Pipeline Recovery</h1>
        <span class="project-status">In progress</span>
        <p class="section__desc project-lead">
          I built an AI-assisted recovery layer that turns workflow telemetry into diagnostic context and actionable recovery guidance instead of leaving operators to interpret raw failures manually.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Why This System Exists</h2>
        <p class="section__desc proj-desc">
          Production data pipelines fail constantly — not because of code bugs, but because real-world systems are unstable:
        </p>
        <ul class="capability-list">
          <li>APIs change silently</li>
          <li>Upstream vendors send malformed data</li>
          <li>Schemas drift</li>
          <li>Jobs timeout under load</li>
          <li>External dependencies degrade unpredictably</li>
        </ul>
        <p class="section__desc proj-desc">
          Traditional monitoring only reports failures. Engineers must manually inspect logs, reconstruct context, and determine recovery actions — creating operational bottlenecks and long recovery times.
        </p>
        <p class="section__desc proj-desc">
          This system exists to move from alerting → understanding → assisted recovery.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Goal</h2>
        <p class="section__desc proj-desc">
          Create an intelligent operational layer that interprets pipeline failures, analyzes execution context, and proposes corrective recovery actions to reduce downtime and manual debugging effort.
        </p>
        <p class="section__desc proj-desc">
          The objective is not full autonomy, but human-accelerated incident resolution.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">System Overview</h2>
        <p class="section__desc proj-desc">
          The system consumes structured Prefect execution logs, runtime metadata, and failure traces. When workflows fail, contextual signals — task state, error messages, upstream dependencies, and execution history — are aggregated into diagnostic payloads.
        </p>
        <p class="section__desc proj-desc">
          These payloads are exposed as tools inside an MCP-enabled LLM agent. The LLM analyzes failure patterns and produces structured recovery recommendations such as:
        </p>
        <ul class="capability-list">
          <li>Retry strategies</li>
          <li>Missing data detection</li>
          <li>Configuration fixes</li>
          <li>Pipeline reruns with adjusted parameters</li>
        </ul>
        <p class="section__desc proj-desc">
          Outputs are converted into actionable signals consumable by operators or automation workflows.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Architecture Concept</h2>
        <div class="arch-flow">
          Prefect Runtime Events → Structured Logging Layer → Failure Context Builder → MCP Tool Interface → LLM Diagnostic Agent → Recovery Recommendations
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Engineering Tradeoffs</h2>
        <div class="tradeoff-block">
          <h3 class="capability-heading">AI reasoning vs deterministic rules</h3>
          <p class="section__desc proj-desc">LLM interpretation handles unknown failure modes but introduces probabilistic outputs.</p>
        </div>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Automation vs operator trust</h3>
          <p class="section__desc proj-desc">Recommendations assist humans rather than executing blindly to maintain safety.</p>
        </div>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Context richness vs system overhead</h3>
          <p class="section__desc proj-desc">Capturing detailed runtime signals improves diagnosis but increases logging complexity.</p>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Key Capabilities</h2>
        <ul class="capability-list">
          <li>Detect pipeline failures automatically</li>
          <li>Aggregate execution context into diagnostic summaries</li>
          <li>Interpret logs using LLM reasoning</li>
          <li>Generate structured recovery suggestions</li>
          <li>Reduce mean time to resolution (MTTR)</li>
          <li>Enable future self-healing workflows</li>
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
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  title: "Agentic Repair & Pipeline Recovery — Dave Austin",
  description: "Automated reliability system for pipeline failure detection, diagnosis, and recovery through AI-assisted operations and MCP.",
});

const technologies = [
  "Prefect",
  "Python",
  "OpenAI API",
  "MCP",
  "Structured Logging",
  "Event-Driven Workflows",
];
</script>

<style scoped>
.section {
  padding: 26px 0;
}

.section.hero {
  padding-top: 44px;
  padding-bottom: 30px;
}

.page-header {
  margin-bottom: 20px;
}

.section__title {
  margin: 0 0 14px;
}

.project-lead {
  max-width: 68ch;
  margin-top: 12px;
}

.project-status {
  display: inline-block;
  font-size: 0.65rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--accent-strong);
  background: color-mix(in srgb, var(--accent) 22%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent) 45%, transparent);
  padding: 4px 8px;
  border-radius: 6px;
  margin-top: 8px;
}

.proj-desc {
  max-width: 72ch;
  line-height: 1.65;
  margin: 0;
}

.tech-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 8px;
}

.badge {
  display: inline-block;
  font-size: 0.85rem;
  padding: 6px 12px;
  background: color-mix(in lab, var(--accent) 12%, transparent);
  border: 1px solid color-mix(in lab, var(--accent) 25%, transparent);
  border-radius: 8px;
  color: var(--text);
  font-weight: 500;
}

.tradeoff-block {
  margin-top: 18px;
}

.capability-heading {
  font-size: 1.05rem;
  font-weight: 600;
  margin: 0 0 10px;
  color: var(--text);
}

.capability-list {
  max-width: 72ch;
  line-height: 1.65;
  margin: 8px 0 0;
  padding-left: 1.5em;
}

.capability-list li {
  margin-bottom: 8px;
}

.capability-list li:last-child {
  margin-bottom: 0;
}

.arch-flow {
  max-width: 72ch;
  font-size: 0.95rem;
  line-height: 1.6;
  color: var(--muted);
  margin-top: 8px;
  padding: 16px;
  background: var(--hover-bg);
  border: 1px solid var(--border);
  border-radius: 10px;
}
</style>
