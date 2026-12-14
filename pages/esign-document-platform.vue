<template>
  <div>
    <section class="section hero">
      <div class="container">
        <div class="page-header">
          <BackButton />
        </div>
        <h1 class="h1">E-Sign Platform &amp; Document Rendering Service</h1>
        <span class="project-status">In progress</span>
        <p class="section__desc project-lead">
          I am building an in-house e-signature platform and a companion document-rendering service so loan documents can be generated, signed and audited inside the company's own systems instead of through a third-party signing vendor.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Why This System Exists</h2>
        <p class="section__desc proj-desc">Every loan document went through an outside e-signature vendor. Templates, the signing experience, the audit trail and the callbacks that tell other systems a document was signed all lived outside the company, which limited control over cost, change speed and compliance evidence.</p>
        <p class="section__desc proj-desc">Document templates were also hard to change: legal and operations teams author in Word, but the templates had to be rebuilt by hand in the vendor's tools whenever wording changed.</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">System Overview</h2>
        <p class="section__desc proj-desc">The work is split into two services with one clear boundary: the document service produces a finished PDF, and the e-sign platform gets it signed.</p>
        <ul class="capability-list">
          <li>Document service: section templates come only from Word (.docx) uploads, and each section is versioned independently. A document template composes sections in order, and publishing a version locks that structure.</li>
          <li>Rendering is on demand: a public, API-key-authenticated endpoint fills the template's variables, adds signature fields for one to four signers, and renders a fresh PDF on every call. Nothing rendered is stored.</li>
          <li>E-sign platform: envelopes, recipients, signing links, embedded signing inside the calling application, an audit trail and certificates of completion, with signed documents stored in S3.</li>
          <li>Outbound webhooks match the callback contract of the vendor being replaced, so existing systems can switch over without rewriting their integrations.</li>
          <li>Staff sign in with Okta; services authenticate with API keys that support zero-downtime rotation.</li>
        </ul>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Architecture</h2>
        <div class="arch-flow">
          Calling system → Document service (Word sections → versioned template → rendered PDF) → E-sign platform (envelope, signing links, audit trail) → Embedded signing → Webhook callbacks → Calling system
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Engineering Tradeoffs</h2>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Render on demand vs store rendered documents</h3>
          <p class="section__desc proj-desc">Rendering fresh on each call means a published template change is picked up immediately and no stale PDFs pile up, at the cost of render time per request.</p>
        </div>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Word as the only editor</h3>
          <p class="section__desc proj-desc">Keeping authoring in Word meets the people who own the wording where they already work, instead of building a document editor the company would have to maintain.</p>
        </div>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Vendor-compatible callbacks vs a clean new API</h3>
          <p class="section__desc proj-desc">Matching the old vendor's webhook contract makes migration a configuration change for downstream systems, even though a fresh design would be simpler on its own.</p>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Reliability and Operations</h2>
        <ul class="capability-list">
          <li>Terraform-managed AWS deployment on ECS Fargate behind a load balancer with WAF rate limiting and a post-quantum TLS policy.</li>
          <li>CI that runs the test suites against LocalStack, branch protection, and a pre-commit hook that scans for secrets.</li>
          <li>Diagnosed a database outage in the dev environment, then added a deploy health check that touches the database and a fallback so a database error no longer takes down the whole app.</li>
          <li>The document service has 562 passing tests; adding 78 UI tests surfaced and fixed 5 bugs.</li>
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
  title: "E-Sign Platform & Document Rendering Service — Dave Austin",
  description: "An in-house e-signature platform and Word-based document rendering service for loan documents.",
});

const technologies = [
  "Nuxt",
  "Vue",
  "TypeScript",
  "PostgreSQL",
  "Prisma",
  "AWS S3",
  "Redis",
  "LibreOffice",
  "Okta (OIDC)",
  "Terraform",
  "AWS ECS Fargate",
  "AWS WAF",
  "GitHub Actions",
  "LocalStack",
  "Vitest",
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
