// src/services/vote.service.ts
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface CastVoteParams {
  userId: string;
  nominationId: string;
}

interface CastVoteResult {
  id: string;
  userId: string;
  nominationId: string;
  createdAt: Date;
  user: {
    id: string;
    username: string;
  };
}

export async function castVote({ userId, nominationId }: CastVoteParams): Promise<CastVoteResult> {
  // Get nomination + related softAchievement
  const nomination = await prisma.softNomination.findUnique({
    where: { id: nominationId },
    include: { softAchievement: true },
  });

  if (!nomination) {
    throw new Error('Nomination not found.');
  }

  const now = new Date();

  if (now < nomination.softAchievement.startAt) {
    throw new Error('Voting has not started.');
  }

  if (now > nomination.softAchievement.endAt) {
    throw new Error('Voting has ended.');
  }

  // Check if user already voted for this nomination
  const existingVote = await prisma.softVote.findFirst({
    where: { userId, nominationId },
  });

  if (existingVote) {
    throw new Error('You have already voted for this nomination.');
  }

  // Create the vote
  const vote = await prisma.softVote.create({
    data: {
      userId,
      nominationId,
    },
    include: {
      user: {
        select: {
          id: true,
          username: true,
        },
      },
    },
  });

  return vote as unknown as CastVoteResult;
}

// Get vote count for a nomination
export async function getVoteCount(nominationId: string): Promise<number> {
  return prisma.softVote.count({
    where: { nominationId },
  });
}
