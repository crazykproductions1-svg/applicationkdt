import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Github,
  Loader2,
  Search,
  GitBranch,
  CheckCircle2,
  AlertCircle,
  Lock,
  Globe,
  ChevronDown,
  Terminal,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface Repo {
  id: number;
  fullName: string;
  name: string;
  isPrivate: boolean;
  description: string | null;
  defaultBranch: string;
}

export default function AdminGithub() {
  const { toast } = useToast();
  const [token, setToken] = useState("");
  const [repos, setRepos] = useState<Repo[]>([]);
  const [filteredRepos, setFilteredRepos] = useState<Repo[]>([]);
  const [repoSearch, setRepoSearch] = useState("");
  const [selectedRepo, setSelectedRepo] = useState<Repo | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [branch, setBranch] = useState("main");
  const [commitMessage, setCommitMessage] = useState("KDT HR Portal update");
  const [isFetchingRepos, setIsFetchingRepos] = useState(false);
  const [isPushing, setIsPushing] = useState(false);
  const [pushLogs, setPushLogs] = useState<string[]>([]);
  const [pushSuccess, setPushSuccess] = useState<boolean | null>(null);

  const handleFetchRepos = async () => {
    if (!token.trim()) {
      toast({ variant: "destructive", title: "Token Required", description: "Please enter your GitHub personal access token." });
      return;
    }
    setIsFetchingRepos(true);
    setRepos([]);
    setSelectedRepo(null);
    setRepoSearch("");
    setPushLogs([]);
    setPushSuccess(null);

    try {
      const res = await fetch("/api/github/repos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ variant: "destructive", title: "Failed", description: data.message || "Could not fetch repositories." });
        return;
      }
      setRepos(data.repos);
      setFilteredRepos(data.repos);
      toast({ title: "Repositories Loaded", description: `Found ${data.repos.length} repositories.` });
    } catch {
      toast({ variant: "destructive", title: "Network Error", description: "Failed to reach the server." });
    } finally {
      setIsFetchingRepos(false);
    }
  };

  const handleRepoSearch = (val: string) => {
    setRepoSearch(val);
    setFilteredRepos(repos.filter((r) => r.fullName.toLowerCase().includes(val.toLowerCase())));
  };

  const handleSelectRepo = (repo: Repo) => {
    setSelectedRepo(repo);
    setBranch(repo.defaultBranch || "main");
    setDropdownOpen(false);
    setRepoSearch("");
    setFilteredRepos(repos);
    setPushLogs([]);
    setPushSuccess(null);
  };

  const handlePush = async () => {
    if (!selectedRepo) {
      toast({ variant: "destructive", title: "No Repo Selected", description: "Please select a repository to push to." });
      return;
    }
    if (!token.trim()) {
      toast({ variant: "destructive", title: "Token Missing", description: "Please enter your GitHub token." });
      return;
    }

    setIsPushing(true);
    setPushLogs([]);
    setPushSuccess(null);

    try {
      const res = await fetch("/api/github/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          repoFullName: selectedRepo.fullName,
          branch,
          commitMessage,
        }),
        credentials: "include",
      });
      const data = await res.json();
      setPushLogs(data.logs || []);
      if (res.ok && data.success) {
        setPushSuccess(true);
        toast({ title: "Push Successful", description: data.message });
      } else {
        setPushSuccess(false);
        toast({ variant: "destructive", title: "Push Failed", description: data.message || "An error occurred." });
      }
    } catch {
      setPushSuccess(false);
      toast({ variant: "destructive", title: "Network Error", description: "Failed to reach the server." });
    } finally {
      setIsPushing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-3xl font-display font-bold text-white tracking-tight flex items-center gap-3">
          <Github className="w-8 h-8 text-primary" />
          GITHUB PUSH
        </h1>
        <p className="text-muted-foreground mt-1">Push this project directly to a GitHub repository</p>
      </div>

      <div className="glass rounded-2xl p-6 space-y-5 border border-white/5">
        <div className="flex items-center gap-2 mb-2">
          <Lock className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Authentication</h2>
        </div>

        <div className="space-y-2">
          <label className="text-sm text-white font-medium">GitHub Personal Access Token</label>
          <p className="text-xs text-muted-foreground">
            Requires a token with <code className="text-primary bg-primary/10 px-1 py-0.5 rounded">repo</code> scope.
            Your token is sent securely to the server and is never stored.
          </p>
          <div className="flex gap-3">
            <Input
              type="password"
              placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="font-mono bg-black/40 border-white/10 flex-1"
            />
            <Button
              onClick={handleFetchRepos}
              disabled={isFetchingRepos || !token.trim()}
              variant="outline"
              className="border-primary/30 text-primary hover:bg-primary/10 shrink-0"
            >
              {isFetchingRepos ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <><Search className="w-4 h-4 mr-2" /> Load Repos</>
              )}
            </Button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {repos.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass rounded-2xl p-6 space-y-5 border border-white/5"
          >
            <div className="flex items-center gap-2 mb-2">
              <GitBranch className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Target Repository</h2>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-white font-medium">Select Repository</label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setDropdownOpen((o) => !o)}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-black/40 border border-white/10 text-left hover:border-primary/30 transition-colors"
                >
                  {selectedRepo ? (
                    <div className="flex items-center gap-3">
                      {selectedRepo.isPrivate ? (
                        <Lock className="w-4 h-4 text-muted-foreground shrink-0" />
                      ) : (
                        <Globe className="w-4 h-4 text-muted-foreground shrink-0" />
                      )}
                      <span className="font-mono text-white">{selectedRepo.fullName}</span>
                      {selectedRepo.isPrivate && (
                        <span className="text-xs text-muted-foreground border border-white/10 px-2 py-0.5 rounded-full">Private</span>
                      )}
                    </div>
                  ) : (
                    <span className="text-muted-foreground">Choose a repository...</span>
                  )}
                  <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${dropdownOpen ? "rotate-180" : ""}`} />
                </button>

                <AnimatePresence>
                  {dropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      className="absolute z-50 w-full mt-2 bg-card border border-border rounded-xl shadow-xl overflow-hidden"
                    >
                      <div className="p-2 border-b border-white/5">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            placeholder="Search repos..."
                            value={repoSearch}
                            onChange={(e) => handleRepoSearch(e.target.value)}
                            className="pl-9 bg-background/80 border-white/10 h-9 text-sm"
                            autoFocus
                          />
                        </div>
                      </div>
                      <div className="max-h-64 overflow-y-auto">
                        {filteredRepos.length === 0 ? (
                          <div className="px-4 py-8 text-center text-muted-foreground text-sm">No repos found</div>
                        ) : (
                          filteredRepos.map((repo) => (
                            <button
                              key={repo.id}
                              type="button"
                              onClick={() => handleSelectRepo(repo)}
                              className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-secondary/50 transition-colors text-sm"
                            >
                              {repo.isPrivate ? (
                                <Lock className="w-4 h-4 text-muted-foreground shrink-0" />
                              ) : (
                                <Globe className="w-4 h-4 text-muted-foreground shrink-0" />
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="font-mono text-white truncate">{repo.fullName}</p>
                                {repo.description && (
                                  <p className="text-xs text-muted-foreground truncate mt-0.5">{repo.description}</p>
                                )}
                              </div>
                              {repo.isPrivate && (
                                <span className="text-xs text-muted-foreground border border-white/10 px-1.5 py-0.5 rounded shrink-0">
                                  Private
                                </span>
                              )}
                            </button>
                          ))
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {selectedRepo && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm text-white font-medium flex items-center gap-2">
                      <GitBranch className="w-4 h-4 text-primary" /> Branch
                    </label>
                    <Input
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      className="bg-black/40 border-white/10 font-mono"
                      placeholder="main"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm text-white font-medium">Commit Message</label>
                    <Input
                      value={commitMessage}
                      onChange={(e) => setCommitMessage(e.target.value)}
                      className="bg-black/40 border-white/10"
                      placeholder="KDT HR Portal update"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-2 p-3 rounded-xl bg-yellow-500/5 border border-yellow-500/20 text-xs text-yellow-200/70">
                  <AlertCircle className="w-4 h-4 shrink-0 text-yellow-500" />
                  This will force-push to <code className="font-mono text-yellow-400">{selectedRepo.fullName}:{branch}</code>. Ensure the branch exists or the push will create it.
                </div>

                <Button
                  onClick={handlePush}
                  disabled={isPushing}
                  size="lg"
                  className="w-full"
                >
                  {isPushing ? (
                    <><Loader2 className="w-5 h-5 animate-spin mr-2" /> Pushing to GitHub...</>
                  ) : (
                    <><Github className="w-5 h-5 mr-2" /> Push to GitHub</>
                  )}
                </Button>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {pushLogs.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass rounded-2xl p-6 border border-white/5"
          >
            <div className="flex items-center gap-2 mb-4">
              <Terminal className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Output Log</h2>
              {pushSuccess === true && <CheckCircle2 className="w-4 h-4 text-green-500 ml-auto" />}
              {pushSuccess === false && <AlertCircle className="w-4 h-4 text-destructive ml-auto" />}
            </div>
            <div className="bg-black/50 rounded-xl p-4 font-mono text-xs space-y-1 border border-white/5 max-h-48 overflow-y-auto">
              {pushLogs.map((log, i) => (
                <p key={i} className={`${log.includes("Error") || log.includes("fail") ? "text-red-400" : "text-green-400/80"}`}>
                  {log}
                </p>
              ))}
              {pushSuccess === true && (
                <p className="text-green-400 font-bold mt-2">✓ Push completed successfully.</p>
              )}
              {pushSuccess === false && (
                <p className="text-red-400 font-bold mt-2">✗ Push failed. Check the error above.</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
