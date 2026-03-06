import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Pencil, Trash2, ChevronDown, ChevronUp, ShieldCheck } from "lucide-react";
import { format, isBefore, startOfMonth } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useProviderPreferences, type ProviderPreference, type PreferenceInput } from "@/hooks/useProviderPreferences";
import PreferenceDialog, { getPreferenceIcon } from "@/components/PreferenceDialog";

interface Props {
  userId?: string;
  isAdmin?: boolean;
  isPublished?: boolean;
}

export default function ProviderPreferencesCard({ userId, isAdmin, isPublished }: Props) {
  const { preferences, loading, addPreference, updatePreference, deletePreference } = useProviderPreferences(userId);
  const [expanded, setExpanded] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ProviderPreference | null>(null);

  const handleSave = (input: PreferenceInput) => {
    if (editing) {
      updatePreference.mutate({ id: editing.id, ...input });
    } else {
      addPreference.mutate(input);
    }
    setDialogOpen(false);
    setEditing(null);
  };

  const handleEdit = (pref: ProviderPreference) => {
    setEditing(pref);
    setDialogOpen(true);
  };

  const handleAdd = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const now = startOfMonth(new Date());

  const isExpired = (pref: ProviderPreference) => {
    if (pref.is_static) return false;
    if (!pref.applies_to_month) return false;
    return isBefore(new Date(pref.applies_to_month), now);
  };

  return (
    <>
      <Card>
        <CardHeader className="pb-2">
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center justify-between w-full text-left"
          >
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                ⚙️ Scheduling Preferences
                {preferences.length > 0 && (
                  <Badge variant="secondary" className="text-[10px]">{preferences.length}</Badge>
                )}
              </CardTitle>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Help the AI and your admin schedule you better. These are never binding — but always considered.
              </p>
            </div>
            {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />}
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
              <CardContent className="pt-0 space-y-2">
                {/* Add button */}
                <div className="flex justify-end">
                  <Button size="sm" onClick={handleAdd} className="gap-1.5 h-8 text-xs">
                    <Plus className="w-3.5 h-3.5" />Add Preference
                  </Button>
                </div>

                {/* Empty state */}
                {preferences.length === 0 && !loading && (
                  <div className="text-center py-6">
                    <p className="text-sm text-muted-foreground">No preferences set yet.</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Add preferences to help the AI schedule around your needs.</p>
                  </div>
                )}

                {/* Preference list */}
                {preferences.map((pref) => {
                  const expired = isExpired(pref);
                  return (
                    <motion.div
                      key={pref.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn(
                        "flex items-start gap-3 p-3 rounded-lg border transition-colors",
                        expired ? "opacity-50 border-border bg-muted/20" : "border-border bg-card hover:border-primary/20"
                      )}
                    >
                      <span className="text-lg mt-0.5">{getPreferenceIcon(pref.preference_type)}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{pref.label}</p>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          {pref.is_static ? (
                            <Badge variant="secondary" className="text-[9px]">Static</Badge>
                          ) : pref.applies_to_month ? (
                            <Badge className="text-[9px] bg-secondary/15 text-secondary border-0">
                              {format(new Date(pref.applies_to_month), "MMM yyyy")}
                            </Badge>
                          ) : null}
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-[9px]",
                              pref.priority === "strong" ? "border-primary/40 text-primary" : "text-muted-foreground"
                            )}
                          >
                            {pref.priority === "strong" ? "Strong" : "Soft"}
                          </Badge>
                          {expired && <Badge variant="outline" className="text-[9px] text-muted-foreground">Expired</Badge>}
                          {pref.added_by_admin && (
                            <Badge variant="outline" className="text-[9px] gap-0.5">
                              <ShieldCheck className="w-2.5 h-2.5" />Admin
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleEdit(pref)}>
                          <Pencil className="w-3 h-3 text-muted-foreground" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          onClick={() => deletePreference.mutate(pref.id)}
                        >
                          <Trash2 className="w-3 h-3 text-muted-foreground" />
                        </Button>
                      </div>
                    </motion.div>
                  );
                })}

                {/* Published notice */}
                {isPublished && (
                  <p className="text-[11px] text-muted-foreground text-center py-2">
                    This month's schedule is already published. Your preferences will apply starting next month.
                  </p>
                )}
              </CardContent>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      <PreferenceDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSave={handleSave}
        editing={editing}
        saving={addPreference.isPending || updatePreference.isPending}
      />
    </>
  );
}
