import { Router } from "express";
import { login, register, logout, logoutWithBlacklist } from "../controllers/auth.controller";

const router = Router();

router.post("/signup", register);
router.post("/login", login);
router.post("/logout", logout);
router.post("/logout-secure", logoutWithBlacklist); // Optional secure logout

export default router;
