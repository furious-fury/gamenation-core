import { Router } from 'express';
import { createEvent, updateEvent, deleteEvent } from '../../controllers/event.controller';
import { requireAdmin } from '../../middlewares/admin.middleware';

const router = Router();

// Apply requireAdmin to all admin event routes
router.use(requireAdmin);

// Admin event management routes - require admin/mod role
router.post('/', createEvent);
router.put('/:id', updateEvent);
router.delete('/:id', deleteEvent);

export default router;
