import { useState } from "react";
import { Download, Printer, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";

interface ScheduleExportButtonProps {
  monthLabel: string;
  year: number;
  printTargetId: string;
}

const ScheduleExportButton = ({ monthLabel, year, printTargetId }: ScheduleExportButtonProps) => {
  const { toast } = useToast();
  const [generating, setGenerating] = useState(false);

  const handlePrint = () => {
    // Add print-specific class to body
    document.body.classList.add("printing-schedule");
    window.print();
    // Clean up after print dialog closes
    setTimeout(() => document.body.classList.remove("printing-schedule"), 500);
  };

  const handleDownloadPdf = async () => {
    setGenerating(true);
    try {
      // Use browser print to PDF — most reliable cross-browser approach
      document.body.classList.add("printing-schedule");
      window.print();
      setTimeout(() => document.body.classList.remove("printing-schedule"), 500);
      toast({ title: "PDF Export", description: "Use 'Save as PDF' in the print dialog to download." });
    } finally {
      setGenerating(false);
    }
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
        <DropdownMenuItem onClick={handlePrint} className="gap-2 cursor-pointer">
          <Printer className="w-4 h-4" />
          Print Schedule
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleDownloadPdf} className="gap-2 cursor-pointer">
          <FileDown className="w-4 h-4" />
          Save as PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ScheduleExportButton;
