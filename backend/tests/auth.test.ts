// tests/auth.test.ts
import request from "supertest";
import { app } from "../src/app";
import { PrismaClient } from "@prisma/client";
import { beforeAll, beforeEach, afterAll, describe, it, expect } from "@jest/globals";

const prisma = new PrismaClient();

beforeAll(async () => {
  // Ensure clean state at start - only delete auth test users
  await prisma.user.deleteMany({
    where: {
      email: {
        contains: 'authtest'
      }
    }
  });
});

beforeEach(async () => {
  // Clean up only auth test users before each test to ensure isolation
  await prisma.user.deleteMany({
    where: {
      email: {
        contains: 'authtest'
      }
    }
  });
});

afterAll(async () => {
  // Clean up only auth test users
  await prisma.user.deleteMany({
    where: {
      email: {
        contains: 'authtest'
      }
    }
  });
  await prisma.$disconnect();
});

let jwtToken: string;

describe("Auth Routes", () => {
  it("should register a new user", async () => {
    const testUser = {
      email: "authtest1@example.com",
      username: "authtestuser1",
      password: "password123",
    };
    
    const res = await request(app).post("/api/auth/register").send(testUser);
    expect(res.statusCode).toBe(201);
    expect(res.body.token).toBeDefined();
    jwtToken = res.body.token; // Save token for later tests
  });

  it("should not allow duplicate email", async () => {
    // First create a user
    await request(app).post("/api/auth/register").send({
      email: "authtest2@example.com",
      username: "authtestuser2",
      password: "password123",
    });

    // Then try to create another with same email
    const duplicateEmailUser = {
      email: "authtest2@example.com", // Same email
      username: "authtestuser3", // Different username
      password: "password123",
    };
    
    const res = await request(app).post("/api/auth/register").send(duplicateEmailUser);
    expect(res.statusCode).toBe(409);
    expect(res.body.message).toBe("Email already exists");
  });

  it("should not allow duplicate username", async () => {
    // First create a user
    await request(app).post("/api/auth/register").send({
      email: "authtest4@example.com",
      username: "authtestuser4",
      password: "password123",
    });

    // Then try to create another with same username
    const duplicateUsernameUser = {
      email: "authtest5@example.com", // Different email
      username: "authtestuser4", // Same username
      password: "password123",
    };
    
    const res = await request(app).post("/api/auth/register").send(duplicateUsernameUser);
    expect(res.statusCode).toBe(409);
    expect(res.body.message).toBe("Username already exists");
  });

  it("should login the user", async () => {
    // First register a user
    await request(app).post("/api/auth/register").send({
      email: "authtest6@example.com",
      username: "authtestuser6",
      password: "password123",
    });

    // Then login
    const res = await request(app).post("/api/auth/login").send({
      email: "authtest6@example.com",
      password: "password123",
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
    jwtToken = res.body.token;
  });

  it("should not login with wrong password", async () => {
    // First register a user
    await request(app).post("/api/auth/register").send({
      email: "authtest7@example.com",
      username: "authtestuser7",
      password: "password123",
    });

    // Then try to login with wrong password
    const res = await request(app).post("/api/auth/login").send({
      email: "authtest7@example.com",
      password: "wrongpassword",
    });
    expect(res.statusCode).toBe(401);
    expect(res.body.message).toBe("Invalid credentials");
  });

  it("should fetch current user with token", async () => {
    // First register and get token
    const registerRes = await request(app).post("/api/auth/register").send({
      email: "authtest8@example.com",
      username: "authtestuser8",
      password: "password123",
    });
    const token = registerRes.body.token;

    // Then fetch user info
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.email).toBe("authtest8@example.com");
  });

  it("should not fetch user without token", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.statusCode).toBe(401);
    expect(res.body.message).toBe("No token");
  });
});
