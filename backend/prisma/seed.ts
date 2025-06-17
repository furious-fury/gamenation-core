// prisma/seed.ts
import { PrismaClient, User, AchievementStatus, SoftAchievement, SoftNomination, Vote, Event, PlayerStat } from '@prisma/client';
import { hash } from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // Clear existing data
  await prisma.softVote.deleteMany();
  await prisma.softNomination.deleteMany();
  await prisma.softAchievement.deleteMany();
  await prisma.vote.deleteMany();
  await prisma.achievement.deleteMany();
  await prisma.achievementCategory.deleteMany();
  await prisma.event.deleteMany();
  await prisma.team.deleteMany();
  await prisma.playerStat.deleteMany();
  await prisma.user.deleteMany();

  // games list, in the future this games list should be coming from thr database
  const games = ['Valorant', 'League of Legends', 'Dota 2', 'CS:GO', 'Overwatch'];

  // Create admin user
  const admin = await prisma.user.create({
    data: {
      email: 'admin@gamenation.com',
      username: 'admin',
      password: await hash('admin123', 10),
      role: 'ADMIN',
    },
  });

  // Create moderator user
  const moderator = await prisma.user.create({
    data: {
      email: 'moderator@gamenation.com',
      username: 'moderator',
      password: await hash('mod123', 10),
      role: 'MODERATOR',
    },
  });

  // Create regular users
  const users: User[] = [];
  for (let i = 1; i <= 5; i++) {
    const user = await prisma.user.create({
      data: {
        email: `player${i}@gamenation.com`,
        username: `player${i}`,
        password: await hash('password123', 10),
        role: 'PLAYER',
      },
    });
    users.push(user);
  }

  // Create achievement categories
  const categories = await Promise.all(
    ['First Blood', 'Team Player', 'MVP', 'Longest Win Streak', 'Most Improved'].map((name) =>
      prisma.achievementCategory.create({
        data: { name, description: `${name} achievements` },
      })
    )
  );

  // Create achievements
  const statuses: AchievementStatus[] = ['PENDING', 'APPROVED', 'REJECTED'];
  
  for (let i = 0; i < 20; i++) {
    const user = users[Math.floor(Math.random() * users.length)];
    const category = categories[Math.floor(Math.random() * categories.length)];
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const verifiedBy = status !== 'PENDING' ? admin.id : null;
    const verifiedAt = status !== 'PENDING' ? new Date() : null;
    const rejectionReason = status === 'REJECTED' ? 'Needs more evidence' : null;

    await prisma.achievement.create({
      data: {
        title: `Achievement ${i + 1}`,
        description: `Description for achievement ${i + 1}`,
        game: games[Math.floor(Math.random() * games.length)],
        userId: user.id,
        categoryId: category.id,
        status,
        verifiedBy,
        verifiedAt,
        rejectionReason,
      },
    });
  }

  // Get approved achievements for soft achievements
  const approvedAchievements = await prisma.achievement.findMany({
    where: { status: 'APPROVED' },
    take: 5,
  });

  // Create soft achievements
  const softAchievements: SoftAchievement[] = [];
  for (const achievement of approvedAchievements) {
    const softAchievement = await prisma.softAchievement.create({
      data: {
        title: `Soft ${achievement.title}`,
        description: `Soft version of ${achievement.title}`,
        startAt: new Date(),
        endAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        achievement: {
          connect: { id: achievement.id }
        },
        User: {
          connect: { id: users[Math.floor(Math.random() * users.length)].id }
        }
      },
    });
    softAchievements.push(softAchievement);
  }

  // Create soft nominations
  const nominations: SoftNomination[] = [];
  for (const softAchievement of softAchievements) {
    // Create 2-4 nominations per soft achievement
    const numNominations = 2 + Math.floor(Math.random() * 3);
    const selectedUsers = [...users].sort(() => 0.5 - Math.random()).slice(0, numNominations);

    for (const user of selectedUsers) {
      const nomination = await prisma.softNomination.create({
        data: {
          title: `Nomination by ${user.username || user.email.split('@')[0]}`,
          description: `This is a nomination for ${softAchievement.title} by ${user.username || user.email.split('@')[0]}`,
          softAchievementId: softAchievement.id,
          userId: user.id,
        },
      });
      nominations.push(nomination);
    }
  }

  // Create soft votes
  for (const nomination of nominations) {
    // Each nomination gets 1-3 random votes from different users
    const voters = [...users].filter(u => u.id !== nomination.userId);
    const numVotes = 1 + Math.floor(Math.random() * 3);
    const selectedVoters = voters.sort(() => 0.5 - Math.random()).slice(0, numVotes);

    for (const voter of selectedVoters) {
      await prisma.softVote.create({
        data: {
          userId: voter.id,
          nominationId: nomination.id,
        },
      });
    }
  }

  // Create teams
  const teams = await Promise.all(
    ['Alpha', 'Beta', 'Gamma', 'Delta'].map(name => 
      prisma.team.create({
        data: { name: `Team ${name}` }
      })
    )
  );

  // Create events
  const events: Event[] = [];
  const eventTemplates = [
    { name: 'Summer Tournament', durationDays: 3 },
    { name: 'Winter Championship', durationDays: 5 },
    { name: 'Spring Showdown', durationDays: 2 },
  ];

  for (const template of eventTemplates) {
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(startDate.getDate() + template.durationDays);
    
    const event = await prisma.event.create({
      data: {
        name: template.name,
        description: `${template.name} - Compete for glory and prizes!`,
        startDate,
        endDate,
        location: 'Online',
        userId: users[0].id, // First user is the event organizer
      },
    });
    events.push(event);
  }

  // Create player stats with events and teams
  const playerStats: PlayerStat[] = [];
  
  for (const user of [...users, admin, moderator]) {
    const numStats = Math.floor(Math.random() * 3) + 1;
    const userGames = [...games].sort(() => 0.5 - Math.random()).slice(0, numStats);
    
    for (const game of userGames) {
      const kills = Math.floor(Math.random() * 30);
      const deaths = Math.floor(Math.random() * 25);
      const assists = Math.floor(Math.random() * 20);
      const wins = Math.floor(Math.random() * 10);
      const losses = Math.floor(Math.random() * 10);
      
      // Randomly assign to an event and team (or none)
      const hasEvent = Math.random() > 0.5;
      const hasTeam = Math.random() > 0.5;
      
      const stat = await prisma.playerStat.create({
        data: {
          userId: user.id,
          game,
          kills,
          deaths,
          assists,
          wins,
          losses,
          score: (kills * 2) + (assists) + (wins * 10),
          eventId: hasEvent ? events[Math.floor(Math.random() * events.length)].id : undefined,
          teamId: hasTeam ? teams[Math.floor(Math.random() * teams.length)].id : undefined,
        },
      });
      playerStats.push(stat);
    }
  }

  // Create votes on achievements
  const votes: Vote[] = [];
  const allAchievements = await prisma.achievement.findMany();
  
  for (const user of [...users, admin, moderator]) {
    // Each user votes on 1-3 random achievements
    const achievementsToVote = [...allAchievements]
      .sort(() => 0.5 - Math.random())
      .slice(0, Math.floor(Math.random() * 3) + 1);
    
    for (const achievement of achievementsToVote) {
      try {
        const vote = await prisma.vote.create({
          data: {
            userId: user.id,
            achievementId: achievement.id,
          },
        });
        votes.push(vote);
      } catch (error) {
        // Ignore duplicate vote errors
        if (!(error instanceof Error && error.message.includes('Unique constraint'))) {
          throw error;
        }
      }
    }
  }

  // Update the console log to include the new entities
  console.log(`
    ✅ Database has been seeded successfully!
      
    📊 Created:
       - ${users.length + 2} users (1 admin, 1 moderator, ${users.length} players)
       - ${teams.length} teams
       - ${events.length} events
       - ${categories.length} achievement categories
       - ${allAchievements.length} total achievements
       - ${await prisma.achievement.count({ where: { status: 'PENDING' }})} pending achievements
       - ${await prisma.achievement.count({ where: { status: 'APPROVED' }})} approved achievements
       - ${await prisma.achievement.count({ where: { status: 'REJECTED' }})} rejected achievements
       - ${votes.length} votes on achievements
       - ${await prisma.softAchievement.count()} soft achievements
       - ${await prisma.softNomination.count()} nominations
       - ${await prisma.softVote.count()} soft votes
       - ${playerStats.length} player stats across ${new Set(playerStats.map(s => s.game)).size} games
    
    🔐 Test Accounts:
       Admin: admin@gamenation.com / admin123
       Moderator: moderator@gamenation.com / mod123
       Players: player1@gamenation.com to player5@gamenation.com (password: password123)
    
    ✨ Seeding complete! Ready to use the application.
      `);
    }

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });