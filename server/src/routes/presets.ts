import { Router, Request, Response } from 'express';
import { CreatePresetSchema, SanitizationPresetRecord } from '../shared/schemas.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { supabaseAdmin, isSupabaseConfigured } from '../lib/supabaseAdmin.js';

export const presetsRouter = Router();

// In-memory fallback cache when Supabase database is offline / guest mode
const inMemoryPresets = new Map<string, SanitizationPresetRecord[]>();

// GET /api/presets
presetsRouter.get('/', requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.id;

  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabaseAdmin
        .from('sanitization_presets')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (!error && data) {
        return res.json({ presets: data });
      }
    } catch {
      // Fallback to in-memory
    }
  }

  const userPresets = inMemoryPresets.get(userId) || [];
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

  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabaseAdmin
        .from('sanitization_presets')
        .insert({
          user_id: userId,
          ...input,
        })
        .select()
        .single();

      if (!error && data) {
        return res.status(201).json({ preset: data });
      }
    } catch {
      // Fallback
    }
  }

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

  if (isSupabaseConfigured) {
    try {
      const { error } = await supabaseAdmin
        .from('sanitization_presets')
        .delete()
        .eq('id', id)
        .eq('user_id', userId);

      if (!error) {
        return res.json({ success: true, deletedId: id });
      }
    } catch {
      // Fallback
    }
  }

  const existing = inMemoryPresets.get(userId) || [];
  inMemoryPresets.set(
    userId,
    existing.filter((p) => p.id !== id)
  );

  return res.json({ success: true, deletedId: id });
});
