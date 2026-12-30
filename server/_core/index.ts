import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { getUserByEmail } from "../db";
import { ENV } from "./env";
import { runMigrations } from "./migrate";
import { handleStripeWebhook } from "../stripeWebhook";
import { serveStatic, setupVite } from "./vite";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

/** Says in the logs whether the Users page has an owner who can open it. */
async function logOwnerAccountStatus() {
  try {
    const owner = ENV.ownerEmail ? await getUserByEmail(ENV.ownerEmail) : undefined;
    console.log(`[Admin] Owner account: ${owner ? owner.role : "not created yet"}`);
  } catch (error) {
    console.warn("[Admin] Could not check the owner account:", error);
  }
}

async function startServer() {
  await runMigrations();
  await logOwnerAccountStatus();

  const app = express();
  const server = createServer(app);
  // Stripe needs the raw, unparsed body to verify webhook signatures — must
  // be registered before the JSON body parser below, which would otherwise
  // consume and transform the body first.
  app.post("/api/stripe/webhook", express.raw({ type: "application/json" }), handleStripeWebhook);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
