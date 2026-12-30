import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { touchLastActive } from "../db";
import { sdk } from "./sdk";

const ACTIVE_WRITE_INTERVAL_MS = 5 * 60 * 1000;

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;

  try {
    user = await sdk.authenticateRequest(opts.req);
  } catch (error) {
    // Authentication is optional for public procedures.
    user = null;
  }

  // Record activity at most every few minutes; never delay or fail the request.
  if (user && (!user.lastActiveAt || Date.now() - user.lastActiveAt.getTime() > ACTIVE_WRITE_INTERVAL_MS)) {
    void touchLastActive(user.id).catch(error => console.warn("[Activity] Failed to record:", error));
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
  };
}
