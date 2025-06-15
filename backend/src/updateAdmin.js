const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function createAdmin() {
  try {
    // Update the user with email admin@gamenation.com to ADMIN role
    const admin = await prisma.user.update({
      where: { email: 'admin@gamenation.com' },
      data: { role: 'ADMIN' },
      select: { id: true, email: true, username: true, role: true }
    });
    
    console.log('✅ Admin user created:', admin);
  } catch (error) {
    console.error('❌ Error creating admin:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();