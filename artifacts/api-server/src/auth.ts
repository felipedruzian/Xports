import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import type { Request, Response, NextFunction } from "express";
import { config } from "./config";
import { errorResponseSchema } from "@workspace/shared";

declare global {
  namespace Express {
    interface Request {
      authProfileId?: number;
    }
  }
}

export interface SessionPayload extends JWTPayload {
  profileId: number;
  handle: string;
}

function getSecret(): Uint8Array {
  return new TextEncoder().encode(config.sessionSecret);
}

export async function signSession(payload: Omit<SessionPayload, keyof JWTPayload>): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getSecret());
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as SessionPayload;
  } catch {
    return null;
  }
}

const PUBLIC_PATHS: Array<[string, string]> = [
  ["POST", "/bookmarks"],
  ["GET", "/health"],
  ["GET", "/ai/options"],
  ["POST", "/profiles"],
];

export async function authMiddleware(req: Request, res: Response, next: NextFunction): Promise<void> {
  const isPublic = PUBLIC_PATHS.some(
    ([method, path]) => req.method === method && req.path === path,
  );

  if (isPublic) {
    next();
    return;
  }

  const authHeader = req.header("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json(errorResponseSchema.parse({ error: "Autenticação necessária. Importe seus bookmarks para acessar." }));
    return;
  }

  const session = await verifySession(authHeader.slice(7));
  if (!session) {
    res.status(401).json(errorResponseSchema.parse({ error: "Sessão inválida ou expirada. Reimporte seus bookmarks." }));
    return;
  }

  req.authProfileId = session.profileId;
  next();
}
