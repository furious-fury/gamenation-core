import request from "supertest";
import { app } from "../src/app";  // Named import, not default
import { PrismaClient } from "@prisma/client";  // Direct Prisma import
import { describe, it, expect, beforeEach, afterAll } from "@jest/globals";

const prisma = new PrismaClient();  // Create instance

describe("Auth Routes", () => {
  beforeEach(async () => {
    await prisma.user.deleteMany();
  });

  it("should signup a new user", async () => {
    const res = await request(app).post("/api/auth/signup").send({
      email: "test@example.com",
      username: "testuser",
      password: "password123",
    });

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty("token");
    expect(res.body.user.email).toBe("test@example.com");
  });

  it("should login an existing user", async () => {
    await request(app).post("/api/auth/signup").send({
      email: "test2@example.com",
      username: "testuser2",
      password: "password123",
    });

    const res = await request(app).post("/api/auth/login").send({
      email: "test2@example.com",
      password: "password123",
    });

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty("token");
  });

  it("should not login with wrong password", async () => {
    await request(app).post("/api/auth/signup").send({
      email: "fail@example.com",
      username: "failuser",
      password: "password123",
    });

    const res = await request(app).post("/api/auth/login").send({
      email: "fail@example.com",
      password: "wrongpass",
    });

    expect(res.statusCode).toBe(401);
  });
});
