import { Router, type IRouter } from "express";
import { exec } from "child_process";
import { promisify } from "util";
import { logger } from "../lib/logger.js";

const execAsync = promisify(exec);
const router: IRouter = Router();

function requireAdmin(req: any, res: any, next: any): void {
  if ((req.session as any)?.role !== "admin") {
    res.status(401).json({ error: "Unauthorized", message: "Admin access required." });
    return;
  }
  next();
}

function sanitizeToken(token: string): string {
  return token.replace(/[^a-zA-Z0-9_\-\.]/g, "");
}

router.post("/github/repos", requireAdmin, async (req, res): Promise<void> => {
  const { token } = req.body as { token?: string };

  if (!token || typeof token !== "string" || token.trim().length === 0) {
    res.status(400).json({ error: "Bad Request", message: "GitHub token is required." });
    return;
  }

  const cleanToken = sanitizeToken(token.trim());

  try {
    const response = await fetch("https://api.github.com/user/repos?per_page=100&sort=updated&type=all", {
      headers: {
        Authorization: `token ${cleanToken}`,
        Accept: "application/vnd.github.v3+json",
        "User-Agent": "KDT-HR-Portal",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        res.status(401).json({ error: "Unauthorized", message: "Invalid GitHub token. Please check and try again." });
      } else {
        res.status(response.status).json({ error: "GitHub API Error", message: errorText });
      }
      return;
    }

    const repos = (await response.json()) as Array<{
      id: number;
      full_name: string;
      name: string;
      private: boolean;
      description: string | null;
      default_branch: string;
    }>;

    res.json({
      repos: repos.map((r) => ({
        id: r.id,
        fullName: r.full_name,
        name: r.name,
        isPrivate: r.private,
        description: r.description,
        defaultBranch: r.default_branch,
      })),
    });
  } catch (err: any) {
    logger.error({ err }, "Failed to fetch GitHub repos");
    res.status(500).json({ error: "Network Error", message: "Failed to reach GitHub API. Check your connection." });
  }
});

router.post("/github/push", requireAdmin, async (req, res): Promise<void> => {
  const { token, repoFullName, branch, commitMessage } = req.body as {
    token?: string;
    repoFullName?: string;
    branch?: string;
    commitMessage?: string;
  };

  if (!token || !repoFullName) {
    res.status(400).json({ error: "Bad Request", message: "Token and repository are required." });
    return;
  }

  const cleanToken = sanitizeToken(token.trim());
  const cleanRepo = repoFullName.replace(/[^a-zA-Z0-9_\-\.\/]/g, "");
  const cleanBranch = (branch || "main").replace(/[^a-zA-Z0-9_\-\.\/]/g, "");
  const cleanMessage = (commitMessage || "KDT HR Portal update").substring(0, 200);

  const remoteUrl = `https://${cleanToken}@github.com/${cleanRepo}.git`;
  const workspaceRoot = "/home/runner/workspace";
  const logs: string[] = [];

  try {
    const run = async (cmd: string, description: string): Promise<string> => {
      logger.info({ cmd: description }, "Running git command");
      const { stdout, stderr } = await execAsync(cmd, { cwd: workspaceRoot, timeout: 60000 });
      const out = (stdout + stderr).trim();
      if (out) logs.push(`[${description}] ${out}`);
      return out;
    };

    await run("git config user.email 'admin@kdt-hr-portal.local' 2>/dev/null || true", "Set email");
    await run("git config user.name 'KDT Admin' 2>/dev/null || true", "Set name");

    const remoteCheckOut = await execAsync(
      `git remote get-url kdt-github 2>/dev/null || echo "NOT_SET"`,
      { cwd: workspaceRoot }
    );
    if (remoteCheckOut.stdout.trim() === "NOT_SET") {
      await run(`git remote add kdt-github '${remoteUrl}'`, "Add remote");
    } else {
      await run(`git remote set-url kdt-github '${remoteUrl}'`, "Update remote");
    }

    const statusOut = await execAsync("git status --porcelain", { cwd: workspaceRoot });
    if (statusOut.stdout.trim()) {
      await run("git add -A", "Stage all changes");
      await run(`git commit -m '${cleanMessage.replace(/'/g, '"')}' --allow-empty`, "Commit");
      logs.push("[Commit] Changes staged and committed.");
    } else {
      await run(`git commit --allow-empty -m '${cleanMessage.replace(/'/g, '"')}'`, "Empty commit");
      logs.push("[Status] Working tree clean — creating empty commit.");
    }

    await run(`git push kdt-github HEAD:${cleanBranch} --force`, "Push to GitHub");

    await execAsync("git remote remove kdt-github 2>/dev/null || true", { cwd: workspaceRoot });

    res.json({
      success: true,
      message: `Successfully pushed to ${cleanRepo} on branch '${cleanBranch}'.`,
      logs,
    });
  } catch (err: any) {
    await execAsync("git remote remove kdt-github 2>/dev/null || true", { cwd: workspaceRoot }).catch(() => {});
    const errMsg = err.stderr || err.stdout || err.message || "Unknown error";
    const safeMsg = errMsg.replace(cleanToken, "***TOKEN***");
    logger.error({ err: safeMsg }, "GitHub push failed");
    res.status(500).json({
      error: "Push Failed",
      message: safeMsg,
      logs,
    });
  }
});

export default router;
