import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Globe, ThumbsUp, CheckCircle2, MessageSquare, ChevronDown, ChevronUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { providerRequests, roleColorMap, roleBadgeMap } from "@/lib/mockData";

export default function ProviderRequestsCard() {
  const [expanded, setExpanded] = useState(true);
  const [upvoted, setUpvoted] = useState<Set<string>>(new Set());

  const publicRequests = providerRequests.filter((r) => r.isPublic);

  const toggleUpvote = (id: string) => {
    setUpvoted((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center justify-between w-full text-left"
        >
          <CardTitle className="text-base flex items-center gap-2">
            <Globe className="w-4 h-4 text-primary" />
            Provider Requests
            <Badge variant="secondary" className="text-[10px] ml-1">
              {publicRequests.length} public
            </Badge>
          </CardTitle>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          )}
        </button>
      </CardHeader>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <CardContent className="pt-0 space-y-2 sm:space-y-3">
              {publicRequests.map((req) => {
                const isUpvoted = upvoted.has(req.id);
                const votes = req.upvotes + (isUpvoted ? 1 : 0);

                return (
                  <motion.div
                    key={req.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "p-2.5 sm:p-3 rounded-lg border transition-colors",
                      req.status === "incorporated"
                        ? "bg-status-covered/5 border-status-covered/20"
                        : "bg-card border-border hover:border-primary/20"
                    )}
                  >
                    <div className="flex items-start gap-2 sm:gap-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        className={cn(
                          "h-7 w-7 sm:h-8 sm:w-8 p-0 shrink-0 rounded-full",
                          isUpvoted && "text-primary bg-primary/10"
                        )}
                        onClick={() => toggleUpvote(req.id)}
                      >
                        <ThumbsUp className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      </Button>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs sm:text-sm font-medium truncate">{req.staffName}</span>
                          <Badge className={cn("text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0", roleBadgeMap[req.role])}>
                            {req.role}
                          </Badge>
                          {req.status === "incorporated" && (
                            <Badge className="text-[9px] sm:text-[10px] bg-status-covered/15 text-status-covered border-0 gap-0.5">
                              <CheckCircle2 className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                              <span className="hidden sm:inline">Incorporated</span>
                              <span className="sm:hidden">Inc.</span>
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-foreground/80 mt-1 line-clamp-2">{req.prompt}</p>
                        <div className="flex items-center gap-2 sm:gap-3 mt-1.5 sm:mt-2 text-[10px] sm:text-[11px] text-muted-foreground">
                          <span>{req.createdAt}</span>
                          <span className="flex items-center gap-0.5">
                            <ThumbsUp className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                            {votes}
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
              {publicRequests.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No public requests yet. Share yours when generating a schedule!
                </p>
              )}
            </CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
