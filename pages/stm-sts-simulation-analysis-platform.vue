<template>
  <div class="case-study">
    <section class="section hero">
      <div class="container">
        <div class="page-header">
          <BackButton to="/projects" label="All projects" />
        </div>
        <h1 class="h1">STM/STS Simulation & Analysis Platform</h1>
        <p class="section__desc project-lead">
          I built a reproducible analysis pipeline that turns DFT outputs into simulated STM and STS measurements researchers can compare directly against experiments.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Why This System Exists</h2>
        <p class="section__desc proj-desc">
          Electronic structure simulations produce raw quantum mechanical data that is difficult to interpret directly. Experimental researchers rely on scanning tunneling microscopy (STM) and spectroscopy (STS) measurements, but theoretical results must be translated into comparable observable signals.
        </p>
        <p class="section__desc proj-desc">
          Manual processing of simulation outputs is slow, error-prone, and difficult to reproduce.
        </p>
        <p class="section__desc proj-desc">
          This platform exists to bridge theoretical physics and experimental measurement through automated data transformation and simulation.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Goal</h2>
        <p class="section__desc proj-desc">
          Convert density functional theory (DFT) outputs into reproducible simulated STM and STS measurements that enable direct comparison between theoretical predictions and experimental observations.
        </p>
        <p class="section__desc proj-desc">
          The objective is reproducible scientific interpretation.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">System Overview</h2>
        <p class="section__desc proj-desc">
          The platform ingests electronic structure outputs from DFT calculations and extracts physical quantities such as charge density, wavefunctions, energies, and electron localization.
        </p>
        <p class="section__desc proj-desc">
          Custom Python tooling processes these datasets to generate simulated STM images and STS spectra. Results are automatically visualized and regenerated using tracked configuration metadata, ensuring full reproducibility of published figures.
        </p>
        <p class="section__desc proj-desc">
          The system enables rapid exploration of atomic-scale structures and electronic behavior without repeated manual analysis.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Architecture Concept</h2>
        <ArchFlow>DFT Outputs (VASP / QE) → Data Parsing & Feature Extraction → Physical Modeling Layer → STM/STS Simulation → Visualization & Reproducible Outputs</ArchFlow>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Engineering Tradeoffs</h2>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Physical accuracy vs computational cost</h3>
          <p class="section__desc proj-desc">Higher fidelity simulations increase runtime significantly.</p>
        </div>
        <div class="tradeoff-block">
          <h3 class="capability-heading">Automation vs scientific interpretation</h3>
          <p class="section__desc proj-desc">Physics-informed validation remains necessary to avoid nonphysical results.</p>
        </div>
        <div class="tradeoff-block">
          <h3 class="capability-heading">General tooling vs experiment-specific workflows</h3>
          <p class="section__desc proj-desc">Flexibility was prioritized to support diverse material systems.</p>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <h2 class="section__title">Key Capabilities</h2>
        <ul class="capability-list">
          <li>Automated parsing of electronic structure outputs</li>
          <li>Simulation of STM images and STS spectra</li>
          <li>Reproducible regeneration of analysis artifacts</li>
          <li>Feature extraction from large quantum datasets</li>
          <li>Direct comparison between theory and experiment</li>
          <li>Support for peer-reviewed publication workflows</li>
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
  title: "STM/STS Simulation & Analysis Platform — Dave Austin",
  description: "Computational pipeline for simulating STM and STS measurements from DFT outputs with reproducible analysis.",
});

const technologies = [
  "Python",
  "ASE",
  "NumPy",
  "Matplotlib",
  "VASP",
  "Quantum ESPRESSO",
  "HPC (SLURM)",
  "Scientific Data Pipelines",
];
</script>
