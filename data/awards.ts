// Grants, fellowships and awards. Shown on the Research page and on the plaque wall in the lab.
export interface GrantOrAward {
  name: string;
  period: string;
  organization?: string;
  details?: string;
}

export const grantsAndAwards: GrantOrAward[] = [
  { name: "UCF Order of the Pegasus", period: "2025" },
  { name: "AVS NSTD Graduate Student", period: "2024" },
  { name: "UCF Order of the Pegasus Nomination", period: "2024" },
  { name: "AVS Dorothy M. and Earl S. Hoffman Travel Grant", period: "2024" },
  {
    name: "Resolv Cluster International Research Fellowship",
    period: "August 2023 – December 2023",
    organization: "Bochum, Germany",
  },
  { name: "UCF Physics Department Student of the Year Award", period: "2022–2023" },
  { name: "American Physical Society Leadership Summit", period: "2023, 2024" },
  { name: "UCF College of Graduate Studies Presentation Fellowship", period: "2022, 2023, 2024" },
  { name: "UCF Student Government Association Travel Grant", period: "2022, 2023, 2024" },
  {
    name: "Alliance for Graduate Education and the Professoriate",
    period: "2020 – 2024",
    organization: "National Science Foundation",
  },
  {
    name: "Outstanding Undergraduate Research",
    period: "2018",
    organization: "Department of Physics and Astronomy, College of Charleston",
  },
  {
    name: "Best Poster Presentation",
    period: "Fall 2016",
    details: "A Generalized Phase Resetting Method for Phase-Locked Modes Prediction",
    organization: "Southern Atlantic Coast Section of the American Association of Physics Teachers (SACS-AAPT)",
  },
];
