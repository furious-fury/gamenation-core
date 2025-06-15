import { PrismaClient, Role, AchievementStatus } from '@prisma/client';
import { faker } from '@faker-js/faker';
import { hash } from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // Cleanup
  await prisma.vote.deleteMany();
  await prisma.achievement.deleteMany();
  await prisma.achievementCategory.deleteMany();
  await prisma.user.deleteMany();

  // Create admin user
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@gamenation.com',
      username: 'admin',
      password: await hash('admin123', 10),
      role: Role.ADMIN,
      createdAt: faker.date.past({ years: 1 }),
    },
  });

  // Create moderator user
  const moderatorUser = await prisma.user.create({
    data: {
      email: 'moderator@gamenation.com',
      username: 'moderator',
      password: await hash('mod123', 10),
      role: Role.MODERATOR,
      createdAt: faker.date.past({ years: 1 }),
    },
  });

  // Create regular users
  const users = await Promise.all(
    Array.from({ length: 8 }).map(async () => {
      return prisma.user.create({
        data: {
          email: faker.internet.email(),
          username: faker.internet.userName().toLowerCase(),
          password: await hash('password123', 10),
          role: Role.PLAYER,
          createdAt: faker.date.past({ years: 1 }),
        },
      });
    })
  );

  const allUsers = [adminUser, moderatorUser, ...users];

  // Create achievement categories
  const categories = await Promise.all(
    ['MVP', 'Sharpshooter', 'Strategist', 'Team Player', 'Clutch Master', 'Speedrunner'].map((name) =>
      prisma.achievementCategory.create({
        data: {
          name,
          description: `Awarded for ${faker.lorem.words(4)}.`,
          createdAt: faker.date.past({ years: 2 }),
        },
      })
    )
  );

  const allAchievements = [];
  const games = ['Delta Force', 'Valorant', 'FIFA', 'CS2', 'Apex Legends', 'Fortnite'];

  // Create achievements with different statuses
  for (const user of users) {
    const achievementCount = faker.number.int({ min: 4, max: 7 });
    
    for (let i = 0; i < achievementCount; i++) {
      const category = faker.helpers.arrayElement(categories);
      const createdAt = faker.date.past({ years: 1 });
      
      // Determine status and verification details
      let status: AchievementStatus;
      let verifiedBy: string | null = null;
      let verifiedAt: Date | null = null;
      let rejectionReason: string | null = null;
      
      const statusRandom = Math.random();
      if (statusRandom < 0.4) {
        // 40% APPROVED
        status = AchievementStatus.APPROVED;
        verifiedBy = faker.helpers.arrayElement([adminUser.id, moderatorUser.id]);
        verifiedAt = faker.date.between({ from: createdAt, to: new Date() });
      } else if (statusRandom < 0.7) {
        // 30% PENDING
        status = AchievementStatus.PENDING;
      } else {
        // 30% REJECTED
        status = AchievementStatus.REJECTED;
        verifiedBy = faker.helpers.arrayElement([adminUser.id, moderatorUser.id]);
        verifiedAt = faker.date.between({ from: createdAt, to: new Date() });
        rejectionReason = faker.helpers.arrayElement([
          'Insufficient evidence provided',
          'Does not meet community standards',
          'Achievement already exists',
          'Inappropriate content',
          'Fake or manipulated screenshot'
        ]);
      }

      const achievement = await prisma.achievement.create({
        data: {
          title: faker.helpers.arrayElement([
            'First Blood Victory',
            'Clutch Master',
            'Headshot Specialist',
            'Team MVP',
            'Speedrun Champion',
            'Perfect Game',
            'Comeback King',
            'Sniper Elite',
            'Strategy Genius',
            'Unstoppable Force'
          ]),
          description: faker.helpers.arrayElement([
            'Achieved a perfect K/D ratio in ranked match',
            'Won 1v5 clutch situation in competitive play',
            'Completed speedrun in under 2 minutes',
            'Led team to victory with exceptional plays',
            'Maintained 90%+ accuracy throughout match',
            'Scored winning goal in overtime',
            'Executed flawless strategy in tournament',
            'Dominated leaderboard for entire season',
            'Achieved personal best in challenging mode',
            'Mastered advanced techniques in record time'
          ]),
          game: faker.helpers.arrayElement(games),
          userId: user.id,
          categoryId: category.id,
          status,
          verifiedBy,
          verifiedAt,
          rejectionReason,
          createdAt,
        },
      });

      allAchievements.push(achievement);
    }
  }

  // Create some specific test achievements for easy testing
  const testAchievements = [
    {
      title: 'Test Pending Achievement',
      description: 'This achievement is pending admin review',
      game: 'Delta Force',
      status: AchievementStatus.PENDING,
    },
    {
      title: 'Test Approved Achievement',
      description: 'This achievement has been approved by admin',
      game: 'Valorant',
      status: AchievementStatus.APPROVED,
      verifiedBy: adminUser.id,
      verifiedAt: new Date(),
    },
    {
      title: 'Test Rejected Achievement',
      description: 'This achievement was rejected for testing',
      game: 'CS2',
      status: AchievementStatus.REJECTED,
      verifiedBy: moderatorUser.id,
      verifiedAt: new Date(),
      rejectionReason: 'Test rejection for demo purposes',
    },
  ];

  for (const testAch of testAchievements) {
    const achievement = await prisma.achievement.create({
      data: {
        ...testAch,
        userId: faker.helpers.arrayElement(users).id,
        categoryId: faker.helpers.arrayElement(categories).id,
        createdAt: faker.date.past({ years: 0.1 }), // ~1 month ago
      },
    });
    allAchievements.push(achievement);
  }

  // Create votes for APPROVED achievements only (since only approved ones are visible publicly)
  const approvedAchievements = allAchievements.filter(ach => ach.status === AchievementStatus.APPROVED);
  
  for (const achievement of approvedAchievements) {
    const voters = faker.helpers.arrayElements(
      allUsers.filter((u) => u.id !== achievement.userId),
      faker.number.int({ min: 1, max: 6 })
    );

    for (const voter of voters) {
      const voteCreatedAt = faker.date.between({
        from: achievement.createdAt,
        to: new Date(),
      });

      try {
        await prisma.vote.create({
          data: {
            userId: voter.id,
            achievementId: achievement.id,
            createdAt: voteCreatedAt,
          },
        });
      } catch (err: any) {
        // Skip duplicates
        if (err.code !== 'P2002') {
          console.warn('Vote error:', err);
        }
      }
    }
  }

  console.log('✅ Seed data generated successfully!');
  console.log(`📊 Created:`);
  console.log(`   - ${allUsers.length} users (1 admin, 1 moderator, ${users.length} players)`);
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
  
  console.log(`\n🔐 Test Accounts:`);
  console.log(`   Admin: admin@gamenation.com / admin123`);
  console.log(`   Moderator: moderator@gamenation.com / mod123`);
  console.log(`   Players: Use any generated email with password123`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
