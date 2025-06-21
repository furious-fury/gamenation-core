// prisma/seed.ts
import { PrismaClient, Role, AchievementStatus, User, Game, Achievement, Event, Team, SoftAchievement } from '@prisma/client';
import { hash } from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Clear existing data in the correct order to avoid foreign key constraints
  const models = [
    'softVote',
    'softNomination',
    'softAchievement',
    'vote',
    'achievement',
    'playerStat',
    'event',
    'game',
    'achievementCategory',
    'team',
    'user'
  ] as const; // Add const assertion for type safety

  console.log('🧹 Clearing existing data...');
  for (const model of models) {
    try {
      // @ts-ignore - Dynamic access to prisma client
      await prisma[model].deleteMany();
      console.log(`  ✓ Cleared ${model}`);
    } catch (error: any) {
      console.warn(`  ⚠️ Could not clear ${model}:`, error.message);
    }
  }

  // Create Users
  console.log('👥 Creating users...');
  const admin: User = await prisma.user.create({
    data: {
      email: 'admin@gamenation.com',
      username: 'admin',
      password: await hash('admin123', 10),
      role: Role.ADMIN,
    },
  });

  const moderator: User = await prisma.user.create({
    data: {
      email: 'moderator@gamenation.com',
      username: 'moderator',
      password: await hash('mod123', 10),
      role: Role.MODERATOR,
    },
  });

  // Create regular users
  const users: User[] = [];
  for (let i = 1; i <= 5; i++) {
    const user: User = await prisma.user.create({
      data: {
        email: `player${i}@gamenation.com`,
        username: `player${i}`,
        password: await hash('password123', 10),
        role: Role.PLAYER,
      },
    });
    users.push(user);
  }

  // Create Games
  console.log('🎮 Creating games...');
  const games: Game[] = await Promise.all([
    {
      title: 'Valorant',
      slug: 'valorant',
      description: '5v5 character-based tactical shooter',
      bannerImageUrl: 'https://via.placeholder.com/1200x400?text=Valorant',
      iconUrl: 'https://via.placeholder.com/100?text=V',
      genre: 'FPS',
      platform: 'PC',
      developer: 'Riot Games',
      publisher: 'Riot Games',
      releaseYear: 2020,
    },
    {
      title: 'League of Legends',
      slug: 'league-of-legends',
      description: 'Team-based strategy game',
      bannerImageUrl: 'https://via.placeholder.com/1200x400?text=League+of+Legends',
      iconUrl: 'https://via.placeholder.com/100?text=LOL',
      genre: 'MOBA',
      platform: 'PC',
      developer: 'Riot Games',
      publisher: 'Riot Games',
      releaseYear: 2009,
    },
    {
      title: 'Counter-Strike 2',
      slug: 'counter-strike-2',
      description: 'Tactical first-person shooter',
      bannerImageUrl: 'https://via.placeholder.com/1200x400?text=CS2',
      iconUrl: 'https://via.placeholder.com/100?text=CS2',
      genre: 'FPS',
      platform: 'PC',
      developer: 'Valve',
      publisher: 'Valve',
      releaseYear: 2023,
    },
    {
      title: 'Dota 2',
      slug: 'dota-2',
      description: 'Multiplayer online battle arena',
      bannerImageUrl: 'https://via.placeholder.com/1200x400?text=Dota+2',
      iconUrl: 'https://via.placeholder.com/100?text=D2',
      genre: 'MOBA',
      platform: 'PC',
      developer: 'Valve',
      publisher: 'Valve',
      releaseYear: 2013,
    },
    {
      title: 'Fortnite',
      slug: 'fortnite',
      description: 'Battle royale and creative building game',
      bannerImageUrl: 'https://via.placeholder.com/1200x400?text=Fortnite',
      iconUrl: 'https://via.placeholder.com/100?text=FN',
      genre: 'Battle Royale',
      platform: 'Cross-platform',
      developer: 'Epic Games',
      publisher: 'Epic Games',
      releaseYear: 2017,
    },
    {
      title: 'Apex Legends',
      slug: 'apex-legends',
      description: 'Hero-based battle royale',
      bannerImageUrl: 'https://via.placeholder.com/1200x400?text=Apex+Legends',
      iconUrl: 'https://via.placeholder.com/100?text=AL',
      genre: 'Battle Royale',
      platform: 'Cross-platform',
      developer: 'Respawn Entertainment',
      publisher: 'Electronic Arts',
      releaseYear: 2019,
    },
    {
      title: 'Rocket League',
      slug: 'rocket-league',
      description: 'Soccer with rocket-powered cars',
      bannerImageUrl: 'https://via.placeholder.com/1200x400?text=Rocket+League',
      iconUrl: 'https://via.placeholder.com/100?text=RL',
      genre: 'Sports',
      platform: 'Cross-platform',
      developer: 'Psyonix',
      publisher: 'Psyonix',
      releaseYear: 2015,
    },
    {
      title: 'Overwatch 2',
      slug: 'overwatch-2',
      description: 'Team-based hero shooter',
      bannerImageUrl: 'https://via.placeholder.com/1200x400?text=Overwatch+2',
      iconUrl: 'https://via.placeholder.com/100?text=OW2',
      genre: 'FPS',
      platform: 'Cross-platform',
      developer: 'Blizzard Entertainment',
      publisher: 'Blizzard Entertainment',
      releaseYear: 2022,
    },
  ].map(gameData => prisma.game.create({ data: gameData })));

  // Create Achievement Categories
  console.log('🏆 Creating achievement categories...');
  const categories = await Promise.all(
    [
      'First Blood',
      'Team Player',
      'MVP',
      'Longest Win Streak',
      'Most Improved',
      'Clutch Player',
    ].map((name) =>
      prisma.achievementCategory.create({
        data: { name, description: `${name} achievements` },
      })
    )
  );

  // Create Achievements
  console.log('🏅 Creating achievements...');
  const allUsers: User[] = [admin, moderator, ...users];
  const statuses: AchievementStatus[] = ['PENDING', 'APPROVED', 'REJECTED'];
  
  const achievements: Achievement[] = [];
  for (let i = 0; i < 20; i++) {
    const user: User = allUsers[Math.floor(Math.random() * allUsers.length)];
    const category = categories[Math.floor(Math.random() * categories.length)];
    const game: Game = games[Math.floor(Math.random() * games.length)];
    const status: AchievementStatus = statuses[Math.floor(Math.random() * statuses.length)];
    const verifiedBy: string | undefined = status !== 'PENDING' ? admin.id : undefined;
    const verifiedAt: Date | undefined = status !== 'PENDING' ? new Date() : undefined;
    const rejectionReason: string | undefined = status === 'REJECTED' ? 'Insufficient evidence' : undefined;

    const achievement: Achievement = await prisma.achievement.create({
      data: {
        title: `${game.title} ${category.name} #${i + 1}`,
        description: `Earned for ${category.name.toLowerCase()} in ${game.title}`,
        game: { connect: { id: game.id } },
        user: { connect: { id: user.id } },
        category: { connect: { id: category.id } },
        status,
        verifiedBy,
        verifiedAt,
        rejectionReason,
      },
    });
    achievements.push(achievement);
  }

  // Create Teams
  console.log('👥 Creating teams...');
  const teams: Team[] = await Promise.all(
    ['Alpha', 'Beta', 'Gamma', 'Delta'].map((name) =>
      prisma.team.create({
        data: { name: `Team ${name}` },
      })
    )
  );

  // Create Events
  console.log('🎉 Creating events...');
  const events: Event[] = [];
  const eventTemplates = [
    { name: 'Summer Tournament', durationDays: 3, gameIndex: 0 },
    { name: 'Winter Championship', durationDays: 5, gameIndex: 1 },
    { name: 'Spring Showdown', durationDays: 2, gameIndex: 0 },
  ];

  for (const template of eventTemplates) {
    const startDate: Date = new Date();
    const endDate: Date = new Date();
    endDate.setDate(startDate.getDate() + template.durationDays);
    
    const organizer: User = allUsers[Math.floor(Math.random() * allUsers.length)];
    const game: Game = games[template.gameIndex];
    
    const event: Event = await prisma.event.create({
      data: {
        name: template.name,
        description: `${template.name} - Compete for glory and prizes!`,
        game: { connect: { id: game.id } },
        user: { connect: { id: organizer.id } },
        startDate,
        endDate,
        location: 'Online',
      },
    });
    events.push(event);
  }

  // Create Soft Achievements
  console.log('🌟 Creating soft achievements...');
  const approvedAchievements: Achievement[] = achievements.filter((a): a is Achievement & { status: 'APPROVED' } => a.status === 'APPROVED');
  const softAchievements: SoftAchievement[] = [];
  
  for (let i = 0; i < 5; i++) {
    if (i >= approvedAchievements.length) break;
    
    const achievement: Achievement = approvedAchievements[i];
    const user: User = allUsers[Math.floor(Math.random() * allUsers.length)];
    
    const softAchievement: SoftAchievement = await prisma.softAchievement.create({
      data: {
        title: `Soft ${achievement.title}`,
        description: `Soft version of ${achievement.title}`,
        startAt: new Date(),
        endAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        achievement: { connect: { id: achievement.id } },
        User: { connect: { id: user.id } },
      },
    });
    softAchievements.push(softAchievement);
  }

  // Create Player Stats
  console.log('📊 Creating player stats...');
  for (const user of allUsers) {
    const numStats: number = Math.floor(Math.random() * 3) + 1; // 1-3 stats per user
    const userGames: Game[] = [...games].sort(() => 0.5 - Math.random()).slice(0, numStats);
    
    for (const game of userGames) {
      const kills: number = Math.floor(Math.random() * 30);
      const deaths: number = Math.floor(Math.random() * 25);
      const assists: number = Math.floor(Math.random() * 20);
      const wins: number = Math.floor(Math.random() * 10);
      const losses: number = Math.floor(Math.random() * 10);
      
      const hasEvent: boolean = Math.random() > 0.5;
      const hasTeam: boolean = Math.random() > 0.5;
      
      const statData: any = {
        user: { connect: { id: user.id } },
        game: game.title,
        kills,
        deaths,
        assists,
        wins,
        losses,
        score: (kills * 2) + assists + (wins * 10),
      };

      if (hasEvent && events.length > 0) {
        const randomEvent: Event | undefined = events[Math.floor(Math.random() * events.length)];
        if (randomEvent) {
          statData.event = { connect: { id: randomEvent.id } };
        }
      }

      if (hasTeam && teams.length > 0) {
        const randomTeam: Team | undefined = teams[Math.floor(Math.random() * teams.length)];
        if (randomTeam) {
          statData.team = { connect: { id: randomTeam.id } };
        }
      }
      
      await prisma.playerStat.create({ data: statData });
    }
  }

  // Create Votes
  console.log('🗳️ Creating votes...');
  for (const user of allUsers) {
    const achievementsToVote: Achievement[] = [...approvedAchievements]
      .sort(() => 0.5 - Math.random())
      .slice(0, Math.floor(Math.random() * 5) + 1); // 1-5 votes per user
    
    for (const achievement of achievementsToVote) {
      try {
        await prisma.vote.create({
          data: {
            user: { connect: { id: user.id } },
            achievement: { connect: { id: achievement.id } },
          },
        });
      } catch (error: any) {
        // Ignore duplicate votes
        if (!(error.message.includes('Unique constraint'))) {
          console.error('Error creating vote:', error);
        }
      }
    }
  }

  // Create Soft Nominations and Votes
  console.log('🎖️ Creating soft nominations and votes...');
  for (const softAchievement of softAchievements) {
    // Create 2-4 nominations per soft achievement
    const numNominations: number = Math.floor(Math.random() * 3) + 2;
    const nominatingUsers: User[] = [...allUsers]
      .sort(() => 0.5 - Math.random())
      .slice(0, numNominations);
    
    for (const nominatingUser of nominatingUsers) {
      const nomination = await prisma.softNomination.create({
        data: {
          title: `Nomination for ${softAchievement.title}`,
          description: `I nominate ${nominatingUser.username} for this achievement`,
          softAchievement: { connect: { id: softAchievement.id } },
          user: { connect: { id: nominatingUser.id } },
        },
      });

      // Create 1-3 votes per nomination
      const numVotes: number = Math.floor(Math.random() * 3) + 1;
      const votingUsers: User[] = [...allUsers]
        .filter(u => u.id !== nominatingUser.id) // Can't vote for yourself
        .sort(() => 0.5 - Math.random())
        .slice(0, numVotes);
      
      for (const votingUser of votingUsers) {
        try {
          await prisma.softVote.create({
            data: {
              user: { connect: { id: votingUser.id } },
              nomination: { connect: { id: nomination.id } },
            },
          });
        } catch (error: any) {
          // Ignore duplicate votes
          if (!error.message.includes('Unique constraint')) {
            console.error('Error creating soft vote:', error);
          }
        }
      }
    }
  }

  // Get final counts for summary
  const [
    usersCount,
    gamesCount,
    achievementsCount,
    eventsCount,
    teamsCount,
    softAchievementsCount,
    nominationsCount,
    votesCount,
    softVotesCount,
    playerStatsCount
  ] = await Promise.all([
    prisma.user.count(),
    prisma.game.count(),
    prisma.achievement.count(),
    prisma.event.count(),
    prisma.team.count(),
    prisma.softAchievement.count(),
    prisma.softNomination.count(),
    prisma.vote.count(),
    prisma.softVote.count(),
    prisma.playerStat.count()
  ]);

  // Print summary
  console.log('\n' + '='.repeat(80));
  console.log('✅  DATABASE SEEDED SUCCESSFULLY!'.padEnd(78) + '✅');
  console.log('='.repeat(80));
  console.log('\n📊  SEEDED DATA:');
  console.log('   ' + '─'.repeat(70));
  console.log(`   👥  Users: ${usersCount}`.padEnd(40) + `🔑  Admin: admin@gamenation.com / admin123`.padEnd(40));
  console.log(`   🎮  Games: ${gamesCount}`.padEnd(40) + `👤  Mod: moderator@gamenation.com / mod123`.padEnd(40));
  console.log(`   🏆  Achievements: ${achievementsCount}`.padEnd(40) + `🔑  Players: player[1-5]@gamenation.com / password123`.padEnd(40));
  console.log(`   🎉  Events: ${eventsCount}`.padEnd(40) + `📅  ${new Date().toLocaleString()}`.padEnd(40));
  console.log(`   🏅  Teams: ${teamsCount}`.padEnd(40) + `🌟  Soft Achievements: ${softAchievementsCount}`.padEnd(40));
  console.log(`   🎖️  Nominations: ${nominationsCount}`.padEnd(40) + `👍  Votes: ${votesCount}`.padEnd(40));
  console.log(`   🗳️  Soft Votes: ${softVotesCount}`.padEnd(40) + `📈  Player Stats: ${playerStatsCount}`.padEnd(40));
  console.log('\n' + '🚀  Ready to rock! '.padEnd(78) + '🚀');
  console.log('='.repeat(80) + '\n');
}

main()
  .catch((e) => {
    console.error('\n❌  Error seeding database:');
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });