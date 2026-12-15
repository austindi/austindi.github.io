<template>
  <div class="case-study">
    <section class="section hero">
      <div class="container">
        <div class="page-header">
          <BackButton to="/projects" label="All projects" />
        </div>
        <h1 class="h1">ML Model Platform (MLflow)</h1>
        <span class="project-status">In production</span>
        <p class="section__desc project-lead">
          I built the company's machine-learning model platform: MLflow for experiment tracking and the model registry, plus a controller that turns any registered model version into its own running, versioned scoring endpoint.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Why This System Exists</h2>
        <p class="section__desc proj-desc">Before the platform, each model carried its own serving stack. Packaging, infrastructure, promotion and rollback were rebuilt for every model, which made shipping a new version slow and made it hard to know exactly what was live.</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">System Overview</h2>
        <p class="section__desc proj-desc">The platform knows a model only by its contract (inputs, outputs and worked examples in contract.json) and its Python wheel. No model's code lives in the platform.</p>
        <ul class="capability-list">
          <li>A controller keeps the MLflow registry and an S3 models bucket in step in both directions.</li>
          <li>For each model version, an image builder (CodeBuild) puts the wheel on a shared base server and proves the contract's examples before the image is pushed. Each version is built once.</li>
          <li>Every version an alias names runs as its own ECS service. The controller points the /score/&lt;model&gt; route and an SSM "live" pointer at the version aliased live, so promotion and rollback are alias moves.</li>
          <li>The base server validates every request against the contract, checks the API key and logs each score.</li>
          <li>Training runs as Prefect flows. A training decorator packages and publishes the model and logs metrics and system metrics, and a "+ New run" button in the MLflow UI starts the training flow.</li>
          <li>MLflow users and permissions are kept as code and applied on merge.</li>
        </ul>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Architecture</h2>
        <ArchFlow>Prefect training flow → MLflow registry + S3 models bucket → Controller → Image builder (contract proven) → ECS service per version → Load balancer route /score/&lt;model&gt; + SSM live pointer</ArchFlow>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Results</h2>
        <ul class="capability-list">
          <li>Scoring latency fell from about 2.3 s to 0.85 s per call after the old Lambda and API Gateway scoring service was retired.</li>
          <li>MLflow page loads fell from 11–17 seconds to about 1 second after adding a 12-hour cache for login checks.</li>
          <li>A model version's image builds in about 50 seconds.</li>
          <li>A stand-in model proved the whole path end to end in production before the first real model went live.</li>
        </ul>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Engineering Tradeoffs</h2>
        <div class="tradeoff-block">
          <h3 class="capability-heading">One image and one service per version</h3>
          <p class="section__desc proj-desc">Isolating versions costs more than a shared server, but it makes rollback a pointer move and keeps one model's dependencies from breaking another's.</p>
        </div>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Contracts over model-specific code</h3>
          <p class="section__desc proj-desc">The platform stays model-agnostic, and a broken model is caught at build time by its own examples instead of in production.</p>
        </div>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Controller reconciliation vs a deploy script</h3>
          <p class="section__desc proj-desc">A controller that reconciles the registry with what is running recovers from drift by itself, at the cost of a little more machinery.</p>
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
  title: "ML Model Platform (MLflow) — Dave Austin",
  description: "A model platform that turns any registered MLflow model version into its own scoring endpoint through a controller, contracts and per-version images.",
});

const technologies = [
  "MLflow",
  "Python",
  "Docker",
  "AWS ECS Fargate",
  "AWS CodeBuild",
  "AWS ECR",
  "AWS RDS",
  "AWS S3",
  "AWS SSM",
  "Terraform",
  "Prefect",
  "GitHub Actions",
];
</script>
