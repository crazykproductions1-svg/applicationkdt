import { useState, useEffect } from "react";
import { useGetSpectateSessions, SpectateSession } from "@workspace/api-client-react";
import { useSocket } from "@/hooks/use-socket";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Activity, Radio, Clock, Eye, AlertCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function AdminSpectate() {
  const { socket, isConnected } = useSocket();
  const { data: initialData, refetch } = useGetSpectateSessions();
  const [sessions, setSessions] = useState<SpectateSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [liveData, setLiveData] = useState<any>(null);

  // Initial load
  useEffect(() => {
    if (initialData) setSessions(initialData.sessions);
  }, [initialData]);

  // Socket listeners
  useEffect(() => {
    if (!socket) return;
    
    socket.emit('join-admin');

    socket.on('spectate:sessions-updated', () => {
      refetch(); // Trigger react-query refetch to update list
    });

    socket.on('spectate:form-update', (data) => {
      if (data.sessionId === activeSessionId) {
        setLiveData(data.formData);
      }
    });

    return () => {
      socket.off('spectate:sessions-updated');
      socket.off('spectate:form-update');
    };
  }, [socket, activeSessionId, refetch]);

  const handleSpectate = (sessionId: string) => {
    setActiveSessionId(sessionId);
    socket?.emit('spectate-session', { sessionId });
    setLiveData(null); // Reset while loading
  };

  const closeSpectate = () => {
    setActiveSessionId(null);
    setLiveData(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-white tracking-tight flex items-center gap-3">
            LIVE SPECTATE 
            {isConnected ? (
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
              </span>
            ) : (
              <span className="h-3 w-3 rounded-full bg-muted"></span>
            )}
          </h1>
          <p className="text-muted-foreground mt-1">Monitor active candidate application sessions</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {sessions.length === 0 ? (
          <div className="col-span-full p-12 glass rounded-2xl flex flex-col items-center justify-center text-center border-dashed border-2 border-white/10">
            <Radio className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
            <h3 className="text-lg font-medium text-white mb-1">No Active Sessions</h3>
            <p className="text-muted-foreground text-sm">Waiting for candidates to start their applications...</p>
          </div>
        ) : (
          sessions.map((session) => (
            <div key={session.sessionId} className="glass p-5 rounded-xl border border-white/10 relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Code / Identity</p>
                  <p className="font-mono text-primary font-bold">{session.maskedCode}</p>
                </div>
                <div className="bg-primary/10 text-primary p-2 rounded-lg">
                  <Activity className="w-4 h-4 animate-pulse" />
                </div>
              </div>
              
              <div className="space-y-2 mb-6 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Started</span>
                  <span className="text-white">{formatDistanceToNow(new Date(session.startedAt))} ago</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <span className="text-white capitalize">{session.currentStep.replace('_', ' ')}</span>
                </div>
              </div>

              <Button onClick={() => handleSpectate(session.sessionId)} className="w-full gap-2 variant-secondary bg-secondary hover:bg-white/10">
                <Eye className="w-4 h-4" /> Spectate Form
              </Button>
            </div>
          ))
        )}
      </div>

      <Dialog open={!!activeSessionId} onOpenChange={(open) => !open && closeSpectate()}>
        <DialogContent className="max-w-2xl bg-card border-primary/20 text-white">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-primary flex items-center gap-2">
              <Radio className="w-5 h-5 animate-pulse text-red-500" /> Live Telemetry
            </DialogTitle>
          </DialogHeader>

          <div className="mt-4">
            <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl flex gap-3 mb-6 text-yellow-200/80 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p>For privacy and security, exact textual input is not transmitted until final submission. You are viewing interaction presence and metadata.</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-background/50 rounded-xl border border-white/5">
                <p className="text-xs text-muted-foreground uppercase mb-2">Name Field</p>
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${liveData?.fullNameLength > 0 ? 'bg-green-500 shadow-[0_0_10px_#22c55e]' : 'bg-muted'}`} />
                  <span className="font-mono">{liveData?.fullNameLength || 0} chars typed</span>
                </div>
              </div>

              <div className="p-4 bg-background/50 rounded-xl border border-white/5">
                <p className="text-xs text-muted-foreground uppercase mb-2">Age Field</p>
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${liveData?.hasAge ? 'bg-green-500 shadow-[0_0_10px_#22c55e]' : 'bg-muted'}`} />
                  <span>{liveData?.hasAge ? 'Filled' : 'Empty'}</span>
                </div>
              </div>

              <div className="p-4 bg-background/50 rounded-xl border border-white/5">
                <p className="text-xs text-muted-foreground uppercase mb-2">Country Selected</p>
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${liveData?.hasCountry ? 'bg-green-500 shadow-[0_0_10px_#22c55e]' : 'bg-muted'}`} />
                  <span>{liveData?.hasCountry ? 'Selected' : 'Pending'}</span>
                </div>
              </div>

              <div className="p-4 bg-background/50 rounded-xl border border-white/5">
                <p className="text-xs text-muted-foreground uppercase mb-2">Essay Progress</p>
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${liveData?.whyJoinLength > 50 ? 'bg-green-500 shadow-[0_0_10px_#22c55e]' : liveData?.whyJoinLength > 0 ? 'bg-yellow-500' : 'bg-muted'}`} />
                  <span className="font-mono">{liveData?.whyJoinLength || 0} / 50 chars min</span>
                </div>
              </div>
            </div>
            
            <div className="mt-6 flex justify-end">
              <span className="text-xs text-muted-foreground font-mono flex items-center gap-2">
                <Activity className="w-3 h-3" /> Listening for events...
              </span>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
