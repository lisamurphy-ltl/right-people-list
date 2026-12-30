import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./db", async original => ({
  ...(await original<typeof import("./db")>()),
  listUsersForAdmin: vi.fn(async () => []),
}));

import { ENV } from "./_core/env";
import type { TrpcContext } from "./_core/context";
import { appRouter } from "./routers";

const caller = (user: { email: string; role: "user" | "admin" } | null) =>
  appRouter.createCaller({ user, req: {}, res: {} } as unknown as TrpcContext);

describe("admin.users", () => {
  beforeEach(() => { ENV.ownerEmail = "owner@example.com"; });

  it("opens for the owner", async () => {
    await expect(caller({ email: "Owner@example.com", role: "admin" }).admin.users()).resolves.toEqual([]);
  });
  it.each([
    ["signed-out visitors", null],
    ["ordinary users", { email: "a@example.com", role: "user" as const }],
    ["admins who are not the owner", { email: "a@example.com", role: "admin" as const }],
    ["the owner email without the admin role", { email: "owner@example.com", role: "user" as const }],
  ])("refuses %s", async (_label, user) => {
    await expect(caller(user).admin.users()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
  it("refuses everyone when no owner is set", async () => {
    ENV.ownerEmail = "";
    await expect(caller({ email: "", role: "admin" }).admin.users()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
