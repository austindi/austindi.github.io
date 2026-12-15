<template>
  <div class="case-study">
    <section class="section hero">
      <div class="container">
        <div class="page-header">
          <BackButton to="/projects" label="All projects" />
        </div>
        <h1 class="h1">Loan Reporting Engine &amp; Data Engineering</h1>
        <p class="section__desc project-lead">
          I support the reporting engine that produces the company's daily and monthly loan servicing, funding and investor reports, and I build the data pipelines and queries behind them.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">The Reporting Engine</h2>
        <p class="section__desc proj-desc">About 140 active reports run on a schedule. Roughly half read the loan servicing system's SQL Server database directly; the rest read Snowflake, which is replicated from the servicing system about every 15 minutes. Each report is delivered as a CSV to SFTP, email, S3 or Slack.</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Architecture</h2>
        <ArchFlow>Scheduler (runs every minute, claims due schedules) → Queue → Container worker launches a runner per report → Report SQL on SQL Server or Snowflake → CSV to every destination</ArchFlow>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">What I Did</h2>
        <ul class="capability-list">
          <li>Investigated daily payment reports that arrived empty. I traced the chain from schedule to queue to runner to delivery and used audit logs and warehouse data to find the root cause: a gap of about 32 hours in replication from the servicing system to Snowflake. I then reran the affected reports.</li>
          <li>Built a complete catalog of every active report: its data source, schedule, parameters, destinations and SQL, plus a documented procedure for rerunning a single report.</li>
          <li>Recovered the source of Snowflake procedures hidden from every role but their owner by reconstructing them from query history, and recorded whether each recovered version matches the live one.</li>
          <li>Ported a 491-line SQL Server stored procedure to a read-only query that runs in about 10 seconds instead of 217–250, then moved it to Snowflake.</li>
          <li>Built a Prefect flow that calculates dealer ACH fees from tiered pricing rules and shares the resulting file with the operations team in Slack.</li>
        </ul>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Engineering Tradeoffs</h2>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Live source vs replicated warehouse</h3>
          <p class="section__desc proj-desc">SQL Server reports see live data but load the servicing database; Snowflake reports offload that work but are only as fresh as the last replication, which is what turned a replication gap into empty reports.</p>
        </div>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Relative dates in parameters</h3>
          <p class="section__desc proj-desc">Resolving "today" at run time keeps schedules simple, but it means a manual rerun can only reproduce today's file, which shapes how incidents have to be handled.</p>
        </div>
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
  title: "Loan Reporting Engine & Data Engineering — Dave Austin",
  description: "Operating and documenting a scheduled reporting engine of about 140 loan servicing reports, and the data engineering behind them.",
});

const technologies = [
  "SQL Server",
  "Snowflake",
  "Fivetran",
  "SQL",
  "Python",
  "Prefect",
  "AWS Lambda",
  "AWS SQS",
  "AWS ECS",
  "AWS CloudTrail",
  "SFTP",
  "Terraform",
];
</script>
