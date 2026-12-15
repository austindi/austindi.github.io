<template>
  <div class="case-study">
    <section class="section hero">
      <div class="container">
        <div class="page-header">
          <BackButton to="/projects" label="All projects" />
        </div>
        <h1 class="h1">Applicant Remarketing System</h1>
        <span class="project-status">In production</span>
        <p class="section__desc project-lead">
          I built and operate the end-to-end system that brings back approved loan applicants who never signed: scheduled flows that re-offer them by email, a customer-facing app that verifies who they are and takes them through signing, and an admin console the business uses to run it.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Why This System Exists</h2>
        <p class="section__desc proj-desc">Some applicants are approved for a loan and then never sign the contract. Each one is a customer the company already paid to acquire and already decided to lend to. Nothing followed up with them, so that approved volume was simply lost.</p>
        <p class="section__desc proj-desc">This system gives those applicants a second, self-service path: a fresh offer by email, a link that proves who they are, and a contract they can sign without calling anyone.</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">System Overview</h2>
        <p class="section__desc proj-desc">Every part works from one shared ledger of the emails sent.</p>
        <ul class="capability-list">
          <li><strong>Offer flow.</strong> A Prefect flow takes a set of unsigned applications, reprices each one into a current offer, creates an encrypted offer link for the applicant and sends the email.</li>
          <li><strong>Reminder flow.</strong> A daily Prefect flow reads the ledger to decide who is due a reminder, then checks each application again before sending. If the applicant has signed in the meantime, or the application is no longer eligible, nothing goes out.</li>
          <li><strong>Offer app.</strong> A Nuxt app behind the emailed link. The applicant confirms an address, enters a one-time code sent by text, reviews the offer and signs the contract in an embedded signing session.</li>
          <li><strong>Admin console.</strong> Operators set how often reminders go out and how many emails one person can get, stop or resume reminders for an individual, send one immediately, and read the email log.</li>
          <li><strong>Email test.</strong> Three versions of the offer email run side by side. Each person is assigned one version on their first email and keeps it for every reminder, and the console compares the outcomes.</li>
        </ul>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Architecture</h2>
        <ArchFlow>
          Unsigned approved applications → Offer flow (reprice, create encrypted link) → Offer email → Offer app (address check, one-time code) → Offer review → Embedded e-signing → Signed loan
        </ArchFlow>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Identity and Security</h2>
        <ul class="capability-list">
          <li>The offer link carries an encrypted payload, so the link identifies the application without exposing anything readable.</li>
          <li>Opening the link is not enough. The applicant must pass an address challenge and a one-time code sent to the phone on file before any offer detail is shown.</li>
          <li>One-time codes expire after five minutes and are stored only as keyed hashes.</li>
          <li>The app holds no cloud credentials of its own. Secrets are loaded when the container starts, and the container refuses to start if any of them cannot be read.</li>
          <li>The app runs in private subnets behind a load balancer, with separate development and production environments.</li>
        </ul>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Results</h2>
        <ul class="capability-list">
          <li>In production, sending offers and daily reminders to real applicants.</li>
          <li>The test suite grew from 73 to 427 tests as the system took on more of the lending flow.</li>
          <li>Deployed with Terraform across three AWS accounts, each owning the state for its own resources.</li>
          <li>Operators change the reminder cadence, stop a person or compare email versions from the console, with no code change or redeploy.</li>
        </ul>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Engineering Tradeoffs</h2>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Work out who is due on every run</h3>
          <p class="section__desc proj-desc">The reminder flow derives each person's next email from the ledger each morning instead of trusting a date stored at send time. It costs a heavier query, but a change to the cadence applies to everyone the next day.</p>
        </div>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Refuse to send over sending something wrong</h3>
          <p class="section__desc proj-desc">Every application is re-checked right before its email. If it has been signed, is no longer eligible, or the original merchant's name cannot be recovered, the send is skipped. A missed reminder is cheaper than a wrong one to a borrower.</p>
        </div>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Stop the run when the ledger cannot be written</h3>
          <p class="section__desc proj-desc">A failure on one application is isolated and the run continues. A failed ledger write halts everything, because an unrecorded send would be repeated the next day.</p>
        </div>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Plain functions over orchestrated tasks</h3>
          <p class="section__desc proj-desc">Running each per-reminder step as its own Prefect task created about eight task runs per reminder and overloaded the orchestration server at send time. Only once-per-run steps are tasks now, trading some per-step visibility for a run that finishes.</p>
        </div>
        <div class="tradeoff-block">
          <h3 class="capability-heading">One state per AWS account</h3>
          <p class="section__desc proj-desc">Cross-account access is defined in the account that grants it. That means more Terraform stacks to apply, but whoever owns an account can always revoke a grant without needing the other two.</p>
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
  title: "Applicant Remarketing System — Dave Austin",
  description:
    "An end-to-end system that re-offers approved loan applicants who never signed: Prefect flows, an identity-verified offer app with embedded e-signing, and an admin console.",
});

const technologies = [
  "Prefect",
  "Python",
  "Nuxt",
  "TypeScript",
  "PostgreSQL",
  "Redis",
  "Docker",
  "AWS ECS Fargate",
  "AWS Secrets Manager",
  "Terraform",
  "Vitest",
];
</script>
