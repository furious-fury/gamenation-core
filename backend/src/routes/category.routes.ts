import { Router } from 'express';
import {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory
} from '../controllers/category.controller';
import { requireAuth } from '../middlewares/requireAuth';
import { requireAdmin, requireStrictAdmin } from '../middlewares/admin.middleware';

const router = Router();

// Protected routes (require authentication)
router.get('/', requireAuth, getAllCategories);

// Admin routes (require admin privileges)
router.post('/', requireAdmin, createCategory);
router.put('/:id', requireAdmin, updateCategory);
router.delete('/:id', requireStrictAdmin, deleteCategory);

export default router;
