import { z } from 'zod';

export const PiiCategoryEnum = z.enum([
  'EMAIL',
  'PHONE',
  'IP_ADDRESS',
  'IN_PAN',
  'IN_AADHAAR',
  'CREDIT_CARD',
]);

export type PiiCategory = z.infer<typeof PiiCategoryEnum>;

export const RedactionModeEnum = z.enum([
  'FULL_MASK',
  'PARTIAL_MASK',
  'PSEUDONYMIZE',
]);

export type RedactionMode = z.infer<typeof RedactionModeEnum>;

export const DocumentDomainEnum = z.enum([
  'APPLICATION_LOGS',
  'SUPPORT_TICKETS',
  'HR_RESUMES',
  'CLINICAL_NOTES',
  'TABULAR_CSV',
]);

export type DocumentDomain = z.infer<typeof DocumentDomainEnum>;

export const CategoryCountsSchema = z.object({
  EMAIL: z.number().int().min(0),
  PHONE: z.number().int().min(0),
  IP_ADDRESS: z.number().int().min(0),
  IN_PAN: z.number().int().min(0),
  IN_AADHAAR: z.number().int().min(0),
  CREDIT_CARD: z.number().int().min(0),
});

export type CategoryCounts = z.infer<typeof CategoryCountsSchema>;

export const EnabledCategoriesSchema = z.object({
  EMAIL: z.boolean(),
  PHONE: z.boolean(),
  IP_ADDRESS: z.boolean(),
  IN_PAN: z.boolean(),
  IN_AADHAAR: z.boolean(),
  CREDIT_CARD: z.boolean(),
});

export type EnabledCategories = z.infer<typeof EnabledCategoriesSchema>;

export const FullMaskStyleEnum = z.enum(['CATEGORY_TAG', 'UNIFORM_BLOCK']);
export type FullMaskStyle = z.infer<typeof FullMaskStyleEnum>;

export const SanitizationConfigSchema = z.object({
  mode: RedactionModeEnum,
  enabledCategories: EnabledCategoriesSchema,
  strictLuhn: z.boolean(),
  strictVerhoeff: z.boolean(),
  preserveCsvStructure: z.boolean(),
  fullMaskStyle: FullMaskStyleEnum,
  customPrefixMap: z.record(PiiCategoryEnum, z.string()),
});

export type SanitizationConfig = z.infer<typeof SanitizationConfigSchema>;

export const CreatePresetSchema = z.object({
  name: z.string().trim().min(2).max(80),
  domain: DocumentDomainEnum,
  redaction_mode: RedactionModeEnum,
  enabled_categories: EnabledCategoriesSchema,
  strict_luhn: z.boolean(),
  strict_verhoeff: z.boolean(),
  preserve_csv_structure: z.boolean(),
  full_mask_style: FullMaskStyleEnum,
});

export type CreatePresetInput = z.infer<typeof CreatePresetSchema>;

export interface SanitizationPresetRecord {
  id: string;
  user_id: string;
  name: string;
  domain: DocumentDomain;
  redaction_mode: RedactionMode;
  enabled_categories: EnabledCategories;
  strict_luhn: boolean;
  strict_verhoeff: boolean;
  preserve_csv_structure: boolean;
  full_mask_style: FullMaskStyle;
  created_at: string;
  updated_at: string;
}

// Strictly forbids raw document text from ever entering the audit payload
export const CreateAuditLogSchema = z.object({
  session_label: z.string().trim().min(1).max(100),
  document_domain: DocumentDomainEnum,
  file_format: z.enum(['TEXT', 'TXT', 'CSV']),
  redaction_mode: RedactionModeEnum,
  total_characters: z.number().int().min(0),
  total_entities_redacted: z.number().int().min(0),
  false_positives_filtered: z.number().int().min(0),
  category_counts: CategoryCountsSchema,
  processing_time_ms: z.number().min(0),
  ai_compliance_summary: z.string().max(1500).optional(),
}).strict();

export type CreateAuditLogInput = z.infer<typeof CreateAuditLogSchema>;

export interface AuditLogRecord {
  id: string;
  user_id: string;
  session_label: string;
  document_domain: DocumentDomain;
  file_format: 'TEXT' | 'TXT' | 'CSV';
  redaction_mode: RedactionMode;
  total_characters: number;
  total_entities_redacted: number;
  false_positives_filtered: number;
  category_counts: CategoryCounts;
  processing_time_ms: number;
  ai_compliance_summary?: string;
  created_at: string;
}

export const GenerateSyntheticRequestSchema = z.object({
  domain: DocumentDomainEnum,
  format: z.enum(['TEXT', 'CSV']),
  rowCount: z.number().int().min(3).max(25).default(8),
}).strict();

export type GenerateSyntheticRequest = z.infer<typeof GenerateSyntheticRequestSchema>;

export const ComplianceBriefRequestSchema = z.object({
  document_domain: DocumentDomainEnum,
  redaction_mode: RedactionModeEnum,
  category_counts: CategoryCountsSchema,
  false_positives_filtered: z.number().int().min(0),
}).strict();

export type ComplianceBriefRequest = z.infer<typeof ComplianceBriefRequestSchema>;

export interface ComplianceBriefResponse {
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  applicableFrameworks: string[];
  executiveSummary: string;
  remediationAdvice: string;
  sourceEngine?: 'GEMINI_2_5_FLASH' | 'LOCAL_COMPLIANCE_RULES_ENGINE';
}

export interface SyntheticDatasetResponse {
  title: string;
  domain: DocumentDomain;
  format: 'TEXT' | 'CSV';
  syntheticContent: string;
  sourceEngine?: 'GEMINI_2_5_FLASH' | 'LOCAL_SYNTHETIC_ENGINE';
  embeddedEntityManifest: {
    EMAIL: number;
    PHONE: number;
    IP_ADDRESS: number;
    IN_PAN: number;
    IN_AADHAAR: number;
    CREDIT_CARD: number;
    INTENTIONAL_FALSE_POSITIVES: number;
  };
}
