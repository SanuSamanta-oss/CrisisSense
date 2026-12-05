const PHONE_REGEX = /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}/g;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const AADHAAR_REGEX = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g;

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /disregard\s+(all\s+)?(previous|system)\s+prompt/i,
  /you\s+are\s+now\s+(a|an|in)\s+/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s*key|secret|env)/i,
  /override\s+(priority|urgency|rules)\s+to\s+critical/i,
  /system\s*:\s*return/i,
  /<\s*script[\s>]/i,
  /javascript\s*:/i,
];

export function sanitizeUntrustedText(input: string): string {
  // Strip ASCII control characters except newline/tab, and remove raw HTML angle brackets
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim();
}

export function maskPiiInText(input: string): string {
  return input
    .replace(EMAIL_REGEX, '[REDACTED_EMAIL]')
    .replace(AADHAAR_REGEX, '[REDACTED_ID]')
    .replace(PHONE_REGEX, (match) => {
      const digits = match.replace(/\D/g, '');
      if (digits.length >= 10) {
        return `[REDACTED_PHONE_${digits.slice(-2)}]`;
      }
      return match;
    });
}

export interface PromptInjectionCheck {
  detected: boolean;
  matchedPatterns: string[];
}

export function detectPromptInjection(input: string): PromptInjectionCheck {
  const matchedPatterns: string[] = [];
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(input)) {
      matchedPatterns.push(pattern.source);
    }
  }
  return {
    detected: matchedPatterns.length > 0,
    matchedPatterns,
  };
}
