export const USER_ROLES = [
  "student",
  "recruiter",
  "organizer",
  "college",
  "mentor",
  "government",
  "admin"
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const VERIFICATION_STATUSES = [
  "pending",
  "under_review",
  "verified",
  "rejected",
  "suspended"
] as const;

export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export interface PortalDefinition {
  role: UserRole;
  name: string;
  route: string;
  verificationGate: string;
  targetPhase: string;
  summary: string;
  coreCapabilities: string[];
}

export const PORTAL_DEFINITIONS: PortalDefinition[] = [
  {
    role: "student",
    name: "Student Portal",
    route: "/portal/student",
    verificationGate: "Email or Google OAuth",
    targetPhase: "Phase 3–5",
    summary:
      "AI Career Digital Twin, ATS resume intelligence, Smart Application Engine, consent-based Skill Verification, and Opportunity Ecosystem.",
    coreCapabilities: [
      "AI Resume Parsing & ATS Scoring",
      "Career Digital Twin & Simulator",
      "Smart Apply (DraftBack, FormReady, PrivacySafe)",
      "Evidence-Based Skill Badges & QR Trust"
    ]
  },
  {
    role: "recruiter",
    name: "Recruiter / Business Portal",
    route: "/portal/recruiter",
    verificationGate: "Admin Company Verification (CIN/GSTIN/Domain)",
    targetPhase: "Phase 6",
    summary:
      "Discover verified talent, run industry challenges and practical assessments, manage interviews, and drive campus hiring.",
    coreCapabilities: [
      "Verified Talent Discovery",
      "Explainable AI Candidate Matching",
      "Practical Assessments & Shortlisting",
      "Campus Recruitment Drives"
    ]
  },
  {
    role: "organizer",
    name: "Organizer Portal",
    route: "/portal/organizer",
    verificationGate: "Admin Organizer Verification",
    targetPhase: "Phase 6",
    summary:
      "Host multi-round hackathons, ideathons, coding and business competitions with team workflows, judging, leaderboards, and QR certificates.",
    coreCapabilities: [
      "Multi-Round Event Builder",
      "Team & Submission Workflows",
      "Judge Scoring & Live Leaderboards",
      "Verifiable QR Certificates"
    ]
  },
  {
    role: "college",
    name: "College Portal",
    route: "/portal/college",
    verificationGate: "Admin Institutional Verification (AISHE/AICTE/UGC)",
    targetPhase: "Phase 6",
    summary:
      "Track student & department placement readiness, institutional skill gaps, hackathon participation, and training outcomes.",
    coreCapabilities: [
      "Department & Student Rosters",
      "Placement Readiness Analytics",
      "Institutional Skill Gap Diagnostics",
      "Training & Hackathon Tracking"
    ]
  },
  {
    role: "mentor",
    name: "Mentor Portal",
    route: "/portal/mentor",
    verificationGate: "Admin Credential Verification",
    targetPhase: "Phase 6",
    summary:
      "AI-matched student mentoring, session scheduling, guided assignments, project reviews, and skill verification endorsement.",
    coreCapabilities: [
      "AI Mentor-Student Matching",
      "Session Scheduling & Guidance",
      "Assignments & Project Evaluation",
      "Skill Verification Endorsement"
    ]
  },
  {
    role: "government",
    name: "Government Portal",
    route: "/portal/government",
    verificationGate: "Strict Admin Authorization + State/District Jurisdiction",
    targetPhase: "Phase 7",
    summary:
      "Aggregated, zero-PII India skill heatmap, regional skill gap diagnostics, AI course generation in regional languages, and training outcome tracking.",
    coreCapabilities: [
      "Zero-PII K-Anonymous Regional Intelligence",
      "India State & District Skill Heatmap",
      "AI Regional Syllabus & Language Generation",
      "Approval & Training Center Allocation"
    ]
  },
  {
    role: "admin",
    name: "Admin Portal",
    route: "/portal/admin",
    verificationGate: "Provisioned MFA Administrator",
    targetPhase: "Phase 2 & 7",
    summary:
      "Role & entity verification, government account authorization, fake opportunity & fraud moderation, complaints, and immutable audit logs.",
    coreCapabilities: [
      "Organization & Mentor Verification",
      "Government Jurisdiction Authorization",
      "Fraud & Fake Opportunity Moderation",
      "Immutable Security & Audit Logs"
    ]
  }
];

export interface InnovationStage {
  stageNumber: number;
  title: string;
  actor: string;
  description: string;
}

export const CORE_INNOVATION_LOOP: InnovationStage[] = [
  { stageNumber: 1, title: "Student Registration", actor: "Student", description: "Identity created via Email or Google OAuth with state and district context." },
  { stageNumber: 2, title: "Resume Upload", actor: "Student", description: "Private encrypted upload to Supabase Storage with signed URL access." },
  { stageNumber: 3, title: "AI Career Digital Twin", actor: "AI Engine", description: "Synthesizes academic history, projects, and claimed skills into a live model." },
  { stageNumber: 4, title: "Skill Gap Analysis", actor: "AI Engine", description: "Maps Digital Twin against live regional and national industry demand." },
  { stageNumber: 5, title: "Personalized Learning", actor: "Student", description: "Actionable learning roadmap tailored to target career paths." },
  { stageNumber: 6, title: "Evidence-Based Skill Verification", actor: "Student / Review", description: "Consent-gated proctored/supervised coding, AI viva, and human review." },
  { stageNumber: 7, title: "Opportunity Matching", actor: "AI Engine", description: "Explainable matching across jobs, internships, hackathons, and govt roles." },
  { stageNumber: 8, title: "Smart Application", actor: "Student", description: "DraftBack, FormReady, PrivacySafe, conflict checks, and scam defense." },
  { stageNumber: 9, title: "Career Outcome", actor: "Recruiter / Organizer", description: "Tracks shortlists, interviews, placements, and competition results." },
  { stageNumber: 10, title: "Aggregated Regional Skill Intelligence", actor: "Privacy Firewall", description: "Anonymized state/district skill supply-demand metrics (k >= 10, zero PII)." },
  { stageNumber: 11, title: "AI Course Generation", actor: "AI Engine", description: "Generates district-specific training programs, syllabi, and regional languages." },
  { stageNumber: 12, title: "Government Approval", actor: "Government", description: "Authorized state/district officials review, approve, and allocate centers." },
  { stageNumber: 13, title: "Training Delivery", actor: "College / Center", description: "Students enroll and complete localized government-backed cohorts." },
  { stageNumber: 14, title: "Skill Improvement", actor: "Student", description: "Post-training assessments validate measurable competency gains." },
  { stageNumber: 15, title: "Updated Digital Twin", actor: "AI Engine", description: "Verified badges elevate readiness scores and unlock higher-tier matches." }
];
