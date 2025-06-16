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
  updateUserRole,
  getAllUsers,
  deleteUser
} from '../controllers/admin.controller';
import { requireAdmin, requireStrictAdmin } from '../middlewares/admin.middleware';

const router = Router();

// Admin dashboard statistics (both admin and moderator can access)
router.get('/stats', requireAdmin, getAdminStats);

// Achievement management routes (admin only)
router.get('/achievements', requireAdmin, getAllAchievementsAdmin);
router.put('/achievements/:id/approve', requireAdmin, approveAchievement);
router.put('/achievements/:id/reject', requireAdmin, rejectAchievement);
router.put('/achievements/:id', requireAdmin, updateAchievement);

// Achievement management routes (strict admin only)
router.delete('/achievements/:id', requireStrictAdmin, deleteAchievement);

// Soft achievement management routes (admin only)
router.get('/soft-achievements', requireAdmin, getAllSoftAchievementsAdmin);
router.put('/soft-achievements/:id', requireAdmin, updateSoftAchievement);

// Soft achievement management routes (strict admin only)
router.delete('/soft-achievements/:id', requireStrictAdmin, deleteSoftAchievement);

// Nomination management routes (admin only)
router.get('/soft-achievements/nominations', requireAdmin, getAllNominationsAdmin);
router.put('/soft-achievements/nominations/:id', requireAdmin, updateNomination);

// Nomination management routes (strict admin only)
router.delete('/soft-achievements/nominations/:id', requireAdmin, deleteNomination);

// User management routes (strict admin only)
router.get('/users', requireStrictAdmin, getAllUsers);
router.put('/users/:id/role', requireStrictAdmin, updateUserRole);
router.delete('/users/:id', requireStrictAdmin, deleteUser);

export default router;