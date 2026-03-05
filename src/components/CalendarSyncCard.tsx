import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar as CalendarIcon, Link2, Copy, Check, RefreshCw, ExternalLink,
  Smartphone, Monitor, Trash2, Loader2, Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const CalendarSyncCard = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const feedBaseUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/calendar-feed`;

  useEffect(() => {
    if (!user) return;
    loadToken();
  }, [user]);

  const loadToken = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("calendar_sync_tokens" as any)
        .select("token, is_active")
        .eq("user_id", user.id)
        .single();

      if (!error && data && (data as any).is_active) {
        setToken((data as any).token);
      } else {
        setToken(null);
      }
    } catch {
      setToken(null);
    } finally {
      setLoading(false);
    }
  };

  const generateToken = async () => {
    if (!user) return;
    setGenerating(true);
    try {
      // Upsert — regenerate if exists
      const { data, error } = await supabase
        .from("calendar_sync_tokens" as any)
        .upsert(
          { user_id: user.id, is_active: true, updated_at: new Date().toISOString() } as any,
          { onConflict: "user_id" }
        )
        .select("token")
        .single();

      if (error) throw error;
      setToken((data as any).token);
      toast({ title: "Calendar Feed Created", description: "Your unique calendar feed URL is ready!" });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  };

  const regenerateToken = async () => {
    if (!user) return;
    setGenerating(true);
    try {
      // Delete old and create new
      await supabase
        .from("calendar_sync_tokens" as any)
        .delete()
        .eq("user_id", user.id);

      const { data, error } = await supabase
        .from("calendar_sync_tokens" as any)
        .insert({ user_id: user.id, is_active: true } as any)
        .select("token")
        .single();

      if (error) throw error;
      setToken((data as any).token);
      toast({ title: "Feed URL Regenerated", description: "Old URL will no longer work. Update your calendar subscription." });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  };

  const revokeToken = async () => {
    if (!user) return;
    try {
      await supabase
        .from("calendar_sync_tokens" as any)
        .delete()
        .eq("user_id", user.id);

      setToken(null);
      toast({ title: "Feed Revoked", description: "Calendar subscription URL has been deactivated." });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const feedUrl = token ? `${feedBaseUrl}?token=${token}` : "";

  const copyUrl = () => {
    navigator.clipboard.writeText(feedUrl);
    setCopied(true);
    toast({ title: "Copied!", description: "Feed URL copied to clipboard." });
    setTimeout(() => setCopied(false), 2000);
  };

  const googleCalendarUrl = token
    ? `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(feedUrl.replace("https://", "webcal://"))}`
    : "";

  const webcalUrl = token ? feedUrl.replace("https://", "webcal://") : "";

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6 flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-secondary" />
          Calendar Sync
          <Badge variant="secondary" className="text-[10px] ml-1">New</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!token ? (
          // No feed yet — show setup
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Sync your ShiftMD schedule to Google Calendar, Apple Calendar, or any calendar app that supports ICS feeds.
            </p>
            <Button onClick={generateToken} disabled={generating} className="gap-2">
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
              Generate Calendar Feed
            </Button>
          </div>
        ) : (
          // Feed active — show URL and options
          <AnimatePresence mode="wait">
            <motion.div
              key="feed-active"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              {/* Feed URL */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Your Calendar Feed URL</label>
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-muted rounded-lg px-3 py-2 text-xs font-mono text-muted-foreground truncate border border-border">
                    {feedUrl}
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9 shrink-0"
                    onClick={copyUrl}
                  >
                    {copied ? <Check className="w-4 h-4 text-secondary" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </div>

              {/* Quick add buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <a
                  href={googleCalendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/30 hover:bg-muted transition-colors cursor-pointer"
                  )}
                >
                  <div className="w-9 h-9 rounded-lg bg-background flex items-center justify-center border border-border">
                    <Monitor className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Google Calendar</p>
                    <p className="text-[10px] text-muted-foreground">Add as subscription</p>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-muted-foreground ml-auto" />
                </a>

                <a
                  href={webcalUrl}
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/30 hover:bg-muted transition-colors cursor-pointer"
                  )}
                >
                  <div className="w-9 h-9 rounded-lg bg-background flex items-center justify-center border border-border">
                    <Smartphone className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Apple Calendar</p>
                    <p className="text-[10px] text-muted-foreground">Subscribe via webcal://</p>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-muted-foreground ml-auto" />
                </a>
              </div>

              {/* Instructions */}
              <div className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-3 space-y-1.5">
                <p className="font-medium text-foreground">How it works:</p>
                <ul className="list-disc list-inside space-y-0.5">
                  <li>Your calendar app will automatically refresh your ShiftMD schedule</li>
                  <li>Changes made in ShiftMD appear in your calendar within ~1 hour</li>
                  <li>This is a <span className="font-medium">read-only</span> feed — edits must be made in ShiftMD</li>
                </ul>
              </div>

              {/* Management */}
              <div className="flex items-center gap-2 pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs gap-1.5"
                  onClick={regenerateToken}
                  disabled={generating}
                >
                  {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  Regenerate URL
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs gap-1.5 text-destructive hover:text-destructive"
                  onClick={revokeToken}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Revoke Access
                </Button>
                <div className="ml-auto flex items-center gap-1 text-[10px] text-muted-foreground">
                  <Shield className="w-3 h-3" />
                  <span>Unique to your account</span>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </CardContent>
    </Card>
  );
};

export default CalendarSyncCard;
