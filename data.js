/* =========================================================
   THIS IS THE ONLY FILE YOU NEED TO EDIT.
   Your course, subjects, files, classes, dates and notices
   below are SAMPLES. Replace them with your own.

   In Google Drive: right click a file or folder > Share >
   General access: "Anyone with the link" (Viewer) > Copy link.
   Paste that link between the quotes "".

   Students can also make their own exams and add their own
   links and notes. That stays on their device. What you write
   here is the official course that you update for everyone.
   ========================================================= */

const SITE = {
  name: "Adhyayan",
  sharedBy: "Your Name",
  college: "Your College Name",
  author: "Shiv",   // the name in the footer: it is the flame of the diya
  mainFolder: "",   // optional: link of your main Drive folder
  apiKey: "",       // optional: lists files automatically and lets Drive files be saved with the suffix below (see README)
  downloadSuffix: "-SHIv", // added to the name of every file a student saves, e.g. Notes-SHIv.pdf. "" turns it off
  counter: true,    // shows "visitors so far" in the footer. false turns it off (see README)

  /* Get each new student's details sent to you (see README, "Get your students' details").
     Leave form empty and nothing is sent: everything stays on the student's device.
     form     : the "pre-filled link" of your Google Form (or the link of another form service)
     ask      : extra questions in the sign-up. Choose from "email", "phone", "college"
     required : which of those the student must answer
     Every student's name, exam, semester and electives are sent too.   */
  registration: {
    form: "",
    ask: ["email", "phone"],
    required: ["email"]
  }
};

/* ---------- Your course (exam) ----------
   The FIRST course is the default. Every new student starts here and
   you update it by editing this file.
   id    : short unique name, no spaces (don't change it later)
   name  : shown to students
   about : one line shown when a student picks an exam
   date  : optional exam date, YYYY-MM-DD, starts a countdown

   Want students to choose between several official exams? Add more
   lines here, then add  course: "their-id"  to every subject of that
   exam in SUBJECTS below. Subjects without a course belong to the
   first one. If your course has no semesters, leave semester out.  */
const COURSES = [
  { id: "msc", name: "MSc Mathematics, 1st year", about: "Core papers, DSE electives, notes and question papers.", date: "" }
  // , { id: "net", name: "NET Mathematics", about: "Revision notes and previous papers.", date: "2027-06-20" }
];

/* The elective boxes every student fills in each semester */
const ELECTIVE_SLOTS = ["DSE1", "DSE2", "DSE3"];

/* All papers.
   NO slot            -> core paper, every student gets it
   slot: "DSE1"       -> an elective students can pick for DSE1
   slot: "any"        -> can be picked for DSE1, DSE2 or DSE3
   id     : short unique name, no spaces (don't change it later,
            students' progress is saved under it)
   folder : Drive folder link of that paper
   units  : syllabus units students can tick off                   */
