import { Router, type IRouter } from "express";
import { db, applicationsTable, accessCodesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { randomBytes } from "crypto";
import { markCodeUsed } from "../lib/session-store.js";

const router: IRouter = Router();

function requireAdmin(req: any, res: any, next: any): void {
  if ((req.session as any)?.role !== "admin") {
    res.status(401).json({ error: "Unauthorized", message: "Admin access required." });
    return;
  }
  next();
}

function requireCandidate(req: any, res: any, next: any): void {
  if ((req.session as any)?.role !== "candidate") {
    res.status(401).json({ error: "Unauthorized", message: "Candidate session required." });
    return;
  }
  next();
}

function sanitize(str: string): string {
  return str.trim().replace(/<[^>]*>/g, "").substring(0, 5000);
}

router.post("/applications/submit", requireCandidate, async (req, res): Promise<void> => {
  const session = req.session as any;
  const code = session.code as string;

  const existing = await db
    .select()
    .from(applicationsTable)
    .where(eq(applicationsTable.code, code));

  if (existing.length > 0) {
    res.status(400).json({ error: "Already submitted", message: "This code has already been used." });
    return;
  }

  const { fullName, age, country, stateRegion, whyJoin, experience, agreedToTos } = req.body;

  if (!fullName || !age || !country || !stateRegion || !whyJoin || !agreedToTos) {
    res.status(400).json({ error: "Validation error", message: "All required fields must be filled." });
    return;
  }

  const parsedAge = parseInt(age, 10);
  if (isNaN(parsedAge) || parsedAge < 18 || parsedAge > 120) {
    res.status(400).json({ error: "Validation error", message: "You must be at least 18 years old." });
    return;
  }

  const sanitizedName = sanitize(String(fullName));
  const sanitizedWhy = sanitize(String(whyJoin));
  const sanitizedExp = experience ? sanitize(String(experience)) : undefined;
  const sanitizedCountry = sanitize(String(country));
  const sanitizedState = sanitize(String(stateRegion));

  if (sanitizedName.length < 2) {
    res.status(400).json({ error: "Validation error", message: "Full name is too short." });
    return;
  }
  if (sanitizedWhy.length < 50) {
    res.status(400).json({ error: "Validation error", message: "Please provide at least 50 characters for 'Why join'." });
    return;
  }

  const id = randomBytes(16).toString("hex");
  const confirmationNumber = "KDT-" + randomBytes(4).toString("hex").toUpperCase();

  await db.insert(applicationsTable).values({
    id,
    code,
    fullName: sanitizedName,
    age: parsedAge,
    country: sanitizedCountry,
    stateRegion: sanitizedState,
    whyJoin: sanitizedWhy,
    experience: sanitizedExp ?? null,
    status: "pending",
    confirmationNumber,
  });

  await markCodeUsed(code);

  res.json({ success: true, confirmationNumber, message: "Application submitted successfully." });
});

router.get("/applications/export", requireAdmin, async (_req, res): Promise<void> => {
  const apps = await db
    .select()
    .from(applicationsTable)
    .orderBy(desc(applicationsTable.submittedAt));

  const headers = ["ID", "Code", "Name", "Age", "Country", "State/Region", "Why Join", "Experience", "Submitted", "Status", "Confirmation"];
  const rows = apps.map((a) => [
    a.id,
    a.code,
    `"${a.fullName.replace(/"/g, '""')}"`,
    a.age,
    `"${a.country.replace(/"/g, '""')}"`,
    `"${a.stateRegion.replace(/"/g, '""')}"`,
    `"${a.whyJoin.replace(/"/g, '""')}"`,
    `"${(a.experience ?? "").replace(/"/g, '""')}"`,
    a.submittedAt.toISOString(),
    a.status,
    a.confirmationNumber,
  ]);

  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename="kdt-applications.csv"`);
  res.send(csv);
});

router.get("/applications/list", requireAdmin, async (_req, res): Promise<void> => {
  const apps = await db
    .select()
    .from(applicationsTable)
    .orderBy(desc(applicationsTable.submittedAt));

  res.json({
    applications: apps.map((a) => ({
      id: a.id,
      code: a.code,
      fullName: a.fullName,
      age: a.age,
      country: a.country,
      stateRegion: a.stateRegion,
      whyJoin: a.whyJoin,
      experience: a.experience ?? undefined,
      submittedAt: a.submittedAt.toISOString(),
      status: a.status,
      confirmationNumber: a.confirmationNumber,
    })),
    total: apps.length,
  });
});

router.get("/applications/:id", requireAdmin, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

  const [app] = await db
    .select()
    .from(applicationsTable)
    .where(eq(applicationsTable.id, rawId));

  if (!app) {
    res.status(404).json({ error: "Not found", message: "Application not found." });
    return;
  }

  res.json({
    application: {
      id: app.id,
      code: app.code,
      fullName: app.fullName,
      age: app.age,
      country: app.country,
      stateRegion: app.stateRegion,
      whyJoin: app.whyJoin,
      experience: app.experience ?? undefined,
      submittedAt: app.submittedAt.toISOString(),
      status: app.status,
      confirmationNumber: app.confirmationNumber,
    },
  });
});

router.post("/applications/:id/review", requireAdmin, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

  const [app] = await db
    .update(applicationsTable)
    .set({ status: "reviewed" })
    .where(eq(applicationsTable.id, rawId))
    .returning();

  if (!app) {
    res.status(404).json({ error: "Not found", message: "Application not found." });
    return;
  }

  res.json({ success: true, message: "Application marked as reviewed." });
});

export default router;
