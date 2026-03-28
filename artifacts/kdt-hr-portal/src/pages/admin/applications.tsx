import { useState } from "react";
import { useListApplications, useMarkApplicationReviewed, useExportApplicationsCsv, Application } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Download, Loader2, Search, Eye, CheckCircle, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";

export default function AdminApplications() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  
  const { data, isLoading } = useListApplications();
  const { refetch: exportCsv, isFetching: isExporting } = useExportApplicationsCsv({ query: { enabled: false } });
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const markMutation = useMarkApplicationReviewed({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/applications/list"] });
        toast({ title: "Updated", description: "Application marked as reviewed." });
        setSelectedApp(null);
      }
    }
  });

  const handleExport = async () => {
    try {
      const res = await exportCsv();
      if (res.data) {
        const blob = new Blob([res.data], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `kdt-applications-${format(new Date(), 'yyyy-MM-dd')}.csv`;
        a.click();
      }
    } catch (e) {
      toast({ variant: "destructive", title: "Export Failed", description: "Could not export data." });
    }
  };

  const filteredApps = data?.applications.filter(app => 
    app.fullName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    app.code.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-white tracking-tight text-glow">APPLICATIONS</h1>
          <p className="text-muted-foreground mt-1">Review candidate submissions</p>
        </div>
        
        <Button onClick={handleExport} disabled={isExporting} variant="outline" className="gap-2 border-primary/30 text-primary hover:bg-primary/10">
          {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          Export CSV
        </Button>
      </div>

      <div className="glass rounded-xl border border-white/5 overflow-hidden flex flex-col">
        <div className="p-4 border-b border-white/5 bg-secondary/30">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search name or code..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 bg-background/50 border-white/10"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-secondary/50 text-muted-foreground border-b border-white/5 uppercase tracking-wider text-xs">
              <tr>
                <th className="px-6 py-4 font-medium">Candidate</th>
                <th className="px-6 py-4 font-medium">Age/Loc</th>
                <th className="px-6 py-4 font-medium">Code</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Submitted</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></td></tr>
              ) : filteredApps.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">No applications found.</td></tr>
              ) : (
                filteredApps.map((app) => (
                  <tr key={app.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4 font-medium text-white">{app.fullName}</td>
                    <td className="px-6 py-4 text-muted-foreground">{app.age} • {app.country}</td>
                    <td className="px-6 py-4 font-mono text-xs text-primary/70">{app.code}</td>
                    <td className="px-6 py-4">
                      {app.status === 'pending' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-yellow-500/10 text-yellow-500 text-xs font-medium border border-yellow-500/20">
                          <Clock className="w-3 h-3" /> Pending
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-500/10 text-green-400 text-xs font-medium border border-green-500/20">
                          <CheckCircle className="w-3 h-3" /> Reviewed
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground text-xs">
                      {format(new Date(app.submittedAt), 'MMM d, yyyy')}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button variant="secondary" size="sm" onClick={() => setSelectedApp(app)} className="gap-2">
                        <Eye className="w-4 h-4" /> View
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={!!selectedApp} onOpenChange={(open) => !open && setSelectedApp(null)}>
        <DialogContent className="max-w-3xl bg-card border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl text-primary">Application Details</DialogTitle>
          </DialogHeader>
          
          {selectedApp && (
            <div className="space-y-6 mt-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-xl bg-secondary/50 border border-white/5">
                <div>
                  <p className="text-xs text-muted-foreground uppercase">Name</p>
                  <p className="font-medium">{selectedApp.fullName}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase">Age</p>
                  <p className="font-medium">{selectedApp.age}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase">Location</p>
                  <p className="font-medium">{selectedApp.stateRegion}, {selectedApp.country}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase">Code</p>
                  <p className="font-mono text-sm text-primary">{selectedApp.code}</p>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-bold text-muted-foreground uppercase mb-2">Why Join KDT</h4>
                <div className="p-4 rounded-xl bg-background/50 border border-white/5 whitespace-pre-wrap text-sm leading-relaxed">
                  {selectedApp.whyJoin}
                </div>
              </div>

              {selectedApp.experience && (
                <div>
                  <h4 className="text-sm font-bold text-muted-foreground uppercase mb-2">Experience</h4>
                  <div className="p-4 rounded-xl bg-background/50 border border-white/5 whitespace-pre-wrap text-sm leading-relaxed">
                    {selectedApp.experience}
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-4 border-t border-white/10">
                {selectedApp.status === 'pending' ? (
                  <Button 
                    onClick={() => markMutation.mutate({ id: selectedApp.id })}
                    disabled={markMutation.isPending}
                    className="gap-2"
                  >
                    {markMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                    Mark as Reviewed
                  </Button>
                ) : (
                  <Button disabled variant="outline" className="opacity-50 gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" /> Already Reviewed
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
