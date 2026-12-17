import mammoth from "mammoth";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const pdfParseMod = require("pdf-parse") as
  | ((buffer: Buffer) => Promise<{ text: string }>)
  | { PDFParse?: new (opts: { data: Buffer }) => { getText: () => Promise<{ text: string }> }; default?: (buffer: Buffer) => Promise<{ text: string }> };

export interface ParsedResumeResult {
  fileName: string;
  fileType: "pdf" | "docx";
  isScanned: boolean;
  parseTimeMs: number;
  extracted: {
    fullName: string | null;
    email: string | null;
    phone: string | null;
    linkedinUrl: string | null;
    githubUrl: string | null;
    portfolioUrl: string | null;
    qualification: string | null;
    graduationYear: number | null;
    cgpa: number | null;
    technicalSkills: string[];
    softSkills: string[];
    languages: string[];
    projects: Array<{ title: string; description: string }>;
    internships: Array<{ role: string; organization: string }>;
    certifications: Array<{ name: string }>;
    achievements: string[];
  };
  rawTextPreview: string;
}

const KNOWN_TECH_SKILLS = [
  "TypeScript", "JavaScript", "Python", "Java", "C++", "C", "SQL", "PostgreSQL",
  "React", "Node.js", "Express", "Next.js", "Tailwind CSS", "Docker", "Kubernetes",
  "AWS", "GCP", "Azure", "Git", "Machine Learning", "Data Science", "Pandas",
  "TensorFlow", "PyTorch", "HTML", "CSS", "MongoDB", "Redis", "GraphQL", "SAP"
];

const KNOWN_SOFT_SKILLS = [
  "Communication", "Leadership", "Problem Solving", "Teamwork",
  "Time Management", "Critical Thinking", "Adaptability", "Presentation"
];

const KNOWN_LANGUAGES = ["English", "Hindi", "Telugu", "Tamil", "Kannada", "Malayalam", "Marathi", "Bengali"];

export async function parseResumeBuffer(
  buffer: Buffer,
  originalName: string,
  mimeType: string
): Promise<ParsedResumeResult> {
  const startedAt = Date.now();
  const isPdf = mimeType === "application/pdf" || originalName.toLowerCase().endsWith(".pdf");
  const isDocx =
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    originalName.toLowerCase().endsWith(".docx");

  if (!isPdf && !isDocx) {
    throw new Error("Unsupported file format. Please upload a PDF or DOCX file.");
  }

  let rawText = "";
  if (isPdf) {
    if (typeof pdfParseMod === "function") {
      const data = await pdfParseMod(buffer);
      rawText = data.text ?? "";
    } else if (pdfParseMod.PDFParse) {
      const parser = new pdfParseMod.PDFParse({ data: buffer });
      const data = await parser.getText();
      rawText = data.text ?? "";
    } else if (typeof pdfParseMod.default === "function") {
      const data = await pdfParseMod.default(buffer);
      rawText = data.text ?? "";
    }
  } else {
    const data = await mammoth.extractRawText({ buffer });
    rawText = data.value ?? "";
  }

  const normalized = rawText.replace(/\r/g, "\n").trim();
  const isScanned = normalized.length < 40;

  // Deterministic extraction (treats document text strictly as untrusted data)
  const lines = normalized.split("\n").map((l) => l.trim()).filter(Boolean);
  const fullName =
    lines[0] && lines[0].length <= 60 && !lines[0].includes("@") && !/\d{5,}/.test(lines[0])
      ? lines[0]
      : null;

  const emailMatch = normalized.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const phoneMatch = normalized.match(/(?:\+91[\s-]?)?([6-9]\d{9})\b/);
  const linkedinMatch = normalized.match(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+/i);
  const githubMatch = normalized.match(/https?:\/\/(?:www\.)?github\.com\/[A-Za-z0-9_-]+/i);
  const qualMatch = normalized.match(/\b(B\.?Tech|B\.?E\.?|M\.?Tech|MCA|MBA|B\.?Sc|M\.?Sc|BCA|BBA|Diploma|PhD)\b/i);
  const gradYearMatch = normalized.match(/\b(202[0-9]|203[0-5])\b/);
  const cgpaMatch = normalized.match(/(?:CGPA|GPA)\s*[:\-]?\s*(\d(?:\.\d{1,2})?)/i);

  const lower = normalized.toLowerCase();
  const technicalSkills = KNOWN_TECH_SKILLS.filter((s) => lower.includes(s.toLowerCase()));
  const softSkills = KNOWN_SOFT_SKILLS.filter((s) => lower.includes(s.toLowerCase()));
  const languages = KNOWN_LANGUAGES.filter((l) => lower.includes(l.toLowerCase()));

  const extractSection = (headingRegex: RegExp): string[] => {
    const idx = lines.findIndex((l) => headingRegex.test(l));
    if (idx === -1) return [];
    const out: string[] = [];
    for (let i = idx + 1; i < lines.length && i < idx + 8; i++) {
      if (/^(EDUCATION|SKILLS|PROJECTS|INTERNSHIPS|EXPERIENCE|CERTIFICATIONS|ACHIEVEMENTS|LANGUAGES)\b/i.test(lines[i])) {
        break;
      }
      out.push(lines[i].replace(/^[\u2022\-*]\s*/, "").trim());
    }
    return out.filter(Boolean);
  };

  const projects = extractSection(/^PROJECTS\b/i).map((p) => ({ title: p.split(":")[0].trim(), description: p }));
  const internships = extractSection(/^(INTERNSHIPS|EXPERIENCE)\b/i).map((x) => ({
    role: x.split(" at ")[0]?.trim() || x,
    organization: x.split(" at ")[1]?.trim() || ""
  }));
  const certifications = extractSection(/^CERTIFICATIONS\b/i).map((c) => ({ name: c }));
  const achievements = extractSection(/^ACHIEVEMENTS\b/i);

  return {
    fileName: originalName,
    fileType: isPdf ? "pdf" : "docx",
    isScanned,
    parseTimeMs: Date.now() - startedAt,
    extracted: {
      fullName,
      email: emailMatch ? emailMatch[0] : null,
      phone: phoneMatch ? phoneMatch[1] : null,
      linkedinUrl: linkedinMatch ? linkedinMatch[0] : null,
      githubUrl: githubMatch ? githubMatch[0] : null,
      portfolioUrl: null,
      qualification: qualMatch ? qualMatch[1].replace(/\./g, "") : null,
      graduationYear: gradYearMatch ? Number(gradYearMatch[1]) : null,
      cgpa: cgpaMatch ? Number(cgpaMatch[1]) : null,
      technicalSkills,
      softSkills,
      languages,
      projects,
      internships,
      certifications,
      achievements
    },
    rawTextPreview: normalized.slice(0, 1200)
  };
}
