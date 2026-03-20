import { Info } from "lucide-react";

const DemoTimerBanner = () => {
  return (
    <div className="w-full px-3 py-1.5 flex items-center justify-center gap-2 text-xs font-medium bg-muted text-muted-foreground">
      <Info className="w-3.5 h-3.5" />
      <span>Demo mode — data resets periodically to its default state</span>
    </div>
  );
};

export default DemoTimerBanner;
