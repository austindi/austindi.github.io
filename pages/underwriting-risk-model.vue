<template>
  <div>
    <section class="section hero">
      <div class="container">
        <div class="page-header">
          <BackButton />
        </div>
        <h1 class="h1">Underwriting Default-Risk Model in Production</h1>
        <span class="project-status">In production</span>
        <p class="section__desc project-lead">
          Working with the team's data scientist, I took a probability-of-default (PD) model for loan underwriting from research code to production: repeatable training, a live scoring endpoint, batch scoring and nightly scores in the warehouse.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Why This System Exists</h2>
        <p class="section__desc proj-desc">Underwriting decisions came from a rule engine: a fixed list of yes/no rules that cannot weigh one strength against another. An applicant slightly below one threshold was declined even when everything else about the application was strong.</p>
        <p class="section__desc proj-desc">The model replaces that with one number: the probability that a loan reaches 90+ days past due within its first 18 months, using only information known before the offer was made. The approve/decline cutoff becomes a separate policy layer owned by the risk team, so changing it is a configuration change rather than a model rebuild.</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">The Model</h2>
        <ul class="capability-list">
          <li>A blend of logistic regression and gradient boosting (LightGBM) with a single calibration over the mix.</li>
          <li>197 input features built in Snowflake, trained on roughly 83,000 loans.</li>
          <li>Out-of-fold AUC of about 0.81.</li>
        </ul>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">What I Built</h2>
        <ul class="capability-list">
          <li>Moved training, including the Snowflake feature build, into a Prefect flow that publishes each model version to the ML platform.</li>
          <li>Served the model from the platform's live scoring endpoint and added batch scoring of up to 500 applications per call.</li>
          <li>Added a nightly flow that writes scores back to Snowflake.</li>
          <li>Rescored the full history, about 716,000 applications, with the live model version in a single transaction so every score comes from the same version.</li>
          <li>Retired the model repository's own serving infrastructure after verifying the platform covered everything it did.</li>
          <li>Built supporting analyses: PD by credit-score band reports, a comparison of co-borrower credit-score treatments, and a Streamlit-in-Snowflake app for viewing PD across the loan book.</li>
        </ul>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Engineering Tradeoffs</h2>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Only pre-offer information</h3>
          <p class="section__desc proj-desc">Restricting features to what was known before the offer avoids leakage, even when later data would make the model look better offline.</p>
        </div>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Model vs policy</h3>
          <p class="section__desc proj-desc">Keeping the cutoff outside the model lets the risk team tune approval rates without retraining or re-validating the model.</p>
        </div>
        <div class="tradeoff-block">
          <h3 class="capability-heading">One-transaction rescore</h3>
          <p class="section__desc proj-desc">Rescoring everything at once costs a large single write, but it guarantees the score table never mixes model versions.</p>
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
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  title: "Underwriting Default-Risk Model in Production — Dave Austin",
  description: "Taking a probability-of-default underwriting model from research code to production training, live scoring and batch scoring.",
});

const technologies = [
  "Python",
  "LightGBM",
  "scikit-learn",
  "Snowflake",
  "Prefect",
  "MLflow",
  "Streamlit",
  "AWS",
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
