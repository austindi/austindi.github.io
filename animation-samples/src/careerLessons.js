// What each ligand says in sample 5: the things learned at each career stop.
// DRAFT WORDING. These were written from the resume bullets on the site; edit them freely.
// "label" is the short tag shown next to the ligand, "text" is the sentence shown when it is clicked.
// Keep each stop to between 3 and 5 lessons so the molecule stays readable.
export const careerLessons = [
  {
    stop: "College of Charleston",
    lessons: [
      { label: "Numerical methods", text: "Wrote numerical solvers for the Hodgkin-Huxley equations, my first time turning a physical model into working code." },
      { label: "Simulation", text: "Simulated networks of neurons to study when they synchronize and how stable that is." },
      { label: "Presenting research", text: "Learned to explain technical work to a room, and won a best poster award and an outstanding undergraduate research award doing it." },
    ],
  },
  {
    stop: "UCF Ph.D.",
    lessons: [
      { label: "HPC orchestration", text: "Ran dozens of long simulations at once across four national supercomputers, under real scheduler limits." },
      { label: "Failure recovery", text: "Built timeout detection and automatic restarts, which saved days of compute time per project." },
      { label: "Data pipelines", text: "Turned gigabytes to terabytes of raw simulation output into structured datasets that analysis could be rerun from." },
      { label: "Simulated STM", text: "Generated STM and STS predictions from electronic structure data, supporting eight peer-reviewed papers." },
    ],
  },
  {
    stop: "UCF Postdoc",
    lessons: [
      { label: "Validation", text: "Checked results against the physics, not just whether the job reported success, to catch simulations that had not converged." },
      { label: "Reproducibility", text: "Kept workflows that could regenerate every analysis artifact from tracked configuration." },
      { label: "Mentoring", text: "Taught researchers workflow automation and scalable data processing." },
    ],
  },
  {
    stop: "Bear Cognition",
    lessons: [
      { label: "Owning a platform", text: "Was the primary technical owner of the company's Snowflake environment and the pipelines feeding it." },
      { label: "Messy data", text: "Built normalization and validation that turns inconsistent partner data into models the business can trust." },
      { label: "AI in operations", text: "Put AI to work reading pipeline logs, explaining failures and recommending how to recover." },
      { label: "Developer tooling", text: "Standardized retries, scheduling, secrets and deployment so every new workflow starts reliable." },
    ],
  },
  {
    stop: "Coca-Cola",
    lessons: [
      { label: "Local-first design", text: "Built desktop research tools that run entirely on the scientist's own machine." },
      { label: "Working in constraints", text: "Designed within strict corporate security limits on servers and cloud services." },
      { label: "Sync without a backend", text: "Kept each app's data consistent across devices through Google Docs, with no server to run." },
    ],
  },
  {
    stop: "PowerPay",
    lessons: [
      { label: "End-to-end ownership", text: "Built and operate the applicant remarketing system, which has remarketed to 20,000 potential loans." },
      { label: "ML in production", text: "Built the company's model platform and cut scoring latency from about 2.3 s to 0.85 s per call." },
      { label: "Infrastructure as code", text: "Deployed with Terraform across three AWS accounts, with deploy and rollback workflows." },
      { label: "Security", text: "Moved plaintext credentials into a secrets manager and added secret-scanning gates." },
    ],
  },
];
