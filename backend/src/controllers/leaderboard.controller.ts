import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

interface PaginationParams {
  page: number;
  pageSize: number;
  minScore: number;
  sortBy: string;
  skip: number;
}

const parseQuery = (req: Request): PaginationParams => {
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize as string) || 10));
  const minScore = parseInt(req.query.minScore as string) || 0;
  const sortBy = (req.query.sortBy as string) || 'score';
  const skip = (page - 1) * pageSize;

  return { page, pageSize, minScore, sortBy, skip };
};

export const getGlobalLeaderboard = async (req: Request, res: Response) => {
  try {
    const { page, pageSize, minScore, sortBy, skip } = parseQuery(req);

    // Get total count for pagination
    const totalItems = await prisma.playerStat.count({
      where: { score: { gte: minScore } },
    });

    const players = await prisma.playerStat.findMany({
      where: { score: { gte: minScore } },
      orderBy: { [sortBy]: "desc" },
      skip,
      take: pageSize,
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

    const totalPages = Math.ceil(totalItems / pageSize);

    res.json({
      data: players,
      pagination: {
        currentPage: page,
        pageSize,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1
      }
    });
  } catch (error) {
    console.error('Error fetching global leaderboard:', error);
    res.status(500).json({ message: 'Error fetching leaderboard' });
  }
};

export const getGameLeaderboard = async (req: Request, res: Response) => {
  try {
    const { page, pageSize, minScore, sortBy, skip } = parseQuery(req);
    const { game } = req.params;

    // Get total count for pagination
    const totalItems = await prisma.playerStat.count({
      where: { 
        gameId: game,
        score: { gte: minScore } 
      },
    });

    const players = await prisma.playerStat.findMany({
      where: { 
        gameId: game,
        score: { gte: minScore } 
      },
      orderBy: { [sortBy]: "desc" },
      skip,
      take: pageSize,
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

    const totalPages = Math.ceil(totalItems / pageSize);

    res.json({
      data: players,
      pagination: {
        currentPage: page,
        pageSize,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1
      }
    });
  } catch (error) {
    console.error('Error fetching game leaderboard:', error);
    res.status(500).json({ message: 'Error fetching game leaderboard' });
  }
};

export const getEventLeaderboard = async (req: Request, res: Response) => {
  try {
    const { page, pageSize, minScore, sortBy, skip } = parseQuery(req);
    const { eventId } = req.params;

    // Get total count for pagination
    const totalItems = await prisma.playerStat.count({
      where: { 
        eventId,
        score: { gte: minScore } 
      },
    });

    const players = await prisma.playerStat.findMany({
      where: { 
        eventId,
        score: { gte: minScore } 
      },
      orderBy: { [sortBy]: "desc" },
      skip,
      take: pageSize,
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

    const totalPages = Math.ceil(totalItems / pageSize);

    res.json({
      data: players,
      pagination: {
        currentPage: page,
        pageSize,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1
      }
    });
  } catch (error) {
    console.error('Error fetching event leaderboard:', error);
    res.status(500).json({ message: 'Error fetching event leaderboard' });
  }
};

export const getTeamLeaderboard = async (req: Request, res: Response) => {
  try {
    const { page, pageSize, minScore, sortBy, skip } = parseQuery(req);
    const { teamId } = req.params;

    // Get total count for pagination
    const totalItems = await prisma.playerStat.count({
      where: { 
        teamId,
        score: { gte: minScore } 
      },
    });

    const players = await prisma.playerStat.findMany({
      where: { 
        teamId,
        score: { gte: minScore } 
      },
      orderBy: { [sortBy]: "desc" },
      skip,
      take: pageSize,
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

    const totalPages = Math.ceil(totalItems / pageSize);

    res.json({
      data: players,
      pagination: {
        currentPage: page,
        pageSize,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1
      }
    });
  } catch (error) {
    console.error('Error fetching team leaderboard:', error);
    res.status(500).json({ message: 'Error fetching team leaderboard' });
  }
};
