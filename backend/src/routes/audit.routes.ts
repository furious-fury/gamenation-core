import { Router } from 'express';
import { requireAdmin } from '../middlewares/admin.middleware';
import { getAuditLogs } from '../middlewares/audit.middleware';
import { AuditController } from '../controllers/audit.controller';

const router = Router();

//
router.get('/logs', requireAdmin, getAuditLogs);

//
router.get('/entity/:entityType/:entityId', requireAdmin, AuditController.getEntityAuditLogs);

export default router;
