import { Router, Request, Response } from 'express';
import { CreatePresetSchema, SanitizationPresetRecord } from '../shared/schemas.js';
import { requireAuth } from '../middleware/authMiddleware.js';

export const presetsRouter = Router();

// In-memory store for user policy presets
const inMemoryPresets = new Map<string, SanitizationPresetRecord[]>();

// Preload default system presets for guest user
const DEFAULT_SYSTEM_PRESETS: SanitizationPresetRecord[] = [
  {
    id: 'sys-preset-1',
    user_id: '00000000-0000-0000-0000-000000000001',
    name: 'HIPAA Clinical Strict',
    domain: 'CLINICAL_NOTES',
    redaction_mode: 'FULL_MASK',
    enabled_categories: {
      EMAIL: true,
      PHONE: true,
      IP_ADDRESS: true,
      IN_PAN: true,
      IN_AADHAAR: true,
      CREDIT_CARD: true,
    },
    strict_luhn: true,
    strict_verhoeff: true,
    preserve_csv_structure: true,
    full_mask_style: 'CATEGORY_TAG',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'sys-preset-2',
    user_id: '00000000-0000-0000-0000-000000000001',
    name: 'India DPDP Act KYC Mask',
    domain: 'SUPPORT_TICKETS',
    redaction_mode: 'PARTIAL_MASK',
    enabled_categories: {
      EMAIL: true,
      PHONE: true,
      IP_ADDRESS: false,
      IN_PAN: true,
      IN_AADHAAR: true,
      CREDIT_CARD: true,
    },
    strict_luhn: true,
    strict_verhoeff: true,
    preserve_csv_structure: true,
    full_mask_style: 'CATEGORY_TAG',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'sys-preset-3',
    user_id: '00000000-0000-0000-0000-000000000001',
    name: 'Support Log Pseudonymizer',
    domain: 'APPLICATION_LOGS',
    redaction_mode: 'PSEUDONYMIZE',
    enabled_categories: {
      EMAIL: true,
      PHONE: true,
      IP_ADDRESS: true,
      IN_PAN: false,
      IN_AADHAAR: false,
      CREDIT_CARD: true,
    },
    strict_luhn: true,
    strict_verhoeff: true,
    preserve_csv_structure: true,
    full_mask_style: 'CATEGORY_TAG',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

inMemoryPresets.set('00000000-0000-0000-0000-000000000001', DEFAULT_SYSTEM_PRESETS);

// GET /api/presets
presetsRouter.get('/', requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const userPresets = inMemoryPresets.get(userId) || DEFAULT_SYSTEM_PRESETS;
  return res.json({ presets: userPresets });
});

// POST /api/presets
presetsRouter.post('/', requireAuth, async (req: Request, res: Response) => {
  const parseResult = CreatePresetSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      details: parseResult.error.format(),
    });
  }

  const userId = req.user!.id;
  const input = parseResult.data;

  const newRecord: SanitizationPresetRecord = {
    ...input,
    id: crypto.randomUUID(),
    user_id: userId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const existing = inMemoryPresets.get(userId) || [];
  inMemoryPresets.set(userId, [newRecord, ...existing]);

  return res.status(201).json({ preset: newRecord });
});

// DELETE /api/presets/:id
presetsRouter.delete('/:id', requireAuth, async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const existing = inMemoryPresets.get(userId) || [];
  inMemoryPresets.set(
    userId,
    existing.filter((p) => p.id !== id)
  );

  return res.json({ success: true, deletedId: id });
});
