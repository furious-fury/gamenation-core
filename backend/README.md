# GameNation Core Backend

A TypeScript-based backend service for GameNation, built with Express.js and Prisma ORM, featuring achievement tracking, user authentication, and role-based access control.

## 🚀 Features

- **User Authentication** - JWT-based authentication with role-based access
- **Achievement System** - Submit, view, and manage gaming achievements
- **Voting System** - Vote for your favorite achievements
- **Admin Dashboard** - Manage users, achievements, and moderation
- **RESTful API** - Clean, consistent API design

## 🛠 Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL (via Supabase)
- **ORM**: Prisma
- **Authentication**: JWT
- **Validation**: Zod
- **Testing**: Jest

## 📁 Project Structure

```
backend/
├── src/
│   ├── config/               # Environment config
│   ├── controllers/          # Route logic
│   ├── middlewares/          # Error & auth middleware
│   ├── models/               # Prisma client setup
│   ├── routes/               # Route definitions
│   ├── services/             # Business logic
│   ├── utils/                # Helper functions
│   └── validators/           # Zod schemas
├── prisma/                   # Prisma schema + seed
├── tests/                    # Backend tests
├── .env
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

## 🧪 Scripts

```bash
npm install     # Install dependencies
npm run dev     # Start development server
npm run build   # Compile TypeScript
npm run test    # Run tests
npm run seed    # Seed database with test data
```

## 🌐 API Endpoints

### 🔐 Authentication

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user profile (requires auth)

### 🏆 Achievements

- `GET /api/achievements` - List all approved achievements
- `GET /api/achievements/:id` - Get achievement by ID
- `POST /api/achievements` - Submit new achievement (requires auth)
- `PUT /api/achievements/:id` - Update achievement (owner or admin)

### 🗳 Voting

- `POST /api/vote/cast` - Cast a vote for a nomination (requires auth)
- `GET /api/vote/votes/count/:nominationId` - Get vote count for a nomination

### � Admin Endpoints (require admin role)

- `GET /api/admin/stats` - Get system statistics
- `GET /api/admin/achievements` - List all achievements (admin view)
- `GET /api/admin/achievements/pending` - List pending achievements
- `PUT /api/admin/achievements/:id/approve` - Approve achievement
- `PUT /api/admin/achievements/:id/reject` - Reject achievement

### 🏅 Soft Achievements

- `GET /api/soft-achievements/nominations` - List all nominations
- `GET /api/soft-achievements/nominations/:id` - Get nomination details

## 🔐 User Roles

- **Player** - Default role, can submit and view achievements
- **Moderator** - Can approve/reject achievements, moderate content
- **Admin** - Full system access, user management

## ⚙️ Environment Setup

1. Copy `.env.example` to `.env`
2. Update the environment variables:
   ```
   DATABASE_URL="postgresql://..."
   JWT_SECRET="your_jwt_secret"
   PORT=5000
   NODE_ENV="development"
   ```

3. Install dependencies:
   ```bash
   npm install
   ```

4. Run database migrations:
   ```bash
   npx prisma migrate dev
   ```

5. Seed the database (optional):
   ```bash
   npm run seed
   ```

6. Start the development server:
   ```bash
   npm run dev
   ```

## 🧪 Testing

Run tests with:
```bash
npm test
```

Made with 💚 by the dev(fury)
