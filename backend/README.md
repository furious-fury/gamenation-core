# GameNation Core Backend

A TypeScript-based backend service for GameNation, built with Express.js and Prisma ORM, featuring achievement tracking, user authentication, and leaderboards with role-based access control.

## 🚀 Features

- **User Authentication** - JWT-based authentication with role-based access
- **Achievement System** - Submit, view, and manage gaming achievements with status tracking (PENDING/APPROVED/REJECTED)
- **Category Management** - Organize achievements into categories with role-based access control
- **Leaderboards** - Global, game-specific, event-based, and team leaderboards
- **Events & Teams** - Organize gaming events and team competitions
- **Admin Dashboard** - Manage users, achievements, and moderation
- **Email Notifications** - Automated emails for user management actions
- **RESTful API** - Clean, consistent API design with proper security
- **Player Profiles** - View and manage user profiles with achievements, game stats, and social media links

## 🛠 Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL (via Supabase)
- **ORM**: Prisma
- **Authentication**: JWT with bcrypt
- **Email**: Nodemailer with Ethereal for development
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
│   │   ├── category.controller.ts
│   │   ├── leaderboard.controller.ts
│   │   ├── admin.controller.ts
│   │   └── player.controller.ts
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

All API endpoints are prefixed with `/api/v1` for versioning. This allows for future API versions to be introduced without breaking existing clients.

### 🔐 Authentication

- `POST /api/v1/auth/register` - Register a new user
- `POST /api/v1/auth/login` - User login
- `GET /api/v1/auth/me` - Get current user profile (requires auth)
- `POST /api/v1/auth/logout` - Logout user
- `POST /api/v1/auth/logout-secure` - Logout user and blacklist token
- `POST /api/v1/auth/forgot-password` - Request password reset
  - Request body: `{ "email": "user@example.com" }`
  - Returns: `{ "message": "If an account with that email exists, a password reset link has been sent" }`
- `POST /api/v1/auth/reset-password` - Reset password
  - Request body: `{ "token": "reset-token-from-email", "password": "NewSecurePassword123!" }`
  - Password requirements: At least 8 characters, 1 uppercase, 1 lowercase, 1 number, 1 special character
  - Returns: `{ "message": "Password reset successful" }`

### 🏆 Achievements

- `GET /api/v1/achievements` - List all approved achievements
- `GET /api/v1/achievements/:id` - Get achievement by ID
- `POST /api/v1/achievements` - Submit new achievement (requires auth)
- `PUT /api/v1/achievements/:id` - Update achievement (owner or admin)

### 📚 Categories

- `GET /api/v1/categories` - List all achievement categories (requires auth)
- `POST /api/v1/categories` - Create new category (Admin only)
- `PUT /api/v1/categories/:id` - Update category (Admin only)
- `DELETE /api/v1/categories/:id` - Delete category (Strict Admin only, only if no achievements are using it)

### 🏅 Leaderboards

- `GET /api/v1/leaderboard/global` - Global leaderboard across all games
- `GET /api/v1/leaderboard/game/:game` - Leaderboard for specific game
- `GET /api/v1/leaderboard/event/:eventId` - Leaderboard for specific event
- `GET /api/v1/leaderboard/team/:teamId` - Leaderboard for specific team

### 👤 Player Profiles

- `GET /api/v1/players/me` - Get current user's profile (requires auth)
- `GET /api/v1/players/:userId` - Get user profile by ID (public)
- `PUT /api/v1/players/me` - Update own profile (requires auth)
- `DELETE /api/v1/players/:userId` - Delete user account (own account or admin)

### 🎮 Game Management

- `GET /api/v1/games` - List all games (public)
- `GET /api/v1/games/:id` - Get game details by ID (public)
- `POST /api/v1/games` - Create new game (admin only)
- `PUT /api/v1/games/:id` - Update game (admin only)
- `DELETE /api/v1/games/:id` - Delete game (admin only, must have no associated achievements)

### 🎮 Events

- `GET /api/v1/events` - List all events
- `GET /api/v1/events/:id` - Get event details by ID including player stats

### 👑 Admin Endpoints (require admin role)

#### Statistics
- `GET /api/v1/admin/stats` - Get system statistics including:
  - User counts (total, admins, moderators, players)
  - Game statistics (total, active, inactive)
  - Achievement metrics (total, pending, approved, rejected)
  - Soft achievement metrics (total, active)
  - Event statistics (total, upcoming)
  - Recent activities (games, achievements, events, soft achievements)

