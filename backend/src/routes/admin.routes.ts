import { Router } from 'express';
import {
  approveAchievement,
  rejectAchievement,
  getAdminStats,
  getAllAchievementsAdmin,
  getAllSoftAchievementsAdmin,
  updateSoftAchievement,
  deleteSoftAchievement,
  getAllNominationsAdmin,
  updateNomination,
  deleteNomination,
  updateAchievement,
  deleteAchievement,
} from '../controllers/admin.controller';
import { requireAdmin, requireStrictAdmin } from '../middlewares/admin.middleware';

const router = Router();

// Admin dashboard statistics (both admin and moderator can access)
router.get('/stats', requireAdmin, getAdminStats);

// Achievement management routes
router.get('/achievements', requireAdmin, getAllAchievementsAdmin);
router.put('/achievements/:id/approve', requireAdmin, approveAchievement);
router.put('/achievements/:id/reject', requireAdmin, rejectAchievement);
router.delete('/achievements/:id', requireStrictAdmin, deleteAchievement);
router.put('/achievements/:id', requireAdmin, updateAchievement);

// Soft achievement management routes (admin only)
router.get('/soft-achievements', requireAdmin, getAllSoftAchievementsAdmin);
router.put('/soft-achievements/:id', requireAdmin, updateSoftAchievement);
router.delete('/soft-achievements/:id', requireStrictAdmin, deleteSoftAchievement);

// Nomination management routes (admin only)
router.get('/soft-achievements/nominations', requireAdmin, getAllNominationsAdmin);
router.put('/soft-achievements/nominations/:id', requireAdmin, updateNomination);
router.delete('/soft-achievements/nominations/:id', requireAdmin, deleteNomination);

// Future admin-only routes (strict admin access)
// router.get('/users', requireStrictAdmin, getAllUsers);
// router.put('/users/:id/role', requireStrictAdmin, updateUserRole);

export default router;
