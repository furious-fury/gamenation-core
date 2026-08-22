// prisma/seed.ts
import { PrismaClient, Role, AchievementStatus, ActionType } from '@prisma/client';
import { hash } from 'bcrypt';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

// Helper function to get random elements from an array
function getRandomElements<T>(arr: T[] | readonly T[], count: number): T[] {
  const shuffled = [...arr].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

type SoftAchievementType = {
  id: string;
  title: string;
  description: string | null;
  startAt: Date;
  endAt: Date;
  createdAt: Date;
  updatedAt: Date;
  achievementId: string | null;
  userId: string | null;
};

async function main() {
  console.log('🌱 Starting database seeding...');

  // Clear existing data in the correct order to avoid foreign key constraints
  const models = [
    'auditLog',
    'softVote',
    'softNomination',
    'softAchievement',
    'vote',
    'achievement',
    'playerStat',
    'event',
    'game',
    'achievementCategory',
    'social',
    'user'
  ] as const;

  console.log('🧹 Clearing existing data...');
  
  // First, delete all audit logs to avoid foreign key constraints
  try {
    await prisma.auditLog.deleteMany({});
    console.log('  ✓ Cleared auditLog');
  } catch (error) {
    console.error(`  ⚠️ Could not clear auditLog: \n${error.message}`);
  }
  
  // Then delete other tables in the correct order
  for (const model of models.filter(m => m !== 'auditLog' && m !== 'user')) {
    try {
      // @ts-ignore - Dynamic access to prisma client
      await prisma[model].deleteMany({});
      console.log(`  ✓ Cleared ${model}`);
    } catch (error) {
      console.error(`  ⚠️ Could not clear ${model}: \n${error.message}`);
    }
  }
  
  // Finally, delete users
  try {
    await prisma.user.deleteMany({});
    console.log('  ✓ Cleared user');
  } catch (error) {
    console.error(`  ⚠️ Could not clear user: \n${error.message}`);
  }

  // Create Users
  console.log('👥 Creating users...');

  // Create super admin user (bootstrap — only a super admin can appoint admins)
  console.log('🦸 Creating super admin user...');
  const superAdminPassword = await hash('superadmin123', 10);
  let superAdmin;

  try {
    const existingSuperAdmin = await prisma.user.findUnique({
      where: { email: 'superadmin@gamenation.com' },
    });

    if (!existingSuperAdmin) {
      superAdmin = await prisma.user.create({
        data: {
          email: 'superadmin@gamenation.com',
          password: superAdminPassword,
          username: 'superadmin',
          fullName: 'Super Admin',
          role: Role.SUPER_ADMIN,
          status: 'ACTIVE',
          bio: 'Root administrator',
          avatar: faker.image.avatar(),
        },
      });
      console.log('✅ Super admin user created');
    } else {
      superAdmin = existingSuperAdmin;
      console.log('ℹ️ Super admin user already exists, skipping...');
    }
  } catch (error) {
    console.error(`  ⚠️ Could not create super admin user: \n${error.message}`);
    throw error;
  }

  // Create admin user
  console.log('👑 Creating admin user...');
  const adminPassword = await hash('admin123', 10);
  let admin;
  
  try {
    // Check if admin already exists
    const existingAdmin = await prisma.user.findUnique({
      where: { email: 'admin@gamenation.com' },
    });

    if (!existingAdmin) {
      admin = await prisma.user.create({
        data: {
          email: 'admin@gamenation.com',
          password: adminPassword,
          username: 'admin',
          fullName: 'Admin User',
          role: Role.ADMIN,
          status: 'ACTIVE',
          bio: 'System Administrator',
          avatar: faker.image.avatar(),
        },
      });
      console.log('✅ Admin user created');
    } else {
      admin = existingAdmin;
      console.log('ℹ️ Admin user already exists, skipping...');
    }
  } catch (error) {
    console.error(`  ⚠️ Could not create admin user: \n${error.message}`);
    throw error; // Re-throw to stop execution if admin creation fails
  }

  // Create moderator user
  console.log('👮 Creating moderator user...');
  const moderatorPassword = await hash('mod123', 10);
  let moderator;
  
  try {
    // Check if moderator already exists
    const existingModerator = await prisma.user.findUnique({
      where: { email: 'moderator@gamenation.com' },
    });

    if (!existingModerator) {
      moderator = await prisma.user.create({
        data: {
          email: 'moderator@gamenation.com',
          password: moderatorPassword,
          username: 'moderator',
          fullName: 'Moderator User',
          role: Role.MODERATOR,
          status: 'ACTIVE',
          bio: 'Community Moderator',
          avatar: faker.image.avatar(),
        },
      });
      console.log('✅ Moderator user created');
    } else {
      moderator = existingModerator;
      console.log('ℹ️ Moderator user already exists, skipping...');
    }
  } catch (error) {
    console.error(`  ⚠️ Could not create moderator user: \n${error.message}`);
    throw error; // Re-throw to stop execution if moderator creation fails
  }

  // Create regular players
  if (!superAdmin || !admin || !moderator) {
    throw new Error('Failed to create required super admin, admin, or moderator user');
  }

  const allUsers: any[] = [superAdmin, admin, moderator];
  const playerBios = [
    'Competitive gamer and streamer',
    'Casual gamer who loves RPGs',
    'Esports enthusiast and tournament organizer',
    'Speedrunner and achievement hunter',
    'Game developer and designer',
    'Retro gaming collector',
    'MMO raid leader',
    'FPS professional player',
  ];

  for (let i = 0; i < 15; i++) {
    const player = await prisma.user.create({
      data: {
        email: `player${i + 1}@gamenation.com`,
        username: `player${i + 1}`,
        password: await hash('password123', 10),
        role: Role.PLAYER,
        fullName: faker.person.fullName(),
        bio: playerBios[i % playerBios.length],
        avatar: `https://api.dicebear.com/8.x/avataaars/svg?seed=player${i + 1}`,
      },
    });
    allUsers.push(player);
  }

  // Add social media for users
  console.log('🔗 Adding social media links...');
  for (const user of allUsers) {  
    const handles = {
      twitter: faker.internet.username(),
      twitch: faker.internet.username(),
      youtube: `c/${faker.internet.username()}`,
      discord: `${faker.internet.username()}#${faker.number.int({ min: 1000, max: 9999 })}`
    };

    for (const platform of ['twitter', 'twitch', 'youtube', 'discord']) {
      await prisma.social.create({
        data: {
          platform,
          url: handles[platform as keyof typeof handles] || `${platform}.com/${user.username}`,
          userId: user.id,
        },
      });
    }
  }

  // Create games
  console.log('🎮 Creating games...');
  const games: Array<{
    title: string;
    slug: string;
    description: string;
    bannerImageUrl: string;
    iconUrl: string;
    genre: string;
    platform: string;
    developer: string;
    publisher: string;
    releaseYear: number;
  }> = [
    {
      title: 'Valorant',
      slug: 'valorant',
      description: '5v5 character-based tactical shooter',
      bannerImageUrl: 'https://images.unsplash.com/photo-1611301117143-ef45a2d17c63',
      iconUrl: 'https://static.wikia.nocookie.net/valorant/images/9/9c/Valorant_icon.png/revision/latest?cb=20210403200133',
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
      bannerImageUrl: 'https://images.unsplash.com/photo-1532117364815-720cd35ff6e8',
      iconUrl: 'https://static.wikia.nocookie.net/leagueoflegends/images/8/86/League_of_Legends_Icon.png/revision/latest?cb=20191002212143',
      genre: 'MOBA',
      platform: 'PC',
      developer: 'Riot Games',
      publisher: 'Riot Games',
      releaseYear: 2009,
    },
    {
      title: 'Minecraft',
      slug: 'minecraft',
      description: 'Sandbox building game',
      bannerImageUrl: 'https://images.unsplash.com/photo-1627855437693-dcc7b0c4ba7c',
      iconUrl: 'https://static.wikia.nocookie.net/minecraft_gamepedia/images/0/04/Grass_Block_%28texture%29_JE5.png/revision/latest?cb=20210303181616',
      genre: 'Sandbox',
      platform: 'Cross-platform',
      developer: 'Mojang Studios',
      publisher: 'Xbox Game Studios',
      releaseYear: 2011,
    },
    {
      title: 'Elden Ring',
      slug: 'elden-ring',
      description: 'Action RPG with challenging combat',
      bannerImageUrl: 'https://images.unsplash.com/photo-1646933983241-2693c9baa98f',
      iconUrl: 'https://image.api.playstation.com/vulcan/ap/rnd/202110/2000/phvVT0qZfcRms5qDAk0SI3CM.png',
      genre: 'Action RPG',
      platform: 'Multi-platform',
      developer: 'FromSoftware',
      publisher: 'Bandai Namco',
      releaseYear: 2022,
    },
    {
      title: 'Apex Legends',
      slug: 'apex-legends',
      description: 'Battle Royale hero shooter',
      bannerImageUrl: 'https://images.unsplash.com/photo-1613507265135-60a36a2bdc2c',
      iconUrl: 'https://upload.wikimedia.org/wikipedia/commons/d/db/Apex_legends_icon.svg',
      genre: 'Battle Royale',
      platform: 'Multi-platform',
      developer: 'Respawn Entertainment',
      publisher: 'Electronic Arts',
      releaseYear: 2019,
    },
    {
      title: 'Counter-Strike 2',
      slug: 'counter-strike-2',
      description: 'Tactical first-person shooter',
      bannerImageUrl: 'https://images.unsplash.com/photo-1493711662062-fa541adb3fc8',
      iconUrl: 'https://upload.wikimedia.org/wikipedia/commons/2/25/Counter-Strike_2_Logo.svg',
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
      bannerImageUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e',
      iconUrl: 'https://upload.wikimedia.org/wikipedia/commons/0/0d/Dota_2_Logo.png',
      genre: 'MOBA',
      platform: 'PC',
      developer: 'Valve',
      publisher: 'Valve',
      releaseYear: 2013,
    },
    {
      title: 'Fortnite',
      slug: 'fortnite',
      description: 'Battle Royale and creative mode',
      bannerImageUrl: 'https://images.unsplash.com/photo-1560253020-8efcc3d1eac9',
      iconUrl: 'https://upload.wikimedia.org/wikipedia/commons/7/7c/Fortnite_F_lettermark_%282018%29.png',
      genre: 'Battle Royale',
      platform: 'Multi-platform',
      developer: 'Epic Games',
      publisher: 'Epic Games',
      releaseYear: 2017,
    },
    {
      title: 'Rocket League',
      slug: 'rocket-league',
      description: 'Soccer with rocket-powered cars',
      bannerImageUrl: 'https://images.unsplash.com/photo-1511512578047-dfb367046420',
      iconUrl: 'https://upload.wikimedia.org/wikipedia/commons/2/20/Rocket_League_coverart.jpg',
      genre: 'Sports',
      platform: 'Multi-platform',
      developer: 'Psyonix',
      publisher: 'Psyonix',
      releaseYear: 2015,
    },
    {
      title: 'Overwatch 2',
      slug: 'overwatch-2',
      description: 'Team-based hero shooter',
      bannerImageUrl: 'https://images.unsplash.com/photo-1630436247127-2f1c882f6af1',
      iconUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Overwatch_circle_logo.svg/1200px-Overwatch_circle_logo.svg.png',
      genre: 'FPS',
      platform: 'Multi-platform',
      developer: 'Blizzard Entertainment',
      publisher: 'Blizzard Entertainment',
      releaseYear: 2022,
    },
  ];

  interface GameType {
    id: string;
    title: string;
    slug: string;
    description: string;
    bannerImageUrl: string;
    iconUrl: string;
    genre: string | null;
    platform: string | null;
    developer: string | null;
    publisher: string | null;
    releaseYear: number | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }

  const createdGames: GameType[] = [];
  for (const game of games) {
    const createdGame = await prisma.game.create({ data: game });
    createdGames.push(createdGame);
  }

  // Create achievement categories
  console.log('🏆 Creating achievement categories...');
  const categories = [
    { name: 'Combat', description: 'Achievements related to combat and fighting' },
    { name: 'Exploration', description: 'Achievements for exploring the game world' },
    { name: 'Collection', description: 'Achievements for collecting items' },
    { name: 'Progression', description: 'Story and level progression achievements' },
    { name: 'Multiplayer', description: 'Achievements earned in multiplayer modes' },
    { name: 'Challenge', description: 'Difficult or special challenge achievements' },
  ];

  interface CategoryType {
    id: string;
    name: string;
    description: string | null;
    createdAt: Date;
  }

  const createdCategories: CategoryType[] = [];
  for (const category of categories) {
    const createdCategory = await prisma.achievementCategory.create({ data: category });
    createdCategories.push(createdCategory);
  }

  // Create achievements
  console.log('🏅 Creating achievements...');
  const achievementTemplates = [
    { title: 'First Blood', description: 'Get your first kill', points: 10, category: 'Combat' },
    { title: 'Master Assassin', description: 'Eliminate 100 enemies', points: 50, category: 'Combat' },
    { title: 'Treasure Hunter', description: 'Find all hidden treasures', points: 30, category: 'Exploration' },
    { title: 'Explorer', description: 'Discover all locations', points: 40, category: 'Exploration' },
    { title: 'Completionist', description: 'Complete all main quests', points: 100, category: 'Progression' },
    { title: 'Legendary Hero', description: 'Reach max level', points: 80, category: 'Progression' },
    { title: 'Team Player', description: 'Win 10 multiplayer matches', points: 25, category: 'Multiplayer' },
    { title: 'Ultimate Champion', description: 'Win a ranked match', points: 50, category: 'Multiplayer' },
    { title: 'Speed Runner', description: 'Complete the game under 5 hours', points: 75, category: 'Challenge' },
    { title: 'Pacifist', description: 'Complete a level without attacking', points: 60, category: 'Challenge' },
  ];

  // Achievement type based on Prisma schema
  type AchievementType = {
    id: string;
    title: string;
    description: string | null;
    gameId: string;
    categoryId: string;
    status: string;
    verifiedBy: string | null;
    verifiedAt: Date | null;
    rejectionReason: string | null;
    userId: string;
    createdAt: Date;
    // Note: updatedAt is not in the Prisma model, so we'll make it optional
    updatedAt?: Date | null;
  };

  // Helper to handle Prisma return types
  const toAchievementType = (data: any): AchievementType => ({
    id: data.id || '',
    title: data.title || '',
    description: data.description || null,
    gameId: data.gameId || '',
    categoryId: data.categoryId || '',
    status: data.status || 'PENDING',
    verifiedBy: data.verifiedBy || null,
    verifiedAt: data.verifiedAt || null,
    rejectionReason: data.rejectionReason || null,
    userId: data.userId || '',
    createdAt: data.createdAt || new Date(),
    updatedAt: data.updatedAt || new Date(),
  });

  const allAchievements: AchievementType[] = [];
  for (const game of createdGames) {
    const gameAchievements = getRandomElements(achievementTemplates, 5);
    
    for (const template of gameAchievements) {
      const category = createdCategories.find(c => c.name === template.category);
      if (!category) continue;
      
      const statuses: AchievementStatus[] = ['PENDING', 'APPROVED', 'REJECTED'];
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      
      try {
        const achievement = await prisma.achievement.create({
          data: {
            title: template.title,
            description: template.description,
            status,
            gameId: game.id,
            categoryId: category.id,
            userId: allUsers[Math.floor(Math.random() * allUsers.length)].id as string,
            verifiedBy: status !== 'PENDING' ? admin.id : null,
            verifiedAt: status !== 'PENDING' ? faker.date.recent({ days: 30 }) : null,
            rejectionReason: status === 'REJECTED' ? 'Insufficient evidence' : null,
          },
        });
        
        // Convert Prisma achievement to our type-safe format
        const achievementData: AchievementType = {
          id: achievement.id,
          title: achievement.title,
          description: achievement.description,
          gameId: achievement.gameId,
          categoryId: achievement.categoryId,
          status: achievement.status,
          verifiedBy: achievement.verifiedBy,
          verifiedAt: achievement.verifiedAt,
          rejectionReason: achievement.rejectionReason,
          userId: achievement.userId,
          createdAt: achievement.createdAt,
          // updatedAt is optional in our type, so we can omit it entirely
        };
        allAchievements.push(achievementData);
      } catch (error) {
        console.error('Error creating achievement:', error);
      }
    }
  }

  // Create votes on achievements
  console.log('👍 Creating votes on achievements...');
  for (const achievement of allAchievements.filter(a => a.status === 'APPROVED')) {
    const voters = getRandomElements(allUsers, Math.floor(Math.random() * 10) + 1);
    
    for (const voter of voters) {
      await prisma.vote.create({
        data: {
          userId: voter.id,
          achievementId: achievement.id,
        },
      });
    }
  }

  // Create soft achievements
  console.log('🎖️ Creating soft achievements...');
  const softAchievementTemplates = [
    { title: 'Community Champion', description: 'Most helpful community member of the month' },
    { title: 'Creative Builder', description: 'Most creative in-game creation' },
    { title: 'Team Player', description: 'Best team player in competitive matches' },
    { title: 'Rising Star', description: 'Most improved player' },
    { title: 'Lore Master', description: 'Deepest knowledge of game lore' },
  ];

  const softAchievements: SoftAchievementType[] = [];
  for (const template of softAchievementTemplates) {
    const startDate = faker.date.recent({ days: 30 });
    const endDate = faker.date.soon({ days: 30, refDate: startDate });
    
    const softAchievement = await prisma.softAchievement.create({
      data: {
        title: template.title,
        description: template.description,
        startAt: startDate,
        endAt: endDate,
      },
    });
    softAchievements.push(softAchievement);
  }

  // Create nominations and votes for soft achievements
  console.log('📝 Creating nominations and votes...');
  for (const softAchievement of softAchievements) {
    const nominators = getRandomElements(allUsers, Math.floor(Math.random() * 5) + 1);
    
    for (const nominator of nominators) {
      // Each nominator can nominate 1-3 users
      const nominees = getRandomElements(
        allUsers.filter(u => u.id !== nominator.id),
        Math.floor(Math.random() * 3) + 1
      );

      for (const nominee of nominees) {
        const nomination = await prisma.softNomination.create({
          data: {
            userId: nominee.id,
            title: softAchievement.title,
            description: faker.lorem.sentences(2),
            softAchievementId: softAchievement.id,
          },
        });

        // Create votes for this nomination
        const voters = getRandomElements(
          allUsers.filter(u => u.id !== nominator.id && u.id !== nominee.id),
          Math.floor(Math.random() * 15) + 1
        );

        for (const voter of voters) {
          await prisma.softVote.create({
            data: {
              userId: voter.id,
              nominationId: nomination.id,
            },
          });
        }
      }
    }
  }

  // Create events
  console.log('📅 Creating events...');
  const eventTemplates = [
    { title: 'Weekly Tournament', description: 'Weekly competitive tournament with prizes' },
    { title: 'Community Night', description: 'Casual gaming night for the community' },
    { title: 'Charity Stream', description: '24-hour charity streaming event' },
    { title: 'New Season Kickoff', description: 'Celebration for the new ranked season' },
    { title: 'Dev Q&A', description: 'Q&A session with the game developers' },
    { title: 'Ranked Grind', description: 'Climb the ranked ladder with your team' },
    { title: '1v1 Showdown', description: 'Test your skills in 1v1 matches' },
    { title: 'New Map Playtest', description: 'Be among the first to play the new map' },
    { title: 'Esports Watch Party', description: 'Watch pro matches with the community' },
    { title: 'Cosplay Contest', description: 'Show off your best in-game character cosplay' },
  ];

  // Event type based on Prisma schema
  interface EventType {
    id: string;
    name: string;
    description: string | null;
    startDate: Date;
    endDate: Date | null;
    location: string | null;
    gameId: string;
    userId: string;
    createdAt: Date;
    updatedAt: Date;
  }

  const createdEvents: EventType[] = [];
  for (const template of eventTemplates) {
    const startDate = faker.date.soon({ days: 30 });
    const endDate = new Date(startDate.getTime() + (Math.floor(Math.random() * 6) + 1) * 60 * 60 * 1000); // 1-6 hours
    const game = createdGames[Math.floor(Math.random() * createdGames.length)];
    
    const event = await prisma.event.create({
      data: {
        name: `${game.title} ${template.title}` as string,
        description: `${template.description} for ${game.title}` as string,
        startDate: startDate,
        endDate: endDate,
        location: Math.random() > 0.7 ? 'In-person' : 'Online',
        gameId: game.id,
        userId: admin?.id || '',
        // Removed status and maxParticipants as they're not in the schema
      },
    });
    createdEvents.push(event);
  }

  // Create PlayerStats
  console.log('🏆 Creating player stats...');
  interface PlayerStatType {
    id: string;
    userId: string;
    gameId: string;
    eventId: string | null;
    teamId: string | null;
    kills: number;
    deaths: number;
    assists: number;
    wins: number;
    losses: number;
    score: number;
    createdAt: Date;
    updatedAt: Date;
  }

  const allPlayerStats: PlayerStatType[] = [];
  
  // Create stats for each user in each game
  for (const user of allUsers.filter(u => u.role === 'PLAYER')) {
    // Each player plays 3-5 random games
    const userGames = getRandomElements(createdGames, Math.floor(Math.random() * 3) + 3);
    
    for (const game of userGames) {
      // Each game has 1-3 events the player participated in
      const gameEvents = getRandomElements<EventType>(
        createdEvents.filter(e => e.gameId === game.id), 
        Math.min(3, Math.floor(Math.random() * 3) + 1)
      );
      
      // Create a base stat for the game
      const kills = Math.floor(Math.random() * 1000);
      const deaths = Math.floor(kills * (0.7 + Math.random() * 0.6)); // 0.7-1.3 ratio
      const assists = Math.floor(kills * (0.5 + Math.random() * 0.8));
      const wins = Math.floor(Math.random() * 50);
      const losses = Math.floor(wins * (0.5 + Math.random()));
      const score = Math.floor((kills * 10) + (wins * 100) - (deaths * 2));
      
      const playerStat = await prisma.playerStat.create({
        data: {
          userId: user.id,
          gameId: game.id,
          kills,
          deaths,
          assists,
          wins,
          losses,
          score,
          eventId: gameEvents.length > 0 ? gameEvents[0].id : null as string | null,
        },
      });
      allPlayerStats.push(playerStat);
      
      // Create additional stats for events
      for (let i = 1; i < gameEvents.length; i++) {
        const eventKills = Math.floor(Math.random() * 50);
        const eventDeaths = Math.floor(eventKills * (0.7 + Math.random() * 0.6));
        const eventAssists = Math.floor(eventKills * (0.5 + Math.random() * 0.8));
        const eventWins = Math.floor(Math.random() * 5);
        const eventLosses = Math.floor(Math.random() * 5);
        const eventScore = Math.floor((eventKills * 10) + (eventWins * 100) - (eventDeaths * 2));
        
        await prisma.playerStat.create({
          data: {
            userId: user.id,
            gameId: game.id,
            eventId: gameEvents[i].id,
            kills: eventKills,
            deaths: eventDeaths,
            assists: eventAssists,
            wins: eventWins,
            losses: eventLosses,
            score: eventScore,
          },
        });
      }
    }
  }

  // Create audit logs
  console.log('📝 Creating audit logs...');
  const actions = Object.values(ActionType);
  const entities = ['User', 'Achievement', 'Game', 'Category', 'Event', 'SoftAchievement'];
  
  for (let i = 0; i < 100; i++) {
    const user = allUsers[Math.floor(Math.random() * allUsers.length)];
    const action = actions[Math.floor(Math.random() * actions.length)];
    const entityType = entities[Math.floor(Math.random() * entities.length)] as any;
    
    await prisma.auditLog.create({
      data: {
        action,
        entityType,
        entityId: Math.random().toString(36).substring(2, 10),
        oldData: action === 'UPDATE' ? { field: 'oldValue' } : undefined,
        newData: action === 'UPDATE' || action === 'CREATE' ? { field: 'newValue' } : undefined,
        ipAddress: `192.168.1.${Math.floor(Math.random() * 255) + 1}`,
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        userId: user.id,
      },
    });
  }

  console.log('✅ Database seeded successfully!');
  console.log('\n🦸 Super Admin Login:');
  console.log(`Email: superadmin@gamenation.com`);
  console.log(`Password: superadmin123\n`);
  console.log('🔑 Admin Login:');
  console.log(`Email: admin@gamenation.com`);
  console.log(`Password: admin123\n`);
  console.log('👤 Moderator Login:');
  console.log(`Email: moderator@gamenation.com`);
  console.log(`Password: mod123\n`);
  console.log('👥 Player Logins:');
  console.log('Email: player1@gamenation.com - player15@gamenation.com');
  console.log('Password: password123\n');
}

// Execute the main function
main()
  .catch((e) => {
    console.error('\n❌ Error seeding database:');
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });