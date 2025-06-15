import { PrismaClient, Role, AchievementStatus } from '@prisma/client';
import { faker } from '@faker-js/faker/locale/en';

const prisma = new PrismaClient();

// Hash password helper function
async function hashPassword(password: string): Promise<string> {
  const bcrypt = await import('bcrypt');
  return bcrypt.hash(password, 10);
}

async function main() {
  // Clear existing data
  await prisma.vote.deleteMany();
  await prisma.achievement.deleteMany();
  await prisma.softVote.deleteMany();
  await prisma.softNomination.deleteMany();
  await prisma.softAchievement.deleteMany();
  await prisma.achievementCategory.deleteMany();
  await prisma.user.deleteMany();

  // Create admin user
  const admin = await prisma.user.create({
    data: {
      email: 'admin@gamenation.com',
      username: 'admin',
      password: await hashPassword('admin123'),
      role: Role.ADMIN,
    },
  });

  // Create moderator user
  const moderator = await prisma.user.create({
    data: {
      email: 'moderator@gamenation.com',
      username: 'moderator',
      password: await hashPassword('mod123'),
      role: Role.MODERATOR,
    },
  });

  // Create regular players
  const players = await Promise.all(
    Array(8)
      .fill(0)
      .map(async (_, i) => {
        const hashedPassword = await hashPassword('password123');
        return prisma.user.create({
          data: {
            email: `player${i + 1}@gamenation.com`,
            username: `player${i + 1}`,
            password: hashedPassword,
            role: Role.PLAYER,
          },
        });
      })
  );

  const allUsers = [admin, moderator, ...players];

  // Create achievement categories
  const categories = await Promise.all(
    [
      'MVP', 'Team Player', 'Clutch', 'Sharpshooter', 'Strategist', 'Survivor'
    ].map(name =>
      prisma.achievementCategory.create({
        data: { name, description: `${name} achievements` },
      })
    )
  );

  // Create achievements for each user
  const allAchievements = [];
  for (const user of allUsers) {
    // Regular achievements
    const userAchievements = await Promise.all(
      Array(3).fill(0).map(async (_, i) => {
        const achStatus = faker.helpers.arrayElement([
          AchievementStatus.PENDING,
          AchievementStatus.APPROVED,
          AchievementStatus.REJECTED
        ]);
        const achievement = await prisma.achievement.create({
          data: {
            title: `${faker.word.adjective()} ${faker.word.noun()}`,
            description: faker.lorem.sentence(),
            game: faker.word.noun(),
            userId: user.id,
            categoryId: faker.helpers.arrayElement(categories).id,
            status: achStatus,
            verifiedBy: (achStatus as AchievementStatus) === AchievementStatus.APPROVED || (achStatus as AchievementStatus) === AchievementStatus.REJECTED
              ? admin.id 
              : undefined,
            verifiedAt: (achStatus as AchievementStatus) === AchievementStatus.APPROVED || (achStatus as AchievementStatus) === AchievementStatus.REJECTED
              ? new Date()
              : undefined,
            rejectionReason: (achStatus as AchievementStatus) === AchievementStatus.REJECTED
              ? faker.lorem.sentence()
              : undefined,
            createdAt: faker.date.past({ years: 0.5 }),
          },
        });
        return achievement;
      })
    );
    allAchievements.push(...userAchievements);
  }

  // Create soft achievements
  const softAchievements = await Promise.all(
    Array(5).fill(0).map(async (_, i) => {
      const softAchievement = await prisma.softAchievement.create({
        data: {
          title: `Soft Achievement ${i + 1}`,
          description: faker.lorem.paragraph(),
          startAt: new Date(),
          endAt: faker.date.future(),
          userId: faker.helpers.arrayElement(allUsers).id,
        },
      });
      return softAchievement;
    })
  );

  // Create nominations and votes for soft achievements
  for (const softAchievement of softAchievements) {
    const nominations = await Promise.all(
      faker.helpers.arrayElements(allUsers, 3).map(async user => {
        const nomination = await prisma.softNomination.create({
          data: {
            softAchievementId: softAchievement.id,
            userId: user.id,
          },
        });
        return nomination;
      })
    );

    // Create votes for each nomination
    for (const nomination of nominations) {
      const voters = faker.helpers.arrayElements(
        allUsers.filter(u => u.id !== nomination.userId),
        faker.number.int({ min: 1, max: 5 })
      );

      await Promise.all(
        voters.map(async voter =>
          prisma.softVote.create({
            data: {
              userId: voter.id,
              nominationId: nomination.id,
            },
          })
        )
      );
    }
  }

  // Create votes for approved achievements
  const approvedAchievements = allAchievements.filter(a => a.status === AchievementStatus.APPROVED);
  for (const achievement of approvedAchievements) {
    const voters = faker.helpers.arrayElements(
      allUsers.filter(u => u.id !== achievement.userId),
      faker.number.int({ min: 1, max: 10 })
    );

    await Promise.all(
      voters.map(async voter =>
        prisma.vote.create({
          data: {
            userId: voter.id,
            achievementId: achievement.id,
          },
        })
      )
    );
  }

  // Create specific test achievements for easy testing
  const testAchievements = [
    {
      title: 'Test Pending Achievement',
      description: 'This achievement is pending admin review',
      game: 'Test Game',
      status: AchievementStatus.PENDING,
    },
    {
      title: 'Test Approved Achievement',
      description: 'This achievement has been approved',
      game: 'Test Game',
      status: AchievementStatus.APPROVED,
    },
    {
      title: 'Test Rejected Achievement',
      description: 'This achievement was rejected',
      game: 'Test Game',
      status: AchievementStatus.REJECTED,
      rejectionReason: 'Insufficient evidence provided',
    },
  ];

  for (const testAch of testAchievements) {
    const achievement = await prisma.achievement.create({
      data: {
        ...testAch,
        userId: faker.helpers.arrayElement(players).id,
        categoryId: faker.helpers.arrayElement(categories).id,
        verifiedBy: testAch.status !== AchievementStatus.PENDING ? admin.id : undefined,
        verifiedAt: testAch.status !== AchievementStatus.PENDING ? new Date() : undefined,
        createdAt: faker.date.past({ years: 0.1 }), // ~1 month ago
      },
    });
    allAchievements.push(achievement);
  }

  // Log summary
  console.log('✅ Seed data generated successfully!');
  console.log(`📊 Created:`);
  console.log(`   - ${allUsers.length} users (1 admin, 1 moderator, ${players.length} players)`);
  console.log(`   - ${categories.length} achievement categories`);
  console.log(`   - ${allAchievements.length} achievements`);
  
  // Achievement status breakdown
  const pendingCount = allAchievements.filter(a => a.status === AchievementStatus.PENDING).length;
  const approvedCount = allAchievements.filter(a => a.status === AchievementStatus.APPROVED).length;
  const rejectedCount = allAchievements.filter(a => a.status === AchievementStatus.REJECTED).length;
  
  console.log(`   - ${pendingCount} pending achievements`);
  console.log(`   - ${approvedCount} approved achievements`);
  console.log(`   - ${rejectedCount} rejected achievements`);
  
  const totalVotes = await prisma.vote.count();
  console.log(`   - ${totalVotes} votes`);
  
  // Soft achievements summary
  const softAchCount = await prisma.softAchievement.count();
  const softNominationCount = await prisma.softNomination.count();
  const softVoteCount = await prisma.softVote.count();
  
  console.log(`\n🎮 Soft Achievements:`);
  console.log(`   - ${softAchCount} soft achievements`);
  console.log(`   - ${softNominationCount} nominations`);
  console.log(`   - ${softVoteCount} soft votes`);
  
  console.log(`\n🔐 Test Accounts:`);
  console.log(`   Admin: admin@gamenation.com / admin123`);
  console.log(`   Moderator: moderator@gamenation.com / mod123`);
  console.log(`   Players: player1@gamenation.com to player8@gamenation.com (password: password123)`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
