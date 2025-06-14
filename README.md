# GameNation Core

> A community-driven platform by GameNationAfrica for tracking, showcasing, and celebrating the achievements of African gamers.

## 🚀 Overview
GameNation Core is the monorepo for [GameNationAfrica](https://gamenation.africa), a community-driven platform where African gamers are recognized, celebrated, and connected. This repository contains both the frontend and backend of the application.

## 🗂 Project Structure
```
/gamenation-core
│
├── backend/        # Node.js + TypeScript API
├── frontend/       # React-based frontend (with Tailwind CSS)
└── tests/          # Centralized testing for backend logic
```

## 🧩 Core Features
- Player profiles and public achievement pages
- Achievement submission and admin validation
- Admin-generated featured achievements
- Commenting and voting on achievement posts
- Search and filtering by player, game, tournament, region, and more
- Centralized news, events, and community announcements
- Notifications and potential campaign support for advertisers

## 📦 Tech Stack
**Backend**
- Node.js + TypeScript
- Express
- Prisma ORM
- PostgreSQL
- Zod for validation
- Jest + Supertest for testing

**Frontend**
- React (or Next.js)
- Tailwind CSS
- TypeScript
- React Query (optional for API state)
- Vite (or Next.js for SSR)

## ⚙️ Getting Started

### 1. Clone the repository
```bash
git clone https://github.com/GameNationAfrica/gamenation-core.git
cd gamenation-core
```

### 2. Setup the Backend
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

### 3. Setup the Frontend
```bash
cd ../frontend
npm install
npm run dev
```

### 4. Run Tests (Backend Only)
```bash
cd ../tests
npm run test
```

## 🧪 Test Commands
- `npm run test` – run all tests
- `npm run test:watch` – watch mode
- `npm run test:coverage` – show test coverage

## 🛣 Roadmap
- [ ] Auth with roles (player/admin/moderator)
- [ ] Submission review system
- [ ] Community voting for select achievements
- [ ] In-app notifications and email hooks
- [ ] Analytics dashboard (admin only)
- [ ] Event listing + RSVPs
- [ ] Responsive frontend with user dashboard

## 🧠 Contributing
If you're passionate about African gaming and want to contribute, feel free to open a PR or reach out via GitHub Issues.

## 🛡 License
MIT License. See [LICENSE](./LICENSE) file.

---
GameNationAfrica © 2025 — Building Africa’s gaming home.
