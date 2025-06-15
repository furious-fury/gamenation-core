# GameNation Core Backend

A TypeScript-based backend service for GameNation, built with Express.js and Prisma ORM, featuring achievement tracking, user authentication, and leaderboards with role-based access control.

## 🚀 Features

- **User Authentication** - JWT-based authentication with role-based access
- **Achievement System** - Submit, view, and manage gaming achievements with status tracking (PENDING/APPROVED/REJECTED)
- **Leaderboards** - Global, game-specific, event-based, and team leaderboards
- **Events & Teams** - Organize gaming events and team competitions
- **Admin Dashboard** - Manage users, achievements, and moderation
- **RESTful API** - Clean, consistent API design with proper security

## 🛠 Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL (via Supabase)
- **ORM**: Prisma
- **Authentication**: JWT with bcrypt
- **Validation**: Zod
- **Testing**: Jest

## 📁 Project Structure

```
backend/
├── src/
│   ├── config/               # Environment config
│   ├── controllers/          # Route logic
│   │   ├── auth.controller.ts
│   │   ├── achievement.controller.ts
│   │   ├── leaderboard.controller.ts
│   │   └── admin.controller.ts
│   ├── middlewares/          # Error & auth middleware
│   ├── models/               # Prisma client setup
│   ├── routes/               # Route definitions
│   ├── services/             # Business logic
│   └── utils/                # Helper functions
├── prisma/                   
│   ├── migrations/           # Database migrations
│   ├── schema.prisma         # Database schema
│   └── seed.ts               # Seed data
├── tests/                    # Test suites
├── .env
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

## 🧪 Scripts

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Reset and seed database
npx prisma migrate reset

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev
```

## 🌐 API Endpoints

### 🔐 Authentication

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user profile (requires auth)
- `POST /api/auth/logout` - Logout user
- `POST /api/auth/logout-secure` - Logout user and blacklist token

### 🏆 Achievements

- `GET /api/achievements` - List all approved achievements
- `GET /api/achievements/:id` - Get achievement by ID
- `POST /api/achievements` - Submit new achievement (requires auth)
- `PUT /api/achievements/:id` - Update achievement (owner or admin)

### 🏅 Leaderboards

- `GET /api/leaderboard/global` - Global leaderboard across all games
- `GET /api/leaderboard/game/:game` - Leaderboard for specific game
- `GET /api/leaderboard/event/:eventId` - Leaderboard for specific event
- `GET /api/leaderboard/team/:teamId` - Leaderboard for specific team

### 🏆 Soft Achievements

- `GET /api/soft-achievements` - List all soft achievements
- `POST /api/soft-achievements` - Create new soft achievement (admin only)
- `GET /api/soft-achievements/nominations` - List all nominations
- `POST /api/soft-achievements/nominations` - Nominate for soft achievement (admin/moderator only)
- `GET /api/soft-achievements/nominations/:id` - Get nomination by ID
- `PUT /api/soft-achievements/nominations/:id` - Update nomination (admin/moderator)
- `DELETE /api/soft-achievements/nominations/:id` - Delete nomination (admin/moderator)
 
### 👑 Admin Endpoints (require admin role)

- `GET /api/admin/stats` - Get system statistics
- `GET /api/admin/achievements` - List all achievements (admin view)
- `GET /api/admin/soft-achievements` - List all soft achievements (admin view)
- `GET /api/admin/soft-achievements/nominations` - List all nominations (admin view)
- `PUT /api/admin/achievements/:id/approve` - Approve achievement
- `PUT /api/admin/achievements/:id/reject` - Reject achievement with reason
- `PUT /api/admin/achievements/:id` - Update achievement (admin)
- `PUT /api/admin/soft-achievements/nominations/:id` - Update nomination (admin)
- `DELETE /api/admin/achievements/:id` - Delete achievement (admin)
- `DELETE /api/admin/soft-achievements/nominations/:id` - Delete nomination (admin)
- `PUT /api/admin/soft-achievements/:id` - Update soft achievement (admin)
- `DELETE /api/admin/soft-achievements/:id` - Delete soft achievement (admin)

## 🔐 User Roles

- **Player** - Default role, can view and submit achievements, participate in events
- **Moderator** - Can manage soft achievements and nominations
- **Admin** - Full system access, user management, and admin dashboard

## ⚙️ Environment Setup

1. Copy `.env.example` to `.env`
2. Update the environment variables:
   ```
   # Database
   DATABASE_URL="postgresql://..."
   
   # JWT
   JWT_SECRET="your_secure_jwt_secret"
   JWT_EXPIRES_IN="7d"
   
   # Server
   PORT=5000
   NODE_ENV="development"
   ```

3. Install dependencies:
   ```bash
   npm install
   ```

4. Set up the database:
   ```bash
   npx prisma migrate dev --name init
   npx prisma generate
   npx prisma db seed
   ```

5. Start the development server:
   ```bash
   npm run dev
   ```

## 🧪 Testing

Run the test suite:
```bash
npm test
```

## 🔄 Database Management

- Generate migrations after schema changes:
  ```bash
  npx prisma migrate dev --name your_migration_name
  ```

- Reset and reseed the database:
  ```bash
  npx prisma migrate reset
  ```

## 🧠 System Design Overview

### Achievement System

GameNation features a robust achievement system with the following key components:

- **Achievement**: Permanent, verified player accomplishments that appear on user profiles
- **Soft Achievement**: Temporary or event-based recognitions managed by admins
- **Nominations**: Admin/moderator submitted candidates for soft achievements

### User Roles & Permissions

- **Players**: Can view achievements and participate in events
- **Moderators**: Can manage soft achievements and nominations
- **Admins**: Full system access including user management and system configuration

### Data Flow

1. Players submit achievements for verification
2. Admins review and approve/reject submissions
3. Approved achievements are displayed on user profiles
4. Admins can create special events and soft achievements
5. System generates and updates leaderboards based on achievements
