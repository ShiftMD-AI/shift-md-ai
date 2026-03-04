import { motion } from "framer-motion";
import { ArrowLeftRight, Check, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const swapRequests = [
  {
    id: 1,
    requester: "PA Mike Torres",
    date: "Mar 15",
    shift: "Morning",
    reason: "Family event",
    status: "pending",
    candidates: ["PA Lisa White", "Dr. Adams"],
  },
  {
    id: 2,
    requester: "MA David Kim",
    date: "Mar 22",
    shift: "Evening",
    reason: "Class conflict",
    status: "pending",
    candidates: ["MA Jessica Park"],
  },
  {
    id: 3,
    requester: "Rachel Green",
    date: "Mar 8",
    shift: "Morning",
    reason: "Doctor appointment",
    status: "approved",
    candidates: ["Tom Harris"],
    acceptedBy: "Tom Harris",
  },
];

const ShiftSwaps = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Shift Swaps</h1>
        <p className="text-muted-foreground mt-1">Review and manage swap requests</p>
      </div>

      <div className="space-y-4">
        {swapRequests.map((swap) => (
          <Card key={swap.id}>
            <CardContent className="p-5">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center shrink-0">
                    <ArrowLeftRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="font-medium">{swap.requester}</p>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {swap.date} — {swap.shift} shift
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Reason: {swap.reason}
                    </p>
                    <div className="mt-2">
                      <p className="text-xs text-muted-foreground mb-1">
                        {swap.status === "approved" ? "Accepted by:" : "Available to cover:"}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {swap.status === "approved" ? (
                          <Badge className="text-xs bg-status-covered/15 text-status-covered border-0">
                            {swap.acceptedBy}
                          </Badge>
                        ) : (
                          swap.candidates.map((c) => (
                            <Badge key={c} variant="outline" className="text-xs">{c}</Badge>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 sm:shrink-0">
                  {swap.status === "pending" ? (
                    <>
                      <Button size="sm" variant="outline" className="gap-1 text-destructive hover:text-destructive">
                        <X className="w-3 h-3" />
                        Deny
                      </Button>
                      <Button size="sm" className="gap-1">
                        <Check className="w-3 h-3" />
                        Approve
                      </Button>
                    </>
                  ) : (
                    <Badge className="bg-status-covered/15 text-status-covered border-0">
                      Approved
                    </Badge>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </motion.div>
  );
};

export default ShiftSwaps;
