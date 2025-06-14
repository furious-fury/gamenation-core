import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Create achievement categories
  await prisma.achievementCategory.createMany({
    data: [
      { name: 'FPS' },
      { name: 'MOBA' },
      { name: 'RPG' },
      { name: 'Sports' },
    ],
    skipDuplicates: true,
  });

  console.log('Seed data inserted.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
