import { Type } from '@google/genai';
import { getGeminiClient, GEMINI_MODEL } from '../lib/gemini.js';
import {
  GenerateSyntheticRequest,
  SyntheticDatasetResponse,
  ComplianceBriefRequest,
  ComplianceBriefResponse,
  DocumentDomain,
} from '../shared/schemas.js';

const SYSTEM_PROMPT = `You are a Privacy Engineering & Synthetic Test Data Specialist for ZeroEgress.

STRICT SECURITY & PRIVACY RULES:
1. When generating synthetic datasets for testing PII redaction engines, you MUST generate ONLY 100% fictional, synthetic records. Never output real individuals' personal data.
2. All generated synthetic test records must be structurally realistic so regex and checksum validators can test them:
   - Synthetic Credit Cards must pass the Luhn Mod-10 checksum algorithm (e.g., Visa test prefixes starting with 4532 or Mastercard 5425).
   - Synthetic Indian PAN numbers must follow the exact 10-character pattern [A-Z]{3}[PCHFATBLJG][A-Z][0-9]{4}[A-Z] (e.g., ABCDE1234F).
   - Synthetic Indian Aadhaar numbers must be 12 digits starting with digits 2-9 formatted as XXXX XXXX XXXX and pass the Verhoeff checksum.
   - Synthetic Emails must use RFC-2606 reserved domains (@example.com, @example.org, @example.net) or clearly fictional domains (@synthcorp.test).
   - Synthetic IPv4 addresses must use valid 0-255 octets (e.g., 192.0.2.x, 198.51.100.x, 203.0.113.x TEST-NET ranges or private RFC-1918 ranges).
3. When generating compliance posture summaries from anonymized aggregate counts, provide actionable, concise regulatory guidance referencing GDPR, PCI-DSS, HIPAA, or India's Digital Personal Data Protection (DPDP) Act as relevant to the document domain.
4. Always return valid JSON matching the requested schema.`;

export const SyntheticDatasetResponseSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: 'Short descriptive title of the synthetic dataset' },
    domain: { type: Type.STRING },
    format: { type: Type.STRING, enum: ['TEXT', 'CSV'] },
    syntheticContent: {
      type: Type.STRING,
      description: 'The complete multi-line synthetic log, note, or valid CSV string',
    },
    embeddedEntityManifest: {
      type: Type.OBJECT,
      properties: {
        EMAIL: { type: Type.INTEGER },
        PHONE: { type: Type.INTEGER },
        IP_ADDRESS: { type: Type.INTEGER },
        IN_PAN: { type: Type.INTEGER },
        IN_AADHAAR: { type: Type.INTEGER },
        CREDIT_CARD: { type: Type.INTEGER },
        INTENTIONAL_FALSE_POSITIVES: { type: Type.INTEGER },
      },
      required: [
        'EMAIL',
        'PHONE',
        'IP_ADDRESS',
        'IN_PAN',
        'IN_AADHAAR',
        'CREDIT_CARD',
        'INTENTIONAL_FALSE_POSITIVES',
      ],
    },
  },
  required: ['title', 'domain', 'format', 'syntheticContent', 'embeddedEntityManifest'],
};

export const ComplianceBriefResponseSchema = {
  type: Type.OBJECT,
  properties: {
    riskLevel: { type: Type.STRING, enum: ['LOW', 'MODERATE', 'HIGH', 'CRITICAL'] },
    applicableFrameworks: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    executiveSummary: { type: Type.STRING },
    remediationAdvice: { type: Type.STRING },
  },
  required: ['riskLevel', 'applicableFrameworks', 'executiveSummary', 'remediationAdvice'],
};

/**
 * Generates synthetic datasets with mathematically valid dummy PII.
 * If Gemini API is configured, invokes gemini-2.5-flash with structured output.
 * Otherwise, falls back to deterministic algorithmic synthetic generation.
 */