const SUBJECTS = [
  /* ---------- Semester 1: core papers ---------- */
  { id: "algebra", semester: 1, code: "MM 101", name: "Abstract Algebra", folder: "",
    units: ["Groups", "Sylow theorems", "Rings and ideals", "Fields", "Galois theory"] },
  { id: "real", semester: 1, code: "MM 102", name: "Real Analysis", folder: "",
    units: ["Sequences and series", "Continuity", "Differentiation", "Riemann integral", "Uniform convergence"] },

  /* ---------- Semester 1: electives ---------- */
  { id: "linear", semester: 1, slot: "DSE1", code: "MM 111", name: "Linear Algebra", folder: "",
    units: ["Vector spaces", "Linear maps", "Eigenvalues", "Canonical forms", "Inner products"] },
  { id: "numbers", semester: 1, slot: "DSE1", code: "MM 112", name: "Number Theory", folder: "",
    units: ["Divisibility", "Congruences", "Quadratic residues", "Arithmetic functions"] },
  { id: "ode", semester: 1, slot: "DSE2", code: "MM 121", name: "Differential Equations", folder: "",
    units: ["First order", "Higher order", "Series solutions", "Boundary value problems"] },
  { id: "modelling", semester: 1, slot: "DSE2", code: "MM 122", name: "Mathematical Modelling", folder: "",
    units: ["Model building", "Difference equations", "Population models", "Optimisation models"] },
  { id: "discrete", semester: 1, slot: "DSE3", code: "MM 131", name: "Discrete Maths", folder: "",
    units: ["Logic", "Counting", "Graph basics", "Lattices"] },
  { id: "programming", semester: 1, slot: "DSE3", code: "MM 132", name: "Programming in C", folder: "",
    units: ["Basics", "Control flow", "Functions and arrays", "Pointers"] },

  /* ---------- Semester 2: core papers ---------- */
  { id: "complex", semester: 2, code: "MM 201", name: "Complex Analysis", folder: "",
    units: ["Analytic functions", "Complex integration", "Series", "Residues", "Conformal maps"] },
  { id: "topology", semester: 2, code: "MM 202", name: "Topology", folder: "",
    units: ["Topological spaces", "Continuity", "Connectedness", "Compactness", "Separation axioms"] },

  /* ---------- Semester 2: electives ---------- */
  { id: "measure", semester: 2, slot: "DSE1", code: "MM 211", name: "Measure Theory", folder: "",
    units: ["Measures", "Measurable functions", "Lebesgue integral", "Lp spaces"] },
  { id: "functional", semester: 2, slot: "DSE1", code: "MM 212", name: "Functional Analysis", folder: "",
    units: ["Normed spaces", "Banach spaces", "Hilbert spaces", "Operators"] },
  { id: "numerical", semester: 2, slot: "DSE2", code: "MM 221", name: "Numerical Analysis", folder: "",
    units: ["Root finding", "Interpolation", "Numerical integration", "ODE methods"] },
  { id: "operations", semester: 2, slot: "DSE2", code: "MM 222", name: "Operations Research", folder: "",
    units: ["Linear programming", "Duality", "Transportation", "Queueing"] },
  { id: "probability", semester: 2, slot: "DSE3", code: "MM 231", name: "Probability Theory", folder: "",
    units: ["Probability spaces", "Random variables", "Distributions", "Limit theorems"] },
  { id: "graphs", semester: 2, slot: "DSE3", code: "MM 232", name: "Graph Theory", folder: "",
    units: ["Trees", "Connectivity", "Colouring", "Planar graphs"] }
];

/* Single files. subject must match an id above.
   type can be anything, e.g. "Notes", "Question papers",
   "Assignments", "Practicals", "Syllabus".
   End a title with .pdf, .docx or .pptx to show that label.       */
const FILES = [
  { subject: "algebra",  type: "Notes",           title: "Unit 1: Groups and subgroups.pdf", link: "" },
  { subject: "algebra",  type: "Assignments",     title: "Assignment 1.docx",                link: "" },
  { subject: "algebra",  type: "Question papers", title: "End semester paper.pdf",           link: "" },
  { subject: "real",     type: "Notes",           title: "Unit 1: Sequences and series.pdf", link: "" },
  { subject: "real",     type: "Syllabus",        title: "Real Analysis syllabus.pdf",       link: "" },
  { subject: "linear",   type: "Notes",           title: "Vector spaces.pptx",               link: "" },
  { subject: "numbers",  type: "Notes",           title: "Congruences.pdf",                  link: "" },
  { subject: "ode",      type: "Question papers", title: "Mid semester paper.pdf",           link: "" },
  { subject: "programming", type: "Practicals",   title: "Lab programs.pdf",                 link: "" },
  { subject: "complex",  type: "Notes",           title: "Unit 1: Analytic functions.pdf",   link: "" },
  { subject: "topology", type: "Assignments",     title: "Assignment 1.pdf",                 link: "" }
];

/* Weekly classes. day: Mon, Tue, Wed, Thu, Fri, Sat, Sun
   time and end use the 24 hour clock.
   Students only see their core papers and chosen electives.       */
