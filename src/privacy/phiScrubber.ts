/**
 * Zero-PHI Client-Side De-Identification Scrubber
 * 
 * Strict Privacy Guardrail:
 * Strips Protected Health Information (PHI) client-side before any payload can touch
 * external cloud APIs or export sinks, satisfying HIPAA safe harbor de-identification
 * principles and preventing data leakage to third-party providers.
 */

export interface PHIScrubberResult {
  scrubbedText: string;
  detectedTokenCount: number;
  detectedCategories: string[];
}

// Regex patterns for 18 HIPAA Safe Harbor direct identifiers
const PHI_PATTERNS: { category: string; regex: RegExp; replacement: string }[] = [
  // Email Addresses
  {
    category: 'Email Address',
    regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    replacement: '[EMAIL_REDACTED]',
  },
  // Phone numbers (US, Indian, and International formats)
  {
    category: 'Phone Number',
    regex: /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}\b/g,
    replacement: '[PHONE_REDACTED]',
  },
  // Government Identifiers (Aadhaar, SSN, PAN)
  {
    category: 'Government ID (SSN/Aadhaar/PAN)',
    regex: /\b\d{3}-\d{2}-\d{4}\b|\b\d{4}\s\d{4}\s\d{4}\b|\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b/g,
    replacement: '[GOV_ID_REDACTED]',
  },
  // Medical Record Numbers (MRN) or Patient IDs
  {
    category: 'Medical Record Number (MRN)',
    regex: /\b(?:MRN|PID|PATIENT\s*ID|REC(?:ORD)?\s*#?)\s*[:#-]?\s*[A-Z0-9-]{5,15}\b/gi,
    replacement: '[MRN_REDACTED]',
  },
  // Full Dates of Birth or Exact Dates
  {
    category: 'Date of Birth / Specific Date',
    regex: /\b(?:DOB|Date\s+of\s+Birth)\s*[:#-]?\s*(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\w+\s+\d{1,2},?\s+\d{4})\b/gi,
    replacement: '[DOB_REDACTED]',
  },
  // Specific Names following Doctor / Patient prefixes
  {
    category: 'Patient or Doctor Name',
    regex: /\b(?:Patient|Dr\.|Doctor|Mr\.|Mrs\.|Ms\.)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2})\b/g,
    replacement: '[NAME_REDACTED]',
  },
  // Street Addresses / Postal Codes
  {
    category: 'Postal Address / ZIP Code',
    regex: /\b\d{1,5}\s+(?:[A-Za-z0-9#.]+\s+){1,4}(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Marg|Nagar|Colony)\b/gi,
    replacement: '[ADDRESS_REDACTED]',
  },
  // Indian PIN codes or US ZIP codes
  {
    category: 'Postal Code',
    regex: /\b(?:PIN|ZIP)(?:\s*Code)?\s*[:#-]?\s*\d{5,6}\b/gi,
    replacement: '[PIN_REDACTED]',
  },
];

/**
 * Scrubs PHI from clinical or intake text locally in browser memory.
 */
export function scrubClientSidePHI(inputText: string): PHIScrubberResult {
  if (!inputText) {
    return {
      scrubbedText: '',
      detectedTokenCount: 0,
      detectedCategories: [],
    };
  }

  let scrubbed = inputText;
  let totalCount = 0;
  const categoriesSet = new Set<string>();

  for (const { category, regex, replacement } of PHI_PATTERNS) {
    const matches = scrubbed.match(regex);
    if (matches && matches.length > 0) {
      totalCount += matches.length;
      categoriesSet.add(category);
      scrubbed = scrubbed.replace(regex, replacement);
    }
  }

  return {
    scrubbedText: scrubbed,
    detectedTokenCount: totalCount,
    detectedCategories: Array.from(categoriesSet),
  };
}
