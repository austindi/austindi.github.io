// The things done for fun, shown on the atomic force microscope in the lab.
// Each entry becomes one feature on the AFM's surface:
//   { name: "Short name", since: "2015", line: "A sentence or two about it.", notes: ["short note"], goals: [...] }
// "since", "notes" and "goals" are optional. Everything here is in Dave's own words or taken directly
// from what he said, with nothing added.
//
// A goal is one of three things:
//   { label, now, target, unit }   a number being worked toward, drawn as a bar
//   { label, done: true, when? }   something already achieved, shown with a tick
//   { label, aim: true }           something to do one day, with no number yet
export const funStops = [
  {
    name: "Pool",
    since: "2020",
    line: "I have played pool competitively since 2020, in an amateur league, the APA. I am currently a 4/4. I was a 5/5 before I took a year and a half off.",
    notes: ["APA", "8-ball", "9-ball"],
    goals: [
      { label: "MVP, 8-ball", done: true },
      { label: "MVP, 9-ball", done: true },
      { label: "My team won our session", done: true },
    ],
  },
  {
    name: "Basketball",
    line: "I played competitively in high school, in AAU, and was a manager for the high school team. Now it is a leisurely thing.",
    notes: ["AAU", "Team manager", "Celtics fan"],
  },
  {
    name: "Sports fan",
    line: "I follow the Celtics, the Colts, Kentucky and the USC Trojans.",
    notes: ["Celtics", "Colts", "Kentucky", "USC Trojans"],
  },
  {
    name: "Weights",
    line: "I lift weights, and I am working toward three numbers.",
    notes: [],
    goals: [
      { label: "Bench press", now: 185, target: 225, unit: "lb" },
      { label: "Squat", now: 275, target: 375, unit: "lb" },
      { label: "Deadlift", now: 225, target: 350, unit: "lb" },
    ],
  },
  {
    name: "Rugby",
    line: "I played rugby for four years in college, at the College of Charleston, as a scrum-half and a wing.",
    notes: ["College of Charleston", "Scrum-half", "Wing"],
    goals: [{ label: "Four years of college rugby", done: true }],
  },
  {
    name: "Running",
    line: "I enjoy running and going on walks, and I walk about 3 to 5 miles a day. I have dealt with plantar fasciitis and patellar tendinitis for six years.",
    notes: [
      // "Running",
      "3 to 5 miles a day on foot",
    ],
    goals: [{ label: "Run a half marathon", aim: true }],
  },
];
