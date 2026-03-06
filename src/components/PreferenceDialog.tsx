import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { format, addMonths, isBefore, startOfMonth } from "date-fns";
import {
  Clock, CalendarOff, Repeat, Timer, Phone, Users, PenLine,
  Plus, Pencil, Trash2, ChevronLeft, ChevronRight, X, AlertTriangle,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { PreferenceType, PreferencePriority, PreferenceInput, ProviderPreference } from "@/hooks/useProviderPreferences";

const SHIFT_OPTIONS = ["AM", "MID", "EVE", "CALL"] as const;
const DAY_OPTIONS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

interface PreferenceTypeOption {
  type: PreferenceType;
  icon: typeof Clock;
  emoji: string;
  title: string;
  description: string;
}

const preferenceTypes: PreferenceTypeOption[] = [
  { type: "shift_time", icon: Clock, emoji: "🕐", title: "Shift Time", description: "When I prefer to work" },
  { type: "days_off", icon: CalendarOff, emoji: "📅", title: "Days Off", description: "Days I prefer not to work" },
  { type: "max_consecutive", icon: Repeat, emoji: "🔁", title: "Consecutive Days", description: "How many days in a row" },
  { type: "min_days_off", icon: Timer, emoji: "⏱", title: "Days Off Per Week", description: "Minimum rest days" },
  { type: "shift_type", icon: Phone, emoji: "📞", title: "Shift Type", description: "Call, AM, EVE preferences" },
  { type: "coworker", icon: Users, emoji: "👥", title: "Coworker", description: "Scheduling sensitivities" },
  { type: "other", icon: PenLine, emoji: "✏️", title: "Other", description: "Write your own rule" },
];

export function getPreferenceIcon(type: PreferenceType) {
  return preferenceTypes.find((t) => t.type === type)?.emoji ?? "📝";
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (input: PreferenceInput) => void;
  editing?: ProviderPreference | null;
  saving?: boolean;
}

export default function PreferenceDialog({ open, onOpenChange, onSave, editing, saving }: Props) {
  const [step, setStep] = useState<1 | 2 | 3>(editing ? 2 : 1);
  const [selectedType, setSelectedType] = useState<PreferenceType | null>(editing?.preference_type ?? null);

  // Step 2 form values
  const [shiftPreferred, setShiftPreferred] = useState<string[]>((editing?.value as any)?.preferred ?? []);
  const [shiftAvoid, setShiftAvoid] = useState<string[]>((editing?.value as any)?.avoid ?? []);
  const [daysMode, setDaysMode] = useState<"weekdays" | "dates">(
    (editing?.value as any)?.dates ? "dates" : "weekdays"
  );
  const [selectedDays, setSelectedDays] = useState<string[]>((editing?.value as any)?.days ?? []);
  const [selectedDates, setSelectedDates] = useState<Date[]>(
    ((editing?.value as any)?.dates ?? []).map((d: string) => new Date(d))
  );
  const [maxConsecutive, setMaxConsecutive] = useState<number>((editing?.value as any)?.days ?? 3);
  const [minDaysOff, setMinDaysOff] = useState<number>((editing?.value as any)?.per_week ?? 2);
  const [stPrefer, setStPrefer] = useState<string[]>((editing?.value as any)?.prefer ?? []);
  const [stAvoid, setStAvoid] = useState<string[]>((editing?.value as any)?.avoid ?? []);
  const [coworkerNote, setCoworkerNote] = useState<string>((editing?.value as any)?.note ?? "");
  const [otherNote, setOtherNote] = useState<string>((editing?.value as any)?.note ?? "");

  // Step 3
  const [isStatic, setIsStatic] = useState(editing?.is_static ?? true);
  const [appliesToMonth, setAppliesToMonth] = useState<Date | undefined>(
    editing?.applies_to_month ? new Date(editing.applies_to_month) : undefined
  );
  const [priority, setPriority] = useState<PreferencePriority>(editing?.priority ?? "soft");

  const resetForm = () => {
    setStep(1);
    setSelectedType(null);
    setShiftPreferred([]);
    setShiftAvoid([]);
    setDaysMode("weekdays");
    setSelectedDays([]);
    setSelectedDates([]);
    setMaxConsecutive(3);
    setMinDaysOff(2);
    setStPrefer([]);
    setStAvoid([]);
    setCoworkerNote("");
    setOtherNote("");
    setIsStatic(true);
    setAppliesToMonth(undefined);
    setPriority("soft");
  };

  const handleOpenChange = (val: boolean) => {
    if (!val) resetForm();
    onOpenChange(val);
  };

  const selectType = (type: PreferenceType) => {
    setSelectedType(type);
    setStep(2);
  };

  const generateLabel = (): string => {
    switch (selectedType) {
      case "shift_time": {
        const parts: string[] = [];
        if (shiftPreferred.length) parts.push(`Prefers ${shiftPreferred.join(", ")} shifts`);
        if (shiftAvoid.length) parts.push(`Avoids ${shiftAvoid.join(", ")}`);
        return parts.join(". ") || "Shift time preference";
      }
      case "days_off":
        return daysMode === "weekdays"
          ? `Prefers ${selectedDays.join(", ")} off`
          : `${selectedDates.length} specific date(s) off`;
      case "max_consecutive":
        return `No more than ${maxConsecutive} consecutive days`;
      case "min_days_off":
        return `At least ${minDaysOff} days off per week`;
      case "shift_type": {
        const parts: string[] = [];
        if (stPrefer.length) parts.push(`Prefers ${stPrefer.join(", ")}`);
        if (stAvoid.length) parts.push(`Avoids ${stAvoid.join(", ")}`);
        return parts.join(". ") || "Shift type preference";
      }
      case "coworker":
        return "Scheduling sensitivity noted";
      case "other":
        return otherNote.slice(0, 80) || "Custom preference";
      default:
        return "Preference";
    }
  };

  const generateValue = (): Record<string, any> => {
    switch (selectedType) {
      case "shift_time":
        return { preferred: shiftPreferred, avoid: shiftAvoid };
      case "days_off":
        return daysMode === "weekdays"
          ? { days: selectedDays }
          : { dates: selectedDates.map((d) => format(d, "yyyy-MM-dd")) };
      case "max_consecutive":
        return { days: maxConsecutive };
      case "min_days_off":
        return { per_week: minDaysOff };
      case "shift_type":
        return { prefer: stPrefer, avoid: stAvoid };
      case "coworker":
        return { note: coworkerNote };
      case "other":
        return { note: otherNote };
      default:
        return {};
    }
  };

  const isStep2Valid = (): boolean => {
    switch (selectedType) {
      case "shift_time": return shiftPreferred.length > 0 || shiftAvoid.length > 0;
      case "days_off": return daysMode === "weekdays" ? selectedDays.length > 0 : selectedDates.length > 0;
      case "max_consecutive": return maxConsecutive >= 1;
      case "min_days_off": return minDaysOff >= 1;
      case "shift_type": return stPrefer.length > 0 || stAvoid.length > 0;
      case "coworker": return coworkerNote.trim().length > 0;
      case "other": return otherNote.trim().length > 0;
      default: return false;
    }
  };

  const handleSave = () => {
    if (!selectedType) return;
    onSave({
      preference_type: selectedType,
      label: generateLabel(),
      value: generateValue(),
      is_static: isStatic,
      applies_to_month: !isStatic && appliesToMonth ? format(appliesToMonth, "yyyy-MM-01") : null,
      priority,
    });
    resetForm();
  };

  const toggleChip = (arr: string[], setArr: (a: string[]) => void, val: string) => {
    setArr(arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val]);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {step === 1 ? "Add Preference" : step === 2 ? (preferenceTypes.find((t) => t.type === selectedType)?.title ?? "Configure") : "Scope & Priority"}
          </DialogTitle>
          <DialogDescription>
            {step === 1 && "Choose what kind of scheduling preference to set."}
            {step === 2 && "Configure the details of your preference."}
            {step === 3 && "Choose when this applies and how strongly."}
          </DialogDescription>
        </DialogHeader>

        <AnimatePresence mode="wait">
          {/* Step 1: Choose type */}
          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="grid grid-cols-2 gap-2">
              {preferenceTypes.map((pt) => (
                <button
                  key={pt.type}
                  onClick={() => selectType(pt.type)}
                  className="flex items-start gap-3 p-3 rounded-lg border border-border hover:border-primary/40 hover:bg-primary/5 transition-colors text-left"
                >
                  <span className="text-xl mt-0.5">{pt.emoji}</span>
                  <div>
                    <p className="text-sm font-medium">{pt.title}</p>
                    <p className="text-[11px] text-muted-foreground">{pt.description}</p>
                  </div>
                </button>
              ))}
            </motion.div>
          )}

          {/* Step 2: Configure */}
          {step === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-4">
              {selectedType === "shift_time" && (
                <>
                  <div>
                    <Label className="text-xs font-medium">Preferred shifts</Label>
                    <div className="flex gap-2 mt-1.5">
                      {SHIFT_OPTIONS.map((s) => (
                        <button
                          key={s}
                          onClick={() => { toggleChip(shiftPreferred, setShiftPreferred, s); setShiftAvoid(shiftAvoid.filter((v) => v !== s)); }}
                          className={cn(
                            "px-3 py-1.5 rounded-full text-xs font-medium border transition-colors",
                            shiftPreferred.includes(s) ? "bg-secondary/20 text-secondary border-secondary/40" : "border-border hover:bg-muted"
                          )}
                        >{s}</button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs font-medium">Avoid shifts</Label>
                    <div className="flex gap-2 mt-1.5">
                      {SHIFT_OPTIONS.map((s) => (
                        <button
                          key={s}
                          onClick={() => { toggleChip(shiftAvoid, setShiftAvoid, s); setShiftPreferred(shiftPreferred.filter((v) => v !== s)); }}
                          className={cn(
                            "px-3 py-1.5 rounded-full text-xs font-medium border transition-colors",
                            shiftAvoid.includes(s) ? "bg-destructive/15 text-destructive border-destructive/40" : "border-border hover:bg-muted"
                          )}
                        >{s}</button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {selectedType === "days_off" && (
                <>
                  <div className="flex rounded-lg bg-muted p-0.5 w-fit">
                    <button onClick={() => setDaysMode("weekdays")} className={cn("px-3 py-1.5 rounded-md text-xs font-medium transition-colors", daysMode === "weekdays" ? "bg-background shadow-sm" : "text-muted-foreground")}>
                      Days of week
                    </button>
                    <button onClick={() => setDaysMode("dates")} className={cn("px-3 py-1.5 rounded-md text-xs font-medium transition-colors", daysMode === "dates" ? "bg-background shadow-sm" : "text-muted-foreground")}>
                      Specific dates
                    </button>
                  </div>
                  {daysMode === "weekdays" ? (
                    <div className="flex flex-wrap gap-2">
                      {DAY_OPTIONS.map((d) => (
                        <button
                          key={d}
                          onClick={() => toggleChip(selectedDays, setSelectedDays, d)}
                          className={cn(
                            "px-3 py-1.5 rounded-full text-xs font-medium border transition-colors",
                            selectedDays.includes(d) ? "bg-secondary/20 text-secondary border-secondary/40" : "border-border hover:bg-muted"
                          )}
                        >{d.slice(0, 3)}</button>
                      ))}
                    </div>
                  ) : (
                    <Calendar
                      mode="multiple"
                      selected={selectedDates}
                      onSelect={(dates) => setSelectedDates(dates ?? [])}
                      className="p-3 pointer-events-auto rounded-md border"
                    />
                  )}
                </>
              )}

              {selectedType === "max_consecutive" && (
                <div>
                  <Label className="text-xs font-medium">Maximum consecutive working days</Label>
                  <div className="flex items-center gap-3 mt-2">
                    <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setMaxConsecutive(Math.max(1, maxConsecutive - 1))}>-</Button>
                    <span className="text-2xl font-bold w-8 text-center">{maxConsecutive}</span>
                    <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setMaxConsecutive(Math.min(7, maxConsecutive + 1))}>+</Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">No more than {maxConsecutive} days in a row</p>
                </div>
              )}

              {selectedType === "min_days_off" && (
                <div>
                  <Label className="text-xs font-medium">Minimum days off per week</Label>
                  <div className="flex items-center gap-3 mt-2">
                    <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setMinDaysOff(Math.max(1, minDaysOff - 1))}>-</Button>
                    <span className="text-2xl font-bold w-8 text-center">{minDaysOff}</span>
                    <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setMinDaysOff(Math.min(4, minDaysOff + 1))}>+</Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">At least {minDaysOff} days off per week</p>
                </div>
              )}

              {selectedType === "shift_type" && (
                <>
                  <div>
                    <Label className="text-xs font-medium">I prefer</Label>
                    <div className="flex gap-2 mt-1.5">
                      {["On-Call", "AM", "MID", "EVE"].map((s) => (
                        <button
                          key={s}
                          onClick={() => { toggleChip(stPrefer, setStPrefer, s); setStAvoid(stAvoid.filter((v) => v !== s)); }}
                          className={cn(
                            "px-3 py-1.5 rounded-full text-xs font-medium border transition-colors",
                            stPrefer.includes(s) ? "bg-secondary/20 text-secondary border-secondary/40" : "border-border hover:bg-muted"
                          )}
                        >{s}</button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs font-medium">I'd rather avoid</Label>
                    <div className="flex gap-2 mt-1.5">
                      {["On-Call", "AM", "MID", "EVE"].map((s) => (
                        <button
                          key={s}
                          onClick={() => { toggleChip(stAvoid, setStAvoid, s); setStPrefer(stPrefer.filter((v) => v !== s)); }}
                          className={cn(
                            "px-3 py-1.5 rounded-full text-xs font-medium border transition-colors",
                            stAvoid.includes(s) ? "bg-destructive/15 text-destructive border-destructive/40" : "border-border hover:bg-muted"
                          )}
                        >{s}</button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {selectedType === "coworker" && (
                <div>
                  <Label className="text-xs font-medium">Context for your admin (private)</Label>
                  <Textarea
                    value={coworkerNote}
                    onChange={(e) => setCoworkerNote(e.target.value)}
                    placeholder="Describe the scheduling sensitivity — only admins will see this."
                    className="mt-1.5 min-h-[80px] resize-none text-sm"
                    maxLength={200}
                  />
                  <p className="text-[10px] text-muted-foreground mt-1">{coworkerNote.length}/200 · Only visible to admins</p>
                </div>
              )}

              {selectedType === "other" && (
                <div>
                  <Label className="text-xs font-medium">Describe your preference</Label>
                  <Textarea
                    value={otherNote}
                    onChange={(e) => setOtherNote(e.target.value)}
                    placeholder="Describe your preference in plain language — the AI will interpret it."
                    className="mt-1.5 min-h-[80px] resize-none text-sm"
                    maxLength={200}
                  />
                  <p className="text-[10px] text-muted-foreground mt-1">{otherNote.length}/200</p>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setStep(1)} className="gap-1">
                  <ChevronLeft className="w-3 h-3" />Back
                </Button>
                <Button size="sm" className="ml-auto" disabled={!isStep2Valid()} onClick={() => setStep(3)}>
                  Next<ChevronRight className="w-3 h-3 ml-1" />
                </Button>
              </div>
            </motion.div>
          )}

          {/* Step 3: Scope & Priority */}
          {step === 3 && (
            <motion.div key="s3" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-5">
              {/* Preview */}
              <div className="p-3 rounded-lg border border-border bg-muted/30">
                <p className="text-xs text-muted-foreground mb-1">Preview</p>
                <p className="text-sm font-medium">{getPreferenceIcon(selectedType!)} {generateLabel()}</p>
              </div>

              {/* Scope */}
              <div>
                <Label className="text-xs font-medium">Applies to</Label>
                <div className="flex rounded-lg bg-muted p-0.5 w-fit mt-1.5">
                  <button onClick={() => setIsStatic(true)} className={cn("px-3 py-1.5 rounded-md text-xs font-medium transition-colors", isStatic ? "bg-background shadow-sm" : "text-muted-foreground")}>
                    Every month
                  </button>
                  <button onClick={() => setIsStatic(false)} className={cn("px-3 py-1.5 rounded-md text-xs font-medium transition-colors", !isStatic ? "bg-background shadow-sm" : "text-muted-foreground")}>
                    Specific month
                  </button>
                </div>
                {!isStatic && (
                  <div className="mt-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" size="sm" className="text-xs">
                          {appliesToMonth ? format(appliesToMonth, "MMMM yyyy") : "Pick a month"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={appliesToMonth}
                          onSelect={setAppliesToMonth}
                          className="p-3 pointer-events-auto"
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                )}
              </div>

              {/* Priority */}
              <div>
                <Label className="text-xs font-medium">Priority</Label>
                <div className="grid grid-cols-2 gap-2 mt-1.5">
                  <button
                    onClick={() => setPriority("strong")}
                    className={cn(
                      "p-3 rounded-lg border text-left transition-colors",
                      priority === "strong" ? "border-primary bg-primary/5" : "border-border hover:bg-muted"
                    )}
                  >
                    <p className="text-sm font-medium">Strong</p>
                    <p className="text-[11px] text-muted-foreground">AI will prioritize this</p>
                  </button>
                  <button
                    onClick={() => setPriority("soft")}
                    className={cn(
                      "p-3 rounded-lg border text-left transition-colors",
                      priority === "soft" ? "border-primary bg-primary/5" : "border-border hover:bg-muted"
                    )}
                  >
                    <p className="text-sm font-medium">Soft</p>
                    <p className="text-[11px] text-muted-foreground">AI will try but may override</p>
                  </button>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setStep(2)} className="gap-1">
                  <ChevronLeft className="w-3 h-3" />Back
                </Button>
                <Button size="sm" className="ml-auto" onClick={handleSave} disabled={saving}>
                  {editing ? "Update Preference" : "Save Preference"}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}
