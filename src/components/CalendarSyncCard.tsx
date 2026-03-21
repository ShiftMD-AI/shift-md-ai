import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar as CalendarIcon, Link2, Copy, Check, RefreshCw, ExternalLink,
  Smartphone, Monitor, Trash2, Loader2, Shield, Cloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface CalendarSyncCardProps {
  compact?: boolean;
}

const CalendarSyncCard = ({ compact = false }: CalendarSyncCardProps) => {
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
  const webcalUrl = token ? feedUrl.replace("https://", "webcal://") : "";

  const copyUrl = () => {
    navigator.clipboard.writeText(feedUrl);
    setCopied(true);
    toast({ title: "Copied!", description: "Feed URL copied to clipboard." });
    setTimeout(() => setCopied(false), 2000);
  };

  // Calendar-specific subscription URLs
  const googleCalendarUrl = token
    ? `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcalUrl)}`
    : "";

  const outlookWebUrl = token
    ? `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(feedUrl)}&name=ShiftMD%20Schedule`
    : "";

  const outlook365Url = token
    ? `https://outlook.office.com/calendar/0/addfromweb?url=${encodeURIComponent(feedUrl)}&name=ShiftMD%20Schedule`
    : "";

  // Skylight uses standard ICS subscription — webcal:// protocol
  const skylightUrl = webcalUrl;

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6 flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  // Compact mode: single-line setup prompt (for embedding in other views)
  if (compact && !token) {
    return (
      <Card className="border-dashed">
        <CardContent className="p-4 flex items-center gap-3">
          <CalendarIcon className="w-5 h-5 text-secondary shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">Sync your shifts to your calendar</p>
            <p className="text-xs text-muted-foreground">Google, Outlook, Apple, or Skylight</p>
          </div>
          <Button size="sm" onClick={generateToken} disabled={generating} className="gap-1.5 shrink-0">
            {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Link2 className="w-3.5 h-3.5" />}
            Set Up
          </Button>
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
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!token ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Sync your ShiftMD schedule to your personal calendar. Works with Google, Outlook, Apple, Skylight, and any app that supports calendar subscriptions.
            </p>
            <Button onClick={generateToken} disabled={generating} className="gap-2">
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
              Connect My Calendar
            </Button>
          </div>
        ) : (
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
                  <Button variant="outline" size="icon" className="h-9 w-9 shrink-0" onClick={copyUrl}>
                    {copied ? <Check className="w-4 h-4 text-secondary" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </div>

              {/* Calendar app buttons */}
              <div className="grid grid-cols-2 gap-2">
                {/* Google Calendar */}
                <a
                  href={googleCalendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/30 hover:bg-muted transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-background flex items-center justify-center border border-border">
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path d="M18.316 5.684H24v12.632h-5.684V5.684z" fill="#1a73e8"/>
                      <path d="M5.684 18.316H0V5.684h5.684v12.632z" fill="#ea4335"/>
                      <path d="M18.316 24V18.316H5.684V24h12.632z" fill="#34a853"/>
                      <path d="M18.316 5.684V0H5.684v5.684h12.632z" fill="#fbbc04"/>
                      <path d="M18.316 18.316H5.684V5.684h12.632v12.632z" fill="#fff"/>
                      <path d="M13.193 9.27l.88-.88 1.056 1.056-.88.88L13.193 9.27zM8.4 14.063l.88-.88 1.056 1.056-.88.88L8.4 14.063zM8.4 9.27l1.056-1.056.88.88-1.056 1.056L8.4 9.27zM13.193 14.063l1.056-1.056.88.88-1.056 1.056-.88-.88z" fill="#1a73e8" opacity=".4"/>
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">Google Calendar</p>
                    <p className="text-[10px] text-muted-foreground">One-click subscribe</p>
                  </div>
                </a>

                {/* Microsoft Outlook */}
                <a
                  href={outlookWebUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/30 hover:bg-muted transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-background flex items-center justify-center border border-border">
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path d="M24 7.387v10.478c0 .23-.08.424-.238.582a.793.793 0 01-.583.238h-9.13V6.567h9.13c.23 0 .424.08.583.237A.793.793 0 0124 7.387z" fill="#0364b8"/>
                      <path d="M14.049 6.567v12.118l-4.96-1.653V4.914l4.96 1.653z" fill="#0a2767"/>
                      <path d="M14.049 6.567H24l-4.975 4.433-4.976-4.433z" fill="#28a8ea"/>
                      <path d="M0 5.39v13.22c0 .26.087.48.26.656.173.178.39.266.65.266h4.397c.26 0 .477-.088.65-.266.174-.177.26-.396.26-.656V5.39c0-.26-.086-.48-.26-.656A.882.882 0 005.308 4.47H.91c-.26 0-.477.088-.65.265A.893.893 0 000 5.39z" fill="#0078d4"/>
                      <path d="M9.088 9.348c0-.74-.234-1.343-.704-1.81-.47-.467-1.07-.7-1.8-.7-.73 0-1.33.233-1.8.7-.47.467-.704 1.07-.704 1.81v5.304c0 .74.235 1.343.705 1.81.47.467 1.07.7 1.8.7.73 0 1.33-.233 1.8-.7.47-.467.704-1.07.704-1.81V9.348z" fill="#50d9ff" opacity=".5"/>
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">Outlook</p>
                    <p className="text-[10px] text-muted-foreground">Personal or work</p>
                  </div>
                </a>

                {/* Microsoft 365 */}
                <a
                  href={outlook365Url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/30 hover:bg-muted transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-background flex items-center justify-center border border-border">
                    <Cloud className="w-4 h-4 text-[#0078d4]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">Microsoft 365</p>
                    <p className="text-[10px] text-muted-foreground">Work/school account</p>
                  </div>
                </a>

                {/* Apple Calendar */}
                <a
                  href={webcalUrl}
                  className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/30 hover:bg-muted transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-background flex items-center justify-center border border-border">
                    <Smartphone className="w-4 h-4 text-foreground" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">Apple Calendar</p>
                    <p className="text-[10px] text-muted-foreground">iPhone, iPad, Mac</p>
                  </div>
                </a>

                {/* Skylight Calendar */}
                <a
                  href={skylightUrl}
                  className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/30 hover:bg-muted transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-background flex items-center justify-center border border-border">
                    <CalendarIcon className="w-4 h-4 text-sky-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">Skylight</p>
                    <p className="text-[10px] text-muted-foreground">Family calendar</p>
                  </div>
                </a>

                {/* Any other app */}
                <button
                  onClick={copyUrl}
                  className="flex items-center gap-3 p-3 rounded-lg border border-dashed border-border bg-muted/10 hover:bg-muted/30 transition-colors text-left"
                >
                  <div className="w-9 h-9 rounded-lg bg-background flex items-center justify-center border border-border">
                    <Copy className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">Other App</p>
                    <p className="text-[10px] text-muted-foreground">Copy feed URL</p>
                  </div>
                </button>
              </div>

              {/* Instructions */}
              <div className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-3 space-y-1.5">
                <p className="font-medium text-foreground">How it works:</p>
                <ul className="list-disc list-inside space-y-0.5">
                  <li>Your shifts automatically appear in your calendar</li>
                  <li>Updates sync within ~1 hour</li>
                  <li>Read-only — edit shifts in ShiftMD</li>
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
                  Revoke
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
