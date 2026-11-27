import { Router, Request, Response } from 'express';
import { CreateAuditLogSchema, AuditLogRecord } from '../shared/schemas.js';
import { requireAuth } from '../middleware/authMiddleware.js';

export const auditLogsRouter = Router();

// In-memory store for aggregate count audit receipts (Zero Raw PII)
const inMemoryAuditLogs = new Map<string, AuditLogRecord[]>();

// GET /api/audit-logs
auditLogsRouter.get('/', requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const userLogs = inMemoryAuditLogs.get(userId) || [];
  return res.json({ auditLogs: userLogs });
});

// POST /api/audit-logs
// Strictly enforces aggregate counts only - zero raw PII
auditLogsRouter.post('/', requireAuth, async (req: Request, res: Response) => {
  const parseResult = CreateAuditLogSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      details: parseResult.error.format(),
    });
  }

  const userId = req.user!.id;
  const input = parseResult.data;

  const newRecord: AuditLogRecord = {
    ...input,
    id: crypto.randomUUID(),
    user_id: userId,
    created_at: new Date().toISOString(),
  };

  const existing = inMemoryAuditLogs.get(userId) || [];
  inMemoryAuditLogs.set(userId, [newRecord, ...existing]);

  return res.status(201).json({ auditLog: newRecord });
});