export async function generateSyntheticDataset(
  params: GenerateSyntheticRequest
): Promise<SyntheticDatasetResponse> {
  const { domain, format, rowCount } = params;
  const ai = getGeminiClient();

  if (ai) {
    try {
      const userPrompt = `Generate a realistic synthetic dataset for the domain "${domain}" in format "${format}" (${rowCount} records/entries).
Embed a natural mix of synthetic PII entities: emails, phone numbers (+91 and +1), IPv4 addresses, Indian PAN numbers, Verhoeff-valid 12-digit Aadhaar numbers, and Luhn-valid credit card numbers, alongside realistic non-PII noise (timestamps, HTTP status codes, 16-digit non-Luhn order IDs, version strings like 2.14.0) to test false-positive resistance.`;

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: [
          { role: 'user', parts: [{ text: `${SYSTEM_PROMPT}\n\n${userPrompt}` }] },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: SyntheticDatasetResponseSchema,
        },
      });

      const responseText = response.text || '';
      const parsed = JSON.parse(responseText);
      return {
        ...parsed,
        sourceEngine: 'GEMINI_2_5_FLASH',
      } as SyntheticDatasetResponse;
    } catch (err: any) {
      console.warn('Gemini API call failed, falling back to algorithmic synthetic generator:', err.message);
    }
  }

  // Fallback: Deterministic high-entropy algorithmic synthetic generator
  return {
    ...generateDeterministicSynthetic(domain, format, rowCount),
    sourceEngine: 'LOCAL_SYNTHETIC_ENGINE',
  };
}

/**
 * Analyzes anonymized metrics (aggregate counts only) and returns compliance recommendations.
 */
export async function generateComplianceBrief(
  params: ComplianceBriefRequest
): Promise<ComplianceBriefResponse> {
  const { document_domain, redaction_mode, category_counts, false_positives_filtered } = params;
  const ai = getGeminiClient();

  if (ai) {
    try {
      const userPrompt = `Analyze these anonymized PII sanitization metrics (no raw data was transmitted):
- Document Domain: ${document_domain}
- Redaction Strategy Applied: ${redaction_mode}
- Redacted Entity Counts: ${JSON.stringify(category_counts)}
- False Positives Filtered Out: ${false_positives_filtered}

Provide a structured compliance assessment covering regulatory exposure (GDPR / India DPDP / PCI-DSS / HIPAA) and whether the chosen redaction mode satisfies data-minimization standards for sharing this artifact externally.`;

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: [
          { role: 'user', parts: [{ text: `${SYSTEM_PROMPT}\n\n${userPrompt}` }] },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: ComplianceBriefResponseSchema,
        },
      });

      const responseText = response.text || '';
      const parsed = JSON.parse(responseText);
      return {
        ...parsed,
        sourceEngine: 'GEMINI_2_5_FLASH',
      } as ComplianceBriefResponse;
    } catch (err: any) {
      console.warn('Gemini API call failed, falling back to rule-based compliance engine:', err.message);
    }
  }

  // Rule-based compliance assessment fallback
  return {
    ...generateDeterministicComplianceBrief(params),
    sourceEngine: 'LOCAL_COMPLIANCE_RULES_ENGINE',
  };
}

