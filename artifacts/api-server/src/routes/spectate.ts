import { Router, type IRouter } from "express";
import { getAllSessions, getSession } from "../lib/session-store.js";

const router: IRouter = Router();

function requireAdmin(req: any, res: any, next: any): void {
  if ((req.session as any)?.role !== "admin") {
    res.status(401).json({ error: "Unauthorized", message: "Admin access required." });
    return;
  }
  next();
}

router.get("/spectate/sessions", requireAdmin, (_req, res): void => {
  const sessions = getAllSessions();
  res.json({
    sessions: sessions.map((s) => ({
      sessionId: s.sessionId,
      maskedCode: s.maskedCode,
      startedAt: s.startedAt.toISOString(),
      lastActivity: s.lastActivity.toISOString(),
      currentStep: s.currentStep,
    })),
    count: sessions.length,
  });
});

router.get("/spectate/:sessionId", requireAdmin, (req, res): void => {
  const rawId = Array.isArray(req.params.sessionId) ? req.params.sessionId[0] : req.params.sessionId;
  const session = getSession(rawId);

  if (!session) {
    res.status(404).json({ error: "Not found", message: "Session not found or ended." });
    return;
  }

  res.json({
    sessionId: session.sessionId,
    maskedCode: session.maskedCode,
    formData: session.formData,
    currentStep: session.currentStep,
    lastActivity: session.lastActivity.toISOString(),
  });
});

export default router;
