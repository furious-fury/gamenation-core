import { Router } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import {
  getGlobalLeaderboard,
  getGameLeaderboard,
  getEventLeaderboard,
  getTeamLeaderboard
} from "../controllers/leaderboard.controller";

const router = Router();

// Protect all leaderboard routes
router.use(requireAuth);

// Define routes
router.get("/global", getGlobalLeaderboard);
router.get("/game/:game", getGameLeaderboard);
router.get("/event/:eventId", getEventLeaderboard);
router.get("/team/:teamId", getTeamLeaderboard);

export default router;
