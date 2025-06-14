# GameNationAfrica Backend

This is the backend API for the GameNationAfrica platform — a community-driven app that tracks and showcases the achievements of African gamers.

## 🛠 Tech Stack
- **Node.js** + **TypeScript**
- **Express** framework
- **Prisma** ORM
- **PostgreSQL** database
- **Zod** for validation
- **Jest** + **Supertest** for testing

---

## 📁 Folder Structure
```
backend/
├── src/
│   ├── app.ts                # Express app config
│   ├── server.ts             # HTTP server entry point
│   ├── config/               # Environment config
│   ├── controllers/          # Route logic
│   ├── middlewares/          # Error & auth middleware
│   ├── models/               # Prisma client setup
│   ├── routes/               # Route definitions
│   ├── services/             # Business logic
│   ├── utils/                # Helper functions
│   └── validators/           # Zod schemas
├── prisma/                   # Prisma schema + seed
├── tests/                    # Backend tests (centralized)
├── .env
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

## 🧪 Scripts
```bash
npm run dev         # Start dev server
npm run build       # Compile TypeScript
npm run test        # Run backend tests
```

## 🌐 API Endpoints (MVP)
- `POST /api/achievements/submit` — Submit a new achievement
- `GET /api/achievements/:id` — Get achievement by ID
- `GET /api/achievements` — List + filter achievements
- `POST /api/auth/login` — Login
- `POST /api/auth/register` — Register new user

## 🔐 Auth Roles (Planned)
- **Player** — Submit/view achievements
- **Admin** — Validate/feature submissions
- **Moderator** — Comment moderation, user flags

## ⚙️ Environment Setup
Create a `.env` file in the backend root:
```env
DATABASE_URL=postgresql://user:pass@localhost:5432/gamenation
JWT_SECRET=your_jwt_secret
PORT=5000
```

## 📌 Future Improvements
- Role-based access control
- Advanced search filters
- Email verification + password reset
- Rate limiting & security hardening

---
Made with 💚 by the dev(fury)