const TIMETABLE = [
  { day: "Mon", time: "10:00", end: "11:00", subject: "algebra",     room: "Room 12" },
  { day: "Mon", time: "11:15", end: "12:15", subject: "real",        room: "Room 12" },
  { day: "Mon", time: "14:00", end: "15:00", subject: "linear",      room: "Room 14" },
  { day: "Mon", time: "14:00", end: "15:00", subject: "numbers",     room: "Room 8" },
  { day: "Tue", time: "10:00", end: "11:00", subject: "ode",         room: "Room 14" },
  { day: "Tue", time: "10:00", end: "11:00", subject: "modelling",   room: "Room 8" },
  { day: "Tue", time: "14:00", end: "16:00", subject: "programming", room: "Computer lab" },
  { day: "Tue", time: "14:00", end: "16:00", subject: "discrete",    room: "Room 8" },
  { day: "Wed", time: "10:00", end: "11:00", subject: "real",        room: "Room 12" },
  { day: "Wed", time: "11:15", end: "12:15", subject: "algebra",     room: "Room 12" },
  { day: "Thu", time: "10:00", end: "11:00", subject: "linear",      room: "Room 14" },
  { day: "Thu", time: "10:00", end: "11:00", subject: "numbers",     room: "Room 8" },
  { day: "Thu", time: "11:15", end: "12:15", subject: "ode",         room: "Room 14" },
  { day: "Thu", time: "11:15", end: "12:15", subject: "modelling",   room: "Room 8" },
  { day: "Fri", time: "10:00", end: "11:00", subject: "real",        room: "Room 12" },
  { day: "Fri", time: "11:15", end: "12:15", subject: "discrete",    room: "Room 8" },
  { day: "Fri", time: "11:15", end: "12:15", subject: "programming", room: "Computer lab" },
  { day: "Sat", time: "10:00", end: "12:00", subject: "algebra",     room: "Tutorial hall" },

  { day: "Mon", time: "10:00", end: "11:00", subject: "complex",     room: "Room 21" },
  { day: "Tue", time: "11:15", end: "12:15", subject: "topology",    room: "Room 21" },
  { day: "Wed", time: "14:00", end: "15:00", subject: "measure",     room: "Room 22" },
  { day: "Wed", time: "14:00", end: "15:00", subject: "functional",  room: "Room 23" },
  { day: "Thu", time: "14:00", end: "15:00", subject: "numerical",   room: "Computer lab" },
  { day: "Thu", time: "14:00", end: "15:00", subject: "operations",  room: "Room 23" },
  { day: "Fri", time: "10:00", end: "11:00", subject: "probability", room: "Room 22" },
  { day: "Fri", time: "10:00", end: "11:00", subject: "graphs",      room: "Room 23" }
];

/* Exam dates. date format: YYYY-MM-DD
   Students see exams of their own papers in their current semester.
   Leave subject out for a date everyone should see (add
   course: "its-id" to show it only in that exam).                 */
const EXAMS = [
  { subject: "real",     title: "End semester exam", date: "2026-12-12", time: "10:00" },
  { subject: "algebra",  title: "End semester exam", date: "2026-12-15", time: "10:00" },
  { subject: "linear",   title: "End semester exam", date: "2026-12-18", time: "10:00" },
  { subject: "numbers",  title: "End semester exam", date: "2026-12-18", time: "10:00" },
  { subject: "ode",      title: "End semester exam", date: "2026-12-21", time: "10:00" },
  { subject: "complex",  title: "End semester exam", date: "2027-05-10", time: "10:00" },
  { subject: "topology", title: "End semester exam", date: "2027-05-13", time: "10:00" }
];

/* Short messages for your classmates. Add  course: "its-id"  to show
   a notice only to students of that exam.                         */
const NOTICES = [
  { date: "2026-11-25", title: "Welcome to the shelf", text: "Choose your electives and find notes, papers and assignments." },
  { date: "2026-11-20", title: "Share your notes",     text: "Have good handwritten notes? Send them to me and I will add them here." }
];

/* ---------- Focus room: your own video or sound (optional) ----------
   The focus room already comes with real rain, city, garden and snow videos
   and recorded sounds. To use your own clip for a scene, put it in a folder
   called media and name it here.
   Scene names: tokyo, nyc, autumn, garden, winter, fire, ocean, aurora, space  */
const FOCUS_MEDIA = {
  // tokyo: { video: "media/my-rain.mp4", sound: "media/my-rain.mp3" },
  // fire: { video: "media/fire.mp4" },
};
