import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const parseQuery = (req: Request) => {
  const limit = parseInt(req.query.limit as string) || 100;
  const minScore = parseInt(req.query.minScore as string) || 0;
  const sortBy = (req.query.sortBy as string) || "score";

  return { limit, minScore, sortBy };
};

export const getGlobalLeaderboard = async (req: Request, res: Response) => {
  const { limit, minScore, sortBy } = parseQuery(req);

  const players = await prisma.playerStat.findMany({
    where: { score: { gte: minScore } },
    orderBy: { [sortBy]: "desc" },
    take: limit,
    include: { 
      user: {
        select: {
          id: true,
          username: true,
          email: true,
          role: true,
          createdAt: true,
          updatedAt: true
        }
      } 
    },
  });

  res.json(players);
};

export const getGameLeaderboard = async (req: Request, res: Response) => {
  const { limit, minScore, sortBy } = parseQuery(req);
  const { game } = req.params;

  const players = await prisma.playerStat.findMany({
    where: { game, score: { gte: minScore } },
    orderBy: { [sortBy]: "desc" },
    take: limit,
    include: { 
      user: {
        select: {
          id: true,
          username: true,
          email: true,
          role: true,
          createdAt: true,
          updatedAt: true
        }
      } 
    },
  });

  res.json(players);
};

export const getEventLeaderboard = async (req: Request, res: Response) => {
  const { limit, minScore, sortBy } = parseQuery(req);
  const { eventId } = req.params;

  const players = await prisma.playerStat.findMany({
    where: { eventId, score: { gte: minScore } }, // only if you track eventId
    orderBy: { [sortBy]: "desc" },
    take: limit,
    include: { 
      user: {
        select: {
          id: true,
          username: true,
          email: true,
          role: true,
          createdAt: true,
          updatedAt: true
        }
      } 
    },
  });

  res.json(players);
};

export const getTeamLeaderboard = async (req: Request, res: Response) => {
  const { limit, minScore, sortBy } = parseQuery(req);
  const { teamId } = req.params;

  const players = await prisma.playerStat.findMany({
    where: {
      teamId,
      score: { gte: minScore },
    },
    orderBy: { [sortBy]: "desc" },
    take: limit,
    include: { 
      user: {
        select: {
          id: true,
          username: true,
          email: true,
          role: true,
          createdAt: true,
          updatedAt: true
        }
      } 
    },
  });

  res.json(players);
};
