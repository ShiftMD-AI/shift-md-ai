import { Sparkles, Upload, Users, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface EmptyScheduleCardProps {
  hasStaff: boolean;
  onGenerate: () => void;
  onImportClick: () => void;
}

const EmptyScheduleCard = ({ hasStaff, onGenerate, onImportClick }: EmptyScheduleCardProps) => {
  const navigate = useNavigate();

  if (!hasStaff) {
    return (
      <Card className="border-dashed border-2">
        <CardContent className="p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-secondary/10 mx-auto flex items-center justify-center">
            <Users className="w-7 h-7 text-secondary" />
          </div>
          <div>
            <h3 className="text-lg font-bold">Add your team to get started</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
              Drop a CSV of your current schedule below, or add staff manually. ShiftMD will build your first schedule in seconds.
            </p>
          </div>
          <div className="flex justify-center gap-3">
            <Button variant="outline" className="gap-2" onClick={() => navigate("/staff")}>
              <Users className="w-4 h-4" />Add Staff Manually
            </Button>
            <Button className="gap-2 bg-secondary text-secondary-foreground hover:bg-secondary/90" onClick={onImportClick}>
              <Upload className="w-4 h-4" />Import Schedule
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-secondary/20 bg-gradient-to-br from-secondary/5 to-transparent">
      <CardContent className="p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-secondary/10 mx-auto flex items-center justify-center">
          <Sparkles className="w-7 h-7 text-secondary" />
        </div>
        <div>
          <h3 className="text-lg font-bold">Your team is ready — generate a schedule</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
            ShiftMD's AI will create an optimized schedule based on your team's roles, availability, and your clinic's needs.
          </p>
        </div>
        <Button size="lg" className="gap-2 bg-secondary text-secondary-foreground hover:bg-secondary/90" onClick={onGenerate}>
          <Sparkles className="w-5 h-5" />Generate Schedule Now
          <ArrowRight className="w-4 h-4" />
        </Button>
      </CardContent>
    </Card>
  );
};

export default EmptyScheduleCard;
