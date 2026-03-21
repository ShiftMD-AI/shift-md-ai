import { useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, FileSpreadsheet, Sparkles, Users, Calendar, AlertTriangle, Check, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { parseScheduleCSV, type ParsedScheduleResult } from "@/lib/csvScheduleParser";
import { useAddStaffMember } from "@/hooks/useStaffMembers";
import { useToast } from "@/hooks/use-toast";

interface SmartImportCardProps {
  onScheduleImported?: (result: ParsedScheduleResult) => void;
  onTimeSaved?: (minutes: number) => void;
}

const SmartImportCard = ({ onScheduleImported, onTimeSaved }: SmartImportCardProps) => {
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState<ParsedScheduleResult | null>(null);
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState(false);
  const addStaff = useAddStaffMember();

  const handleFile = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const parsed = parseScheduleCSV(e.target?.result as string);
      setResult(parsed);

      // Calculate conflicts (duplicate shifts, understaffing)
      const conflicts = new Set<string>();
      const shiftCounts = new Map<string, number>();
      for (const s of parsed.shifts) {
        const key = `${s.day}-${s.shift}`;
        shiftCounts.set(key, (shiftCounts.get(key) || 0) + 1);
      }
      // Shifts with only 1 person are potential understaffing
      for (const [key, count] of shiftCounts) {
        if (count < 2) conflicts.add(key);
      }

      if (parsed.people.length > 0) {
        toast({
          title: `Found ${parsed.people.length} staff and ${parsed.shifts.length} shifts`,
          description: conflicts.size > 0
            ? `${conflicts.size} shifts may be understaffed. Import to review.`
            : "Ready to import into ShiftMD.",
        });
      }
    };
    reader.readAsText(file);
  }, [toast]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith(".csv") || file.type === "text/csv")) {
      handleFile(file);
    }
  }, [handleFile]);

  const handleImport = async () => {
    if (!result) return;
    setImporting(true);
    let added = 0;
    for (const p of result.people) {
      try {
        await addStaff.mutateAsync({
          name: p.name,
          email: `${p.name.toLowerCase().replace(/[^a-z]/g, ".")}@pending.invite`,
          role: p.role === "Unknown" ? "MD" : p.role,
          employment_type: p.employmentType || "FT",
          monthly_hours: p.employmentType === "PT" ? 80 : 160,
        });
        added++;
      } catch { /* skip duplicates */ }
    }

    const timeSaved = Math.round(result.people.length * 2 + result.shifts.length * 0.5);
    onTimeSaved?.(timeSaved);
    onScheduleImported?.(result);
    setImported(true);
    setImporting(false);

    toast({
      title: `Imported ${added} staff and ${result.shifts.length} shifts`,
      description: `Estimated ${timeSaved} minutes of manual work saved.`,
    });
  };

  if (imported) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
        <Card className="border-secondary/30 bg-secondary/5">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-secondary/20 flex items-center justify-center shrink-0">
              <Check className="w-5 h-5 text-secondary" />
            </div>
            <div>
              <p className="text-sm font-semibold text-secondary">Schedule imported successfully</p>
              <p className="text-xs text-muted-foreground">
                {result?.people.length} staff and {result?.shifts.length} shift assignments are ready. Click "AI Generate" to optimize.
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  if (result) {
    // Compute conflicts
    const shiftCounts = new Map<string, number>();
    for (const s of result.shifts) {
      const key = `${s.day}-${s.shift}`;
      shiftCounts.set(key, (shiftCounts.get(key) || 0) + 1);
    }
    const understaffed = Array.from(shiftCounts.entries()).filter(([, c]) => c < 2).length;

    return (
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="border-primary/20 bg-primary/[0.02]">
          <CardContent className="p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold">Schedule Ready to Import</p>
                <div className="flex flex-wrap gap-2 mt-2">
                  <Badge variant="outline" className="text-xs gap-1"><Users className="w-3 h-3" />{result.people.length} staff</Badge>
                  <Badge variant="outline" className="text-xs gap-1"><Calendar className="w-3 h-3" />{result.shifts.length} shifts</Badge>
                  {result.locations.length > 0 && (
                    <Badge variant="outline" className="text-xs">{result.locations.length} locations</Badge>
                  )}
                  {understaffed > 0 && (
                    <Badge variant="outline" className="text-xs gap-1 text-amber-600 border-amber-300">
                      <AlertTriangle className="w-3 h-3" />{understaffed} understaffed shifts
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <Button onClick={handleImport} disabled={importing} className="flex-1 gap-2 bg-secondary text-secondary-foreground hover:bg-secondary/90">
                {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {importing ? "Importing…" : "Import All — One Click"}
              </Button>
              <Button variant="outline" onClick={() => setResult(null)}>
                Cancel
              </Button>
            </div>

            {understaffed > 0 && (
              <p className="text-xs text-muted-foreground">
                ShiftMD's AI can fill {understaffed} understaffed shifts after import. Click "AI Generate" on the schedule to optimize.
              </p>
            )}
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      onClick={() => fileRef.current?.click()}
      className={cn(
        "border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all",
        dragging ? "border-secondary bg-secondary/5 scale-[1.01]" : "border-border hover:border-secondary/50 hover:bg-muted/30"
      )}
    >
      <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
      <p className="text-sm font-medium">Drop your schedule here to get started instantly</p>
      <p className="text-xs text-muted-foreground mt-1">CSV, Excel exports, or any spreadsheet — we'll figure it out</p>
      <input
        ref={fileRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
      />
    </div>
  );
};

export default SmartImportCard;
