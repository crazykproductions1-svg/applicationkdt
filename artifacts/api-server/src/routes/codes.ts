import { Router, type IRouter } from "express";
import { db, accessCodesTable } from "@workspace/db";
import { generateCodes } from "../lib/session-store.js";
import { desc } from "drizzle-orm";

const router: IRouter = Router();

function requireAdmin(req: any, res: any, next: any): void {
  if ((req.session as any)?.role !== "admin") {
    res.status(401).json({ error: "Unauthorized", message: "Admin access required." });
    return;
  }
  next();
}

router.post("/codes/generate", requireAdmin, async (req, res): Promise<void> => {
  const { count } = req.body as { count?: number };

  if (!count || typeof count !== "number" || count < 1 || count > 50) {
    res.status(400).json({ error: "Bad Request", message: "Count must be between 1 and 50." });
    return;
  }

  const codes = await generateCodes(Math.floor(count));
  res.json({ codes, count: codes.length });
});

router.get("/codes/list", requireAdmin, async (_req, res): Promise<void> => {
  const codes = await db
    .select()
    .from(accessCodesTable)
    .orderBy(desc(accessCodesTable.createdAt));

  res.json({
    codes: codes.map((c) => ({
      code: c.code,
      status: c.status,
      createdAt: c.createdAt.toISOString(),
      usedAt: c.usedAt ? c.usedAt.toISOString() : undefined,
    })),
    total: codes.length,
  });
});

export default router;