#### User Management
- `GET /api/v1/admin/users` - List all users (Strict Admin only)
- `PUT /api/v1/admin/users/:id/role` - Update user role (Strict Admin only)
- `DELETE /api/v1/admin/users/:id` - Delete user with email notification (Strict Admin only)

#### Achievement Management
- `GET /api/v1/admin/achievements` - List all achievements (admin view)
- `GET /api/v1/admin/achievements/pending` - List pending achievements for review
- `PUT /api/v1/admin/achievements/:id/approve` - Approve achievement
- `PUT /api/v1/admin/achievements/:id/reject` - Reject achievement with reason
- `PUT /api/v1/admin/achievements/:id` - Update achievement (admin)
- `DELETE /api/v1/admin/achievements/:id` - Delete achievement (admin)

#### Soft Achievement Management
- `GET /api/v1/admin/soft-achievements` - List all soft achievements (admin view)
- `PUT /api/v1/admin/soft-achievements/:id` - Update soft achievement (admin)
- `DELETE /api/v1/admin/soft-achievements/:id` - Delete soft achievement (admin)

#### Nomination Management
- `GET /api/v1/admin/soft-achievements/nominations` - List all nominations (admin view)
- `PUT /api/v1/admin/soft-achievements/nominations/:id` - Update nomination (admin)
- `DELETE /api/v1/admin/soft-achievements/nominations/:id` - Delete nomination (admin)

#### Event Management
- `POST /api/v1/admin/events` - Create new event (admin/moderator)
- `PUT /api/v1/admin/events/:id` - Update event details (admin/moderator)
- `DELETE /api/v1/admin/events/:id` - Delete event and related player stats (admin/moderator)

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
   
   # Email Configuration
   SMTP_HOST=smtp.example.com
   SMTP_PORT=587
   SMTP_SECURE=false  # true for 465, false for other ports
   SMTP_USER=your-email@example.com
   SMTP_PASS=your-email-password
   EMAIL_FROM=noreply@yourdomain.com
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

### Core Systems

#### 1. Authentication & Authorization
- JWT-based authentication with role-based access control (RBAC)
- Three-tier role system: Players, Moderators, and Admins
- Secure password hashing with bcrypt
- Token blacklisting for secure logout

#### 2. Achievement System
- **Standard Achievements**: Permanent, verified accomplishments with status tracking (PENDING/APPROVED/REJECTED)
- **Soft Achievements**: Temporary or community-driven recognitions
- **Nominations & Voting**: Community can nominate and vote for soft achievements
- **Moderation Workflow**: Admin/moderator approval system for all submissions

#### 3. Event Management
- **Event Creation & Management**: Organize gaming events with details like date, location, and description
- **Player Statistics**: Track player performance and statistics per event
- **Role-Based Access**: Admin/Moderator controlled event management
- **Flexible Scheduling**: Support for both one-time and recurring events

#### 4. Leaderboard System
- Global leaderboards across all games
- Game-specific rankings
- Event-based competitions
- Team-based leaderboards

### Data Flow

1. **User Submissions**
   - Players submit achievements with evidence
   - Community members nominate for soft achievements
   - Votes are cast on nominations

2. **Moderation**
   - Admins/Moderators review submissions
   - Achievements are approved, rejected, or marked for revision
   - Event results are verified and finalized

3. **Display & Recognition**
   - Approved achievements appear on user profiles
   - Leaderboards are updated in real-time
   - Event statistics and results are published

4. **Administration**
   - System admins manage users, roles, and permissions
   - Content moderation and community management
   - System health monitoring and maintenance

### Security & Performance

- **Data Protection**: Input validation and sanitization
- **Rate Limiting**: Protection against abuse
- **Caching**: Optimized database queries and response caching
- **Error Handling**: Comprehensive error logging and user-friendly messages
- **API Security**: JWT validation, CORS, and helmet middleware

### Scalability

- Stateless API design for horizontal scaling
- Efficient database indexing and query optimization
- Modular architecture for easy feature additions
- Environment-based configuration for different deployment scenarios

## 🔄 API Versioning

The API uses URL versioning (e.g., `/api/v1/...`). The current version is managed in `src/constants/api.ts` for easy updates.

To update the API version:
1. Update the `API_BASE` constant in `src/constants/api.ts`
2. Ensure backward compatibility or implement version migration
3. Update API documentation

Example of versioned endpoints:
- `GET /api/v1/games` - Current version
- `GET /api/v2/games` - Future version (when implemented)

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