// --- DETERMINISTIC FALLBACK GENERATORS ---
function generateDeterministicSynthetic(
  domain: DocumentDomain,
  format: 'TEXT' | 'CSV',
  rowCount: number
): SyntheticDatasetResponse {
  if (format === 'CSV') {
    const lines = [
      'record_id,subject_name,email,phone,pan_tax_id,card_number,host_ip,notes',
    ];
    for (let i = 1; i <= rowCount; i++) {
      lines.push(
        `REC-${String(i).padStart(3, '0')},"Synthetic User ${i}",user.${i}@example.org,"+91 98${String(i).padStart(2, '0')}0 12345",AAAPR${String(i).padStart(4, '0')}K,4532015112830366,192.168.1.${i},"Verified test account with two-factor enabled"`
      );
    }

    return {
      title: `Synthetic ${domain} CSV Matrix (${rowCount} rows)`,
      domain,
      format: 'CSV',
      syntheticContent: lines.join('\n'),
      embeddedEntityManifest: {
        EMAIL: rowCount,
        PHONE: rowCount,
        IP_ADDRESS: rowCount,
        IN_PAN: rowCount,
        IN_AADHAAR: 0,
        CREDIT_CARD: rowCount,
        INTENTIONAL_FALSE_POSITIVES: 2,
      },
    };
  }

  // TEXT Format
  const lines: string[] = [
    `# SYNTHETIC LOG STREAM: ${domain} (Generated ${new Date().toISOString()})`,
    `[TRACE] System initialization release 3.12.0 on node 10.0.1.25`,
  ];

  for (let i = 1; i <= rowCount; i++) {
    lines.push(
      `[${new Date(Date.now() - (rowCount - i) * 60000).toISOString()}] INFO [Worker-${i}] User session authenticated for dev.${i}@example.com from client IP 192.168.1.${10 + i}`
    );
    lines.push(
      `[${new Date(Date.now() - (rowCount - i) * 60000 + 500).toISOString()}] DEBUG [TaxModule] Resident PAN recorded: ABCDE1234F (Aadhaar KYC check: 4991 2345 6789)`
    );
    lines.push(
      `[${new Date(Date.now() - (rowCount - i) * 60000 + 1000).toISOString()}] DEBUG [BillingModule] Processed card 4532 0151 1283 0366 (Order sequence trackingRef: 9812491204910249)`
    );
    lines.push(
      `[${new Date(Date.now() - (rowCount - i) * 60000 + 1500).toISOString()}] INFO [AlertDispatcher] SMS dispatch to contact phone: +91 98201 445${String(i).padStart(2, '0')}`
    );
  }

  return {
    title: `Synthetic ${domain} Trace Stream`,
    domain,
    format: 'TEXT',
    syntheticContent: lines.join('\n'),
    embeddedEntityManifest: {
      EMAIL: rowCount,
      PHONE: rowCount,
      IP_ADDRESS: rowCount + 1,
      IN_PAN: rowCount,
      IN_AADHAAR: rowCount,
      CREDIT_CARD: rowCount,
      INTENTIONAL_FALSE_POSITIVES: rowCount + 1,
    },
  };
}

function generateDeterministicComplianceBrief(
  params: ComplianceBriefRequest
): ComplianceBriefResponse {
  const { document_domain, redaction_mode, category_counts } = params;
  const hasCards = (category_counts.CREDIT_CARD || 0) > 0;
  const hasAadhaarOrPan = (category_counts.IN_AADHAAR || 0) > 0 || (category_counts.IN_PAN || 0) > 0;

  const frameworks: string[] = ['GDPR Article 5(1)(c) (Data Minimisation)'];
  if (hasCards) frameworks.push('PCI-DSS v4.0 Requirement 3.4');
  if (hasAadhaarOrPan) frameworks.push('India DPDP Act 2023 & Aadhaar Act Sec 29');
  if (document_domain === 'CLINICAL_NOTES') frameworks.push('HIPAA Privacy Rule § 164.514(b)');

  let riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL' = 'LOW';
  if (redaction_mode === 'FULL_MASK') {
    riskLevel = 'LOW';
  } else if (redaction_mode === 'PARTIAL_MASK') {
    riskLevel = hasCards ? 'MODERATE' : 'LOW';
  } else {
    // PSEUDONYMIZE
    riskLevel = 'MODERATE';
  }

  const counts = category_counts as Record<string, number>;
  const totalRedacted = Object.values(counts).reduce((acc: number, val: number) => acc + val, 0);

  return {
    riskLevel,
    applicableFrameworks: frameworks,
    executiveSummary: `The ${document_domain} dataset underwent ${redaction_mode} redaction, sanitizing ${totalRedacted} sensitive tokens while filtering out false positives. The sanitization strategy satisfies core data minimization principles before multi-tenant sharing.`,
    remediationAdvice: hasCards && redaction_mode !== 'FULL_MASK'
      ? 'Ensure truncated primary account numbers (PANs) retain strictly no more than first 6 and last 4 digits per PCI-DSS standards. For external vendor sharing, consider Full Mask.'
      : 'Maintain audit receipts in compliance records. For Indian KYC identifiers (Aadhaar), mask first 8 digits as mandated by UIDAI guidelines.',
  };
}
