import { Router, type IRouter } from "express";
import { rateLimit } from "express-rate-limit";
import { validateCode, markCodeUsed, hasSubmittedApplication } from "../lib/session-store.js";

const router: IRouter = Router();

const codeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts", message: "Max 5 attempts per minute. Please wait before trying again." },
});

router.post("/auth/validate-code", codeLimiter, async (req, res): Promise<void> => {
  const { code } = req.body as { code?: string };

  if (!code || typeof code !== "string" || !/^[A-Z0-9]{12}$/.test(code)) {
    res.status(400).json({ valid: false, type: "invalid", message: "Invalid code format." });
    return;
  }

  const type = await validateCode(code);

  if (type === "invalid") {
    res.json({ valid: false, type: "invalid", message: "Access code not found or already used." });
    return;
  }

  if (type === "admin") {
    (req.session as any).role = "admin";
    (req.session as any).code = code;
    res.json({ valid: true, type: "admin" });
    return;
  }

  (req.session as any).role = "candidate";
  (req.session as any).code = code;
  res.json({ valid: true, type: "candidate" });
});

router.get("/auth/session", async (req, res): Promise<void> => {
  const session = req.session as any;
  if (!session.role || session.role === "none") {
    res.json({ authenticated: false, role: "none" });
    return;
  }

  const applicationSubmitted =
    session.role === "candidate" ? await hasSubmittedApplication(session.code) : false;

  res.json({
    authenticated: true,
    role: session.role,
    code: session.role === "candidate" ? session.code : undefined,
    applicationSubmitted,
  });
});

router.post("/auth/logout", (req, res): void => {
  req.session.destroy(() => {
    res.json({ success: true, message: "Logged out successfully." });
  });
});

export default router;
