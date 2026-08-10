import { Router } from "express";
import {
  getGlobalLeaderboard,
  getGameLeaderboard,
  getEventLeaderboard,
  getTeamLeaderboard
} from "../controllers/leaderboard.controller";

const router = Router();

// Leaderboards are public (read-only, no per-user data).
// Define routes
router.get("/global", getGlobalLeaderboard);
router.get("/game/:game", getGameLeaderboard);
router.get("/event/:eventId", getEventLeaderboard);
router.get("/team/:teamId", getTeamLeaderboard);

export default router;
