import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { Shield } from "lucide-react";

const SuperAdminBanner = () => {
  const { isSuperAdmin } = useSuperAdmin();
  const navigate = useNavigate();
  const impersonatingOrg = sessionStorage.getItem("sa_impersonate_org");

  if (!isSuperAdmin) return null;

  return (
    <div className="bg-destructive/10 border-b border-destructive/20 px-4 py-1.5 flex items-center justify-between text-xs">
      <div className="flex items-center gap-2">
        <Shield className="w-3.5 h-3.5 text-destructive" />
        <span className="font-semibold text-destructive">Super Admin Mode</span>
        {impersonatingOrg && (
          <Badge variant="outline" className="text-[10px] border-destructive/30">
            Impersonating Org
          </Badge>
        )}
      </div>
      <div className="flex items-center gap-3">
        <span className="text-muted-foreground">Press "cc" to switch orgs</span>
        <button
          onClick={() => navigate("/super-admin")}
          className="text-destructive hover:underline font-medium"
        >
          Dashboard
        </button>
        {impersonatingOrg && (
          <button
            onClick={() => {
              sessionStorage.removeItem("sa_impersonate_org");
              window.location.reload();
            }}
            className="text-destructive hover:underline font-medium"
          >
            Exit
          </button>
        )}
      </div>
    </div>
  );
};

export default SuperAdminBanner;
