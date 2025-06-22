// prisma/seed.ts
import { PrismaClient, Role, AchievementStatus, ActionType } from '@prisma/client';
import { hash } from 'bcrypt';

const prisma = new PrismaClient();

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
  const admin = await prisma.user.create({
    data: {
      email: 'admin@gamenation.com',
      username: 'admin',
      password: await hash('admin123', 10),
      role: Role.ADMIN,
      fullName: 'Admin User',
      bio: 'System administrator with full access to all features.',
      avatar: 'https://api.dicebear.com/8.x/avataaars/svg?seed=admin',
    },
  });

  const moderator = await prisma.user.create({
    data: {
      email: 'moderator@gamenation.com',
      username: 'moderator',
      password: await hash('mod123', 10),
      role: Role.MODERATOR,
      fullName: 'Moderator User',
      bio: 'Community moderator responsible for content review.',
      avatar: 'https://api.dicebear.com/8.x/avataaars/svg?seed=moderator',
    },
  });

  // Create regular players
  const allUsers = [admin, moderator];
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

  for (let i = 0; i < 8; i++) {
    const player = await prisma.user.create({
      data: {
        email: `player${i + 1}@gamenation.com`,
        username: `player${i + 1}`,
        password: await hash('password123', 10),
        role: Role.PLAYER,
        fullName: `Player ${String.fromCharCode(65 + i)}`,
        bio: playerBios[i % playerBios.length],
        avatar: `https://api.dicebear.com/8.x/avataaars/svg?seed=player${i + 1}`,
      },
    });
    allUsers.push(player);
  }

  // Add social media for users
  console.log('🔗 Adding social media links...');
  const socialPlatforms = ['twitter', 'twitch', 'youtube', 'discord'];
  const socialHandles = [
    { twitter: 'gamer123', twitch: 'gamer123', youtube: 'c/gamer123', discord: 'gamer123#1234' },
    { twitter: 'progamer', twitch: 'progamer', youtube: 'c/progamer', discord: 'progamer#5678' },
    { twitter: 'esportsfan', twitch: 'esportsfan', youtube: 'c/esportsfan', discord: 'esportsfan#9012' },
    { twitter: 'speedrunner', twitch: 'speedrunner', youtube: 'c/speedrunner', discord: 'speedrun#3456' },
    { twitter: 'gamedev', twitch: 'gamedev', youtube: 'c/gamedev', discord: 'gamedev#7890' },
    { twitter: 'retrogamer', twitch: 'retrogamer', youtube: 'c/retrogamer', discord: 'retro#1234' },
    { twitter: 'raidleader', twitch: 'raidleader', youtube: 'c/raidleader', discord: 'raidleader#5678' },
    { twitter: 'fpspro', twitch: 'fpspro', youtube: 'c/fpspro', discord: 'fpspro#9012' },
  ];

  for (let i = 0; i < allUsers.length; i++) {
    const user = allUsers[i];
    const handleIndex = i % socialHandles.length;
    const handles = socialHandles[handleIndex];

    for (const platform of socialPlatforms) {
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
  const games = await Promise.all([
    prisma.game.create({
      data: {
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
    }),
    prisma.game.create({
      data: {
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
    }),
    prisma.game.create({
      data: {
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
    }),
  ]);

  // Create achievement categories
  console.log('🏆 Creating achievement categories...');
  const categories = await Promise.all([
    prisma.achievementCategory.create({
      data: {
        name: 'Combat',
        description: 'Achievements related to combat and fighting',
      },
    }),
    prisma.achievementCategory.create({
      data: {
        name: 'Exploration',
        description: 'Achievements for exploring the game world',
      },
    }),
    prisma.achievementCategory.create({
      data: {
        name: 'Collection',
        description: 'Achievements for collecting items',
      },
    }),
  ]);

  // Create achievements
  console.log('🏅 Creating achievements...');
  const achievements: { id: string; title: string; status: AchievementStatus; userId: string }[] = [];
  const achievementTitles = [
    'First Blood', 'Master Assassin', 'Treasure Hunter', 'Explorer',
    'Pacifist', 'Speed Runner', 'Completionist', 'Legendary Hero'
  ];
  const achievementDescriptions = [
    'Get your first kill', 'Eliminate 100 enemies', 'Find all hidden treasures',
    'Discover all locations', 'Complete a level without attacking',
    'Finish the game under 2 hours', 'Unlock all achievements', 'Reach max level'
  ];

  for (let i = 0; i < 20; i++) {
    const game = games[Math.floor(Math.random() * games.length)];
    const category = categories[Math.floor(Math.random() * categories.length)];
    const user = allUsers[Math.floor(Math.random() * allUsers.length)]; // Random user for each achievement
    const status = [
      AchievementStatus.APPROVED,
      AchievementStatus.PENDING,
      AchievementStatus.REJECTED
    ][Math.floor(Math.random() * 3)];

    const achievement = await prisma.achievement.create({
      data: {
        title: achievementTitles[i % achievementTitles.length],
        description: achievementDescriptions[i % achievementDescriptions.length],
        gameId: game.id,
        categoryId: category.id,
        userId: user.id, // Assign to a random user
        status,
        verifiedBy: status === AchievementStatus.APPROVED ? admin.id : undefined,
        verifiedAt: status === AchievementStatus.APPROVED ? new Date() : undefined,
        rejectionReason: status === AchievementStatus.REJECTED ? 'Inappropriate content' : undefined,
      },
      select: {
        id: true,
        title: true,
        status: true,
        userId: true
      },
    });
    achievements.push(achievement);
  }

  // Assign achievements to users
  console.log('🏆 Assigning achievements to users...');
  for (const user of allUsers) {
    // Get achievements for this user
    const userAchievements = achievements.filter(a => a.userId === user.id);
    
    console.log(`User ${user.username} has ${userAchievements.length} achievements`);
  }

  // Create audit logs
  console.log('📝 Creating audit logs...');
  const actions = Object.values(ActionType);
  const entities = ['User', 'Achievement', 'Game', 'Category'];
  
  for (let i = 0; i < 50; i++) {
    const user = allUsers[Math.floor(Math.random() * allUsers.length)];
    const action = actions[Math.floor(Math.random() * actions.length)];
    const entityType = entities[Math.floor(Math.random() * entities.length)];
    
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
}

main()
  .catch((e) => {
    console.error('\n❌ Error seeding database:');
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });