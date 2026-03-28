import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import { useAllOrganizations } from "@/hooks/useSuperAdminData";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Building2, LogIn } from "lucide-react";

const SuperAdminCommandPalette = () => {
  const { isSuperAdmin } = useSuperAdmin();
  const { data: orgs = [] } = useAllOrganizations();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [ccBuffer, setCcBuffer] = useState("");
  const [ccTimeout, setCcTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);

  // Listen for "cc" keypress
  useEffect(() => {
    if (!isSuperAdmin) return;

    const handler = (e: KeyboardEvent) => {
      // Don't trigger in inputs
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.key === "c") {
        setCcBuffer((prev) => {
          const next = prev + "c";
          if (next === "cc") {
            setOpen(true);
            return "";
          }
          // Reset after delay
          if (ccTimeout) clearTimeout(ccTimeout);
          const t = setTimeout(() => setCcBuffer(""), 500);
          setCcTimeout(t);
          return next;
        });
      } else {
        setCcBuffer("");
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isSuperAdmin, ccTimeout]);

  const handleSelect = (orgId: string) => {
    sessionStorage.setItem("sa_impersonate_org", orgId);
    setOpen(false);
    setSearch("");
    navigate("/dashboard");
    window.location.reload();
  };

  const handleClearImpersonation = () => {
    sessionStorage.removeItem("sa_impersonate_org");
    setOpen(false);
    setSearch("");
    navigate("/super-admin");
  };

  const filtered = orgs.filter((o) =>
    o.name.toLowerCase().includes(search.toLowerCase())
  );

  if (!isSuperAdmin) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            Switch to Customer Instance
          </DialogTitle>
        </DialogHeader>
        <Input
          placeholder="Search organizations..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          autoFocus
        />
        <div className="max-h-64 overflow-y-auto space-y-1">
          <button
            onClick={handleClearImpersonation}
            className="w-full text-left px-3 py-2 rounded-md text-sm hover:bg-accent transition-colors text-destructive font-medium"
          >
            ✕ Exit Impersonation → Super Admin Dashboard
          </button>
          {filtered.map((org) => (
            <button
              key={org.id}
              onClick={() => handleSelect(org.id)}
              className="w-full text-left px-3 py-2 rounded-md text-sm hover:bg-accent transition-colors flex items-center gap-2"
            >
              <LogIn className="w-3.5 h-3.5 text-muted-foreground" />
              {org.name}
            </button>
          ))}
          {filtered.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">No organizations found</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SuperAdminCommandPalette;
