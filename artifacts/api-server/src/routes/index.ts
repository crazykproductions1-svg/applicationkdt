import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import codesRouter from "./codes.js";
import applicationsRouter from "./applications.js";
import spectateRouter from "./spectate.js";
import githubRouter from "./github.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(codesRouter);
router.use(applicationsRouter);
router.use(spectateRouter);
router.use(githubRouter);

export default router;
