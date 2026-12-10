import { prisma } from '../lib/prisma';

export type PlayerProfile = {
  id: string;
  username: string;
  displayName: string | null;
  email: string;
  role: string;
  bio: string | null;
  avatar: string | null;
  socials: Array<{ platform: string; url: string }>;
  createdAt: Date;
  stats: {
    totalGames: number;
    totalWins: number;
    totalLosses: number;
    totalKills: number;
    totalDeaths: number;
    totalAssists: number;
    kdRatio: number;
    winRate: number;
  };
  achievements: Array<{
    id: string;
    title: string;
    description: string | null;
    game: string;
    category: string;
    status: string;
    createdAt: Date;
  }>;
  teams: Array<{
    id: string;
    name: string;
    joinedAt: Date;
  }>;
  events: Array<{
    id: string;
    name: string;
    startDate: Date;
    endDate: Date | null;
    game: string;
  }>;
  recentActivity: Array<{
    id: string;
    action: string;
    entityType: string;
    entityId: string;
    timestamp: Date;
  }>;
};

export class PlayerService {
  /**
   * Get player profile by user ID
   */
  static async getPlayerProfile(userId: string): Promise<PlayerProfile> {
    // Get user with related data in parallel
    const [user, stats, achievements, events, teams, recentActivity] = await Promise.all([
      // Get user data
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          username: true,
          displayName: true,
          email: true,
          role: true,
          bio: true,
          avatar: true,
          socials: { select: { platform: true, url: true } },
          createdAt: true,
        },
      }),
      
      // Get player stats
      prisma.playerStat.aggregate({
        where: { userId },
        _sum: {
          kills: true,
          deaths: true,
          assists: true,
          wins: true,
          losses: true,
          score: true,
        },
        _count: {
          _all: true,
        },
      }),
      
      // Get achievements
      prisma.achievement.findMany({
        where: { 
          userId,
          status: 'APPROVED',
        },
        select: {
          id: true,
          title: true,
          description: true,
          status: true,
          createdAt: true,
          game: {
            select: {
              title: true,
            },
          },
          category: {
            select: {
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        take: 10,
      }),
      
      // Get events the player participated in
      prisma.event.findMany({
        where: {
          userId,
        },
        select: {
          id: true,
          name: true,
          startDate: true,
          endDate: true,
          game: {
            select: {
              title: true,
            },
          },
        },
        orderBy: {
          startDate: 'desc',
        },
        take: 5,
      }),
      
      // Get teams the player is in
      prisma.team.findMany({
        where: {
          PlayerStat: {
            some: { userId },
          },
        },
        select: {
          id: true,
          name: true,
          PlayerStat: {
            where: { userId },
            select: { createdAt: true },
            take: 1,
          },
        },
        distinct: ['id'],
      }),
      
      // Get recent activity
      prisma.auditLog.findMany({
        where: {
          userId,
          entityId: { not: null },
        },
        select: {
          id: true,
          action: true,
          entityType: true,
          entityId: true,
          createdAt: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
        take: 10,
      }),
    ]);

    if (!user) {
      throw new Error('User not found');
    }

    // Calculate derived stats
    const totalGames = stats._count._all || 0;
    const totalWins = stats._sum?.wins || 0;
    const totalLosses = stats._sum?.losses || 0;
    const totalKills = stats._sum?.kills || 0;
    const totalDeaths = stats._sum?.deaths || 0;
    const totalAssists = stats._sum?.assists || 0;
    
    const kdRatio = totalDeaths > 0 ? totalKills / totalDeaths : totalKills;
    const winRate = totalGames > 0 ? (totalWins / totalGames) * 100 : 0;

    // Format teams data
    const formattedTeams = teams.map(team => ({
      id: team.id,
      name: team.name,
      joinedAt: team.PlayerStat[0]?.createdAt || new Date(),
    }));

    // Format achievements data
    const formattedAchievements = achievements.map(achievement => ({
      id: achievement.id,
      title: achievement.title,
      description: achievement.description,
      game: achievement.game.title,
      category: achievement.category.name,
      status: achievement.status,
      createdAt: achievement.createdAt,
    }));

    // Format events data
    const formattedEvents = events.map(event => ({
      id: event.id,
      name: event.name,
      startDate: event.startDate,
      endDate: event.endDate,
      game: event.game.title,
    }));

    // Format recent activity and filter out any null entityIds
    const formattedActivity = recentActivity
      .filter(activity => activity.entityId !== null)
      .map(activity => ({
        id: activity.id,
        action: activity.action,
        entityType: activity.entityType,
        entityId: activity.entityId as string, // We've filtered out nulls
        timestamp: activity.createdAt,
      }));

    return {
      ...user,
      stats: {
        totalGames,
        totalWins,
        totalLosses,
        totalKills,
        totalDeaths,
        totalAssists,
        kdRatio: parseFloat(kdRatio.toFixed(2)),
        winRate: parseFloat(winRate.toFixed(1)),
      },
      achievements: formattedAchievements,
      teams: formattedTeams,
      events: formattedEvents,
      recentActivity: formattedActivity,
    };
  }

  /**
   * Get player stats by game
   */
  static async getPlayerGameStats(userId: string, gameId: string) {
    // Get total games count
    const totalGames = await prisma.playerStat.count({
      where: { 
        userId,
        gameId,
      },
    });

    // Get aggregated sums
    const sums = await prisma.playerStat.aggregate({
      where: { 
        userId,
        gameId,
      },
      _sum: {
        kills: true,
        deaths: true,
        assists: true,
        wins: true,
        losses: true,
        score: true,
      },
    });

    // Extract sums with null checks
    const totalWins = sums._sum?.wins ?? 0;
    const totalLosses = sums._sum?.losses ?? 0;
    const totalKills = sums._sum?.kills ?? 0;
    const totalDeaths = sums._sum?.deaths ?? 0;
    const totalAssists = sums._sum?.assists ?? 0;
    const totalScore = sums._sum?.score ?? 0;
    
    // Calculate derived stats
    const kdRatio = totalDeaths > 0 ? totalKills / totalDeaths : totalKills;
    const winRate = totalGames > 0 ? (totalWins / totalGames) * 100 : 0;

    return {
      totalGames,
      totalWins,
      totalLosses,
      totalKills,
      totalDeaths,
      totalAssists,
      kdRatio: parseFloat(kdRatio.toFixed(2)),
      winRate: parseFloat(winRate.toFixed(1)),
      totalScore,
    };
  }
}
