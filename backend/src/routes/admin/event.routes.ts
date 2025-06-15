import { Router } from 'express';
import { createEvent, updateEvent, deleteEvent } from '../../controllers/event.controller';
import { requireRole } from '../../middlewares/requireRole';

const router = Router();

// Admin event management routes - require admin authentication
router.post('/', requireRole(['ADMIN', 'MODERATOR']), createEvent);
router.put('/:id', requireRole(['ADMIN', 'MODERATOR']), updateEvent);
router.delete('/:id', requireRole(['ADMIN', 'MODERATOR']), deleteEvent);

export default router;
