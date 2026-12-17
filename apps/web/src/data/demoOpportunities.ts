export interface OpportunityItem {
  id: string;
  category:
    | "jobs"
    | "internships"
    | "competitions"
    | "government-jobs"
    | "scholarships"
    | "courses"
    | "mentors";
  title: string;
  organization: string;
  location: string;
  workMode: "Remote" | "Hybrid" | "Onsite";
  compensation: string;
  eligibility: string;
  deadline: string;
  skills: string[];
  isDemoFixture: true;
}

export const DEMO_OPPORTUNITIES: OpportunityItem[] = [
  {
    id: "demo-job-1",
    category: "jobs",
    title: "Associate Software Engineer",
    organization: "Sample Tech Partner (Demo)",
    location: "Bengaluru, Karnataka",
    workMode: "Hybrid",
    compensation: "₹6.5 - 9.0 LPA",
    eligibility: "B.Tech / B.E. / MCA (2025-2026)",
    deadline: "2026-12-31",
    skills: ["TypeScript", "React", "SQL"],
    isDemoFixture: true
  },
  {
    id: "demo-intern-1",
    category: "internships",
    title: "Data Science & Analytics Intern",
    organization: "Sample Analytics Lab (Demo)",
    location: "Hyderabad, Telangana",
    workMode: "Remote",
    compensation: "₹20,000 / month",
    eligibility: "3rd / Final Year Undergraduate",
    deadline: "2026-12-28",
    skills: ["Python", "Pandas", "Machine Learning"],
    isDemoFixture: true
  },
  {
    id: "demo-comp-1",
    category: "competitions",
    title: "National Smart Campus Hackathon",
    organization: "Sample Innovation Council (Demo)",
    location: "Pan-India",
    workMode: "Hybrid",
    compensation: "₹2,00,000 Prize Pool",
    eligibility: "All College Students",
    deadline: "2027-01-15",
    skills: ["AI/ML", "Full-Stack", "Product Design"],
    isDemoFixture: true
  },
  {
    id: "demo-gov-1",
    category: "government-jobs",
    title: "Junior Technical Officer (Sample Notification)",
    organization: "Public Sector Recruitment Board (Demo)",
    location: "New Delhi / Pan-India",
    workMode: "Onsite",
    compensation: "Pay Level 7",
    eligibility: "B.E. / B.Tech in Relevant Discipline",
    deadline: "2027-01-20",
    skills: ["Engineering", "Aptitude", "Technical"],
    isDemoFixture: true
  },
  {
    id: "demo-sch-1",
    category: "scholarships",
    title: "Merit-cum-Means STEM Scholarship (Demo)",
    organization: "Sample Education Foundation (Demo)",
    location: "Pan-India",
    workMode: "Remote",
    compensation: "₹50,000 / year",
    eligibility: "UG STEM Students (CGPA >= 7.5)",
    deadline: "2027-01-30",
    skills: ["Academic Merit", "STEM"],
    isDemoFixture: true
  },
  {
    id: "demo-course-1",
    category: "courses",
    title: "Cloud & Distributed Systems Foundations",
    organization: "YUVA BHARATH Learning (Demo)",
    location: "Online",
    workMode: "Remote",
    compensation: "Free",
    eligibility: "Open to All Learners",
    deadline: "Self-paced",
    skills: ["Cloud", "PostgreSQL", "APIs"],
    isDemoFixture: true
  },
  {
    id: "demo-mentor-1",
    category: "mentors",
    title: "1:1 Career & System Design Mentorship",
    organization: "Verified Industry Mentor (Demo)",
    location: "Online",
    workMode: "Remote",
    compensation: "Free / Guided",
    eligibility: "Final Year & Graduates",
    deadline: "Rolling",
    skills: ["System Design", "Interview Prep"],
    isDemoFixture: true
  }
];
