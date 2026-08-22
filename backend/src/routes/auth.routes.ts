import { Router } from "express";
import { 
  login, 
  register, 
  logout, 
  logoutAll, 
  getMe, 
  refreshToken,
  logoutWithBlacklist,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification
} from "../controllers/auth.controller";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();

// Public routes
router.post("/signup", register);
router.post("/login", login);
router.post("/refresh-token", refreshToken);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/verify-email", verifyEmail);
router.post("/resend-verification", resendVerification);

// Protected routes (require authentication)
router.get("/me", requireAuth, getMe);
router.post("/logout", requireAuth, logout);
router.post("/logout-all", requireAuth, logoutAll);
router.post("/logout-secure", requireAuth, logoutWithBlacklist); // Optional secure logout

export default router;
