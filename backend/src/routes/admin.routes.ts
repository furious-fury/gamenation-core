import { Router } from 'express';
import {
  getPendingAchievements,
  approveAchievement,
  rejectAchievement,
  getAdminStats,
  getAllAchievementsAdmin
} from '../controllers/admin.controller';
import { requireAdmin, requireStrictAdmin } from '../middlewares/admin.middleware';

const router = Router();

// Admin dashboard statistics (both admin and moderator can access)
router.get('/stats', requireAdmin, getAdminStats);

// Achievement management routes
router.get('/achievements/pending', requireAdmin, getPendingAchievements);
router.get('/achievements', requireAdmin, getAllAchievementsAdmin);
router.put('/achievements/:id/approve', requireAdmin, approveAchievement);
router.put('/achievements/:id/reject', requireAdmin, rejectAchievement);

// Future admin-only routes (strict admin access)
// router.get('/users', requireStrictAdmin, getAllUsers);
// router.put('/users/:id/role', requireStrictAdmin, updateUserRole);

export default router;
