export interface FraudIndicator {
  rule: string;
  weight: number;
  matchedText: string;
}

export interface FraudAssessment {
  riskScore: number;
  band: "Lower observed risk" | "Caution" | "High risk indicators" | "Critical risk indicators";
  indicators: FraudIndicator[];
  recommendation: string;
}

const FRAUD_RULES: Array<{ rule: string; weight: number; pattern: RegExp }> = [
  { rule: "Registration / Training Fee Request", weight: 35, pattern: /\b(registration fee|security deposit|training fee|pay ₹|pay rs\.?|processing fee)\b/i },
  { rule: "OTP or Banking Credential Request", weight: 40, pattern: /\b(otp|bank account|upi pin|cvv|atm pin|debit card)\b/i },
  { rule: "Guaranteed Selection Claim", weight: 25, pattern: /\b(100% job guarantee|guaranteed selection|no interview required|direct joining)\b/i },
  { rule: "Excessive Urgency", weight: 15, pattern: /\b(pay within 2 hours|urgent joining today|last 1 slot|act immediately)\b/i },
  { rule: "Suspicious External Link / Shortener", weight: 15, pattern: /\b(bit\.ly|tinyurl\.com|t\.me\/)\b/i }
];

export function assessRecruitmentRisk(text: string): FraudAssessment {
  const indicators: FraudIndicator[] = [];
  let score = 0;

  for (const r of FRAUD_RULES) {
    const m = text.match(r.pattern);
    if (m) {
      score += r.weight;
      indicators.push({ rule: r.rule, weight: r.weight, matchedText: m[0] });
    }
  }

  const riskScore = Math.min(100, score);
  const band: FraudAssessment["band"] =
    riskScore >= 75
      ? "Critical risk indicators"
      : riskScore >= 50
      ? "High risk indicators"
      : riskScore >= 25
      ? "Caution"
      : "Lower observed risk";

  const recommendation =
    riskScore >= 50
      ? "Do not pay any fees or share OTP/banking details. Report this listing for human moderation."
      : riskScore >= 25
      ? "Verify the company domain and official website before applying."
      : "No major deterministic fraud indicators detected. Always verify recruiter identity.";

  return { riskScore, band, indicators, recommendation };
}
