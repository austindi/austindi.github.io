<template>
  <div class="case-study">
    <section class="section hero">
      <div class="container">
        <div class="page-header">
          <BackButton to="/projects" label="All projects" />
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
    <CaseStudyNav />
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
  "Terraform",
];
</script>
