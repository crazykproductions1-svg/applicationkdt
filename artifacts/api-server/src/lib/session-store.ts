import { db, accessCodesTable, applicationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export interface SpectateSession {
  sessionId: string;
  code: string;
  maskedCode: string;
  startedAt: Date;
  lastActivity: Date;
  currentStep: string;
  formData: Record<string, unknown>;
}

const activeSessions = new Map<string, SpectateSession>();

export function startSession(sessionId: string, code: string): void {
  const masked = code.substring(0, 6) + "******";
  activeSessions.set(sessionId, {
    sessionId,
    code,
    maskedCode: masked,
    startedAt: new Date(),
    lastActivity: new Date(),
    currentStep: "filling_form",
    formData: {},
  });
}

export function updateSession(sessionId: string, formData: Record<string, unknown>): void {
  const session = activeSessions.get(sessionId);
  if (session) {
    session.lastActivity = new Date();
    session.formData = formData;
  }
}

export function endSession(sessionId: string): void {
  activeSessions.delete(sessionId);
}

export function getSession(sessionId: string): SpectateSession | undefined {
  return activeSessions.get(sessionId);
}

export function getAllSessions(): SpectateSession[] {
  return Array.from(activeSessions.values());
}

export async function generateCodes(count: number): Promise<string[]> {
  const crypto = await import("crypto");
  const CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const codes: string[] = [];

  for (let i = 0; i < count; i++) {
    let code = "";
    while (code.length < 12) {
      const byte = crypto.randomBytes(1)[0];
      if (byte < CHARSET.length * Math.floor(256 / CHARSET.length)) {
        code += CHARSET[byte % CHARSET.length];
      }
    }
    codes.push(code);
  }

  await db.insert(accessCodesTable).values(codes.map((code) => ({ code }))).onConflictDoNothing();
  return codes;
}

export async function validateCode(
  code: string
): Promise<"admin" | "candidate" | "invalid"> {
  const adminCode = process.env["ADMIN_CODE"];
  if (adminCode && code === adminCode) return "admin";

  const [row] = await db
    .select()
    .from(accessCodesTable)
    .where(eq(accessCodesTable.code, code));

  if (!row) return "invalid";
  if (row.status === "used") return "invalid";
  return "candidate";
}

export async function markCodeUsed(code: string): Promise<void> {
  await db
    .update(accessCodesTable)
    .set({ status: "used", usedAt: new Date() })
    .where(eq(accessCodesTable.code, code));
}

export async function hasSubmittedApplication(code: string): Promise<boolean> {
  const [app] = await db
    .select()
    .from(applicationsTable)
    .where(eq(applicationsTable.code, code));
  return !!app;
}
