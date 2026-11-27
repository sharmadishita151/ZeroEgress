import { Router, Request, Response } from 'express';
import {
  GenerateSyntheticRequestSchema,
  ComplianceBriefRequestSchema,
} from '../shared/schemas.js';
import { generateSyntheticDataset, generateComplianceBrief } from '../services/aiService.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

export const aiRouter = Router();

// POST /api/ai/generate-synthetic
aiRouter.post('/generate-synthetic', optionalAuth, async (req: Request, res: Response) => {
  const parseResult = GenerateSyntheticRequestSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      details: parseResult.error.format(),
    });
  }

  try {
    const dataset = await generateSyntheticDataset(parseResult.data);
    return res.json(dataset);
  } catch (err: any) {
    return res.status(500).json({
      error: 'AI_SYNTHESIS_FAILED',
      message: err.message || 'Failed to generate synthetic test dataset.',
    });
  }
});

// POST /api/ai/compliance-brief
aiRouter.post('/compliance-brief', optionalAuth, async (req: Request, res: Response) => {
  const parseResult = ComplianceBriefRequestSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      details: parseResult.error.format(),
    });
  }

  try {
    const brief = await generateComplianceBrief(parseResult.data);
    return res.json(brief);
  } catch (err: any) {
    return res.status(500).json({
      error: 'AI_COMPLIANCE_FAILED',
      message: err.message || 'Failed to generate compliance brief.',
    });
  }
});
