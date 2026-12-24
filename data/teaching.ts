// Teaching, tutoring and mentoring, shown in the classroom of the lab view.
// Every line here is something Dave said he did. Nothing is added: no dates, class sizes or
// institutions that he did not give. Add those here when they are known.
export const classroom = {
  teaching: {
    title: "Teaching",
    lead: "I have taught at the college level.",
    groups: [
      { label: "Courses taught", items: ["Physics 1", "Physics 2", "First Year Experience"] },
      { label: "First Year Experience", items: ["A class that helps freshmen make the transition to college"] },
    ],
  },
  tutoring: {
    title: "Tutoring",
    lead: "I tutor students from middle school to graduate school, and I am tutoring on the side now.",
    groups: [
      { label: "Who", items: ["Grades 6 to 12", "Undergraduates", "Graduate students"] },
      { label: "Math", items: ["Pre-algebra up to Calculus 1 and 2"] },
      { label: "Science", items: ["Chemistry", "All physics classes"] },
    ],
  },
  mentoring: {
    title: "Mentoring",
    lead: "I have mentored researchers, students and interns.",
    groups: [
      { label: "Where", items: ["Research mentor", "Mentor to interns at my current company", "APS Bridge Program, where I was a member and also mentored"] },
    ],
  },
} as const;

export type ClassroomTopic = keyof typeof classroom;
