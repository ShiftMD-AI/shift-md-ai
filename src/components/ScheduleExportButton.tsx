import { useState } from "react";
import { Download, Printer, FileDown, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import type { ShiftAssignment, ShiftType } from "@/lib/mockData";

interface ScheduleExportButtonProps {
  monthLabel: string;
  year: number;
  printTargetId: string;
  schedule?: Record<string, ShiftAssignment[]>;
  daysInMonth?: number;
}

const shiftTypes: ShiftType[] = ["Morning", "Mid", "Evening", "On-Call"];

const ScheduleExportButton = ({ monthLabel, year, printTargetId, schedule, daysInMonth = 31 }: ScheduleExportButtonProps) => {
  const { toast } = useToast();

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadCSV = () => {
    if (!schedule || Object.keys(schedule).length === 0) {
      toast({ title: "Nothing to export", description: "Generate a schedule first.", variant: "destructive" });
      return;
    }

    // Collect all unique staff
    const staffMap = new Map<string, { name: string; role: string }>();
    for (const assignments of Object.values(schedule)) {
      for (const a of assignments) {
        if (!staffMap.has(a.staffId)) {
          staffMap.set(a.staffId, { name: a.staffName, role: a.role });
        }
      }
    }

    // Build CSV: rows = staff, columns = days
    const header = ["Name", "Role"];
    for (let d = 1; d <= daysInMonth; d++) {
      header.push(String(d));
    }

    const rows: string[][] = [];
    for (const [staffId, info] of staffMap) {
      const row = [info.name, info.role];
      for (let d = 1; d <= daysInMonth; d++) {
        const dayShifts: string[] = [];
        for (const shift of shiftTypes) {
          const key = `${d}-${shift}`;
          const assignments = schedule[key] || [];
          if (assignments.some((a) => a.staffId === staffId)) {
            dayShifts.push(shift);
          }
        }
        row.push(dayShifts.join(", ") || "Off");
      }
      rows.push(row);
    }

    // Convert to CSV string
    const csvContent = [header, ...rows]
      .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
      .join("\n");

    // Download
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ShiftMD_Schedule_${monthLabel}_${year}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    toast({ title: "Schedule Exported", description: `${monthLabel} ${year} schedule downloaded as CSV.` });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2 h-9">
          <Download className="w-4 h-4" />
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={handleDownloadCSV} className="gap-2 cursor-pointer">
          <FileSpreadsheet className="w-4 h-4" />
          Download CSV
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handlePrint} className="gap-2 cursor-pointer">
          <Printer className="w-4 h-4" />
          Print / Save as PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ScheduleExportButton;
