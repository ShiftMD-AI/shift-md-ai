import { useState } from "react";
import { Filter, MapPin, Repeat2, DollarSign, X, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import {
  shiftTypes, clinicLocations, tradingBlock,
  type ShiftType, type Role,
} from "@/lib/mockData";

export interface ScheduleFilterState {
  shiftTypes: ShiftType[];
  locations: string[];
  tradeBlockOnly: boolean;
  premiumOnly: boolean;
  roles: Role[];
  searchQuery: string;
}

export const defaultFilters: ScheduleFilterState = {
  shiftTypes: [],
  locations: [],
  tradeBlockOnly: false,
  premiumOnly: false,
  roles: [],
  searchQuery: "",
};

export const hasActiveFilters = (f: ScheduleFilterState) =>
  f.shiftTypes.length > 0 ||
  f.locations.length > 0 ||
  f.tradeBlockOnly ||
  f.premiumOnly ||
  f.roles.length > 0 ||
  f.searchQuery.length > 0;

export const hasActiveFilters = (f: ScheduleFilterState) =>
  f.shiftTypes.length > 0 ||
  f.locations.length > 0 ||
  f.tradeBlockOnly ||
  f.premiumOnly ||
  f.roles.length > 0;

const allRoles: Role[] = ["MD", "PA", "NP", "MA", "Front Desk"];

interface Props {
  filters: ScheduleFilterState;
  onChange: (f: ScheduleFilterState) => void;
}

const ScheduleFilters = ({ filters, onChange }: Props) => {
  const [open, setOpen] = useState(false);
  const active = hasActiveFilters(filters);
  const activeCount =
    filters.shiftTypes.length +
    filters.locations.length +
    filters.roles.length +
    (filters.tradeBlockOnly ? 1 : 0) +
    (filters.premiumOnly ? 1 : 0);

  const toggleShift = (s: ShiftType) => {
    const next = filters.shiftTypes.includes(s)
      ? filters.shiftTypes.filter((x) => x !== s)
      : [...filters.shiftTypes, s];
    onChange({ ...filters, shiftTypes: next });
  };

  const toggleLocation = (id: string) => {
    const next = filters.locations.includes(id)
      ? filters.locations.filter((x) => x !== id)
      : [...filters.locations, id];
    onChange({ ...filters, locations: next });
  };

  const toggleRole = (r: Role) => {
    const next = filters.roles.includes(r)
      ? filters.roles.filter((x) => x !== r)
      : [...filters.roles, r];
    onChange({ ...filters, roles: next });
  };

  const clear = () => onChange(defaultFilters);

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {/* Search input */}
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Search provider, shift, location..."
          value={filters.searchQuery}
          onChange={(e) => onChange({ ...filters, searchQuery: e.target.value })}
          className="h-8 w-56 pl-8 text-xs"
        />
        {filters.searchQuery && (
          <button
            onClick={() => onChange({ ...filters, searchQuery: "" })}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant={active ? "default" : "outline"}
            size="sm"
            className="h-8 gap-1.5 text-xs"
          >
            <Filter className="w-3.5 h-3.5" />
            Filters
            {activeCount > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-[10px] rounded-full">
                {activeCount}
              </Badge>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80 p-0" sideOffset={8}>
          <div className="p-3 border-b border-border flex items-center justify-between">
            <span className="text-sm font-semibold">Filter Schedule</span>
            {active && (
              <Button variant="ghost" size="sm" className="h-6 text-xs text-muted-foreground" onClick={clear}>
                Clear all
              </Button>
            )}
          </div>

          <div className="p-3 space-y-4 max-h-[60vh] overflow-y-auto">
            {/* Shift Type */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Shift Type</p>
              <div className="flex flex-wrap gap-1.5">
                {shiftTypes.map((s) => (
                  <button
                    key={s}
                    onClick={() => toggleShift(s)}
                    className={cn(
                      "text-xs px-2.5 py-1 rounded-full border transition-colors",
                      filters.shiftTypes.includes(s)
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-foreground border-border hover:bg-muted"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Role */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Role</p>
              <div className="flex flex-wrap gap-1.5">
                {allRoles.map((r) => (
                  <button
                    key={r}
                    onClick={() => toggleRole(r)}
                    className={cn(
                      "text-xs px-2.5 py-1 rounded-full border transition-colors",
                      filters.roles.includes(r)
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-foreground border-border hover:bg-muted"
                    )}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Location */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Location</p>
              <div className="space-y-1.5">
                {clinicLocations.map((loc) => (
                  <label key={loc.id} className="flex items-center gap-2 cursor-pointer">
                    <Checkbox
                      checked={filters.locations.includes(loc.id)}
                      onCheckedChange={() => toggleLocation(loc.id)}
                    />
                    <span className="text-xs">{loc.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Special */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Special</p>
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={filters.tradeBlockOnly}
                    onCheckedChange={(v) => onChange({ ...filters, tradeBlockOnly: !!v })}
                  />
                  <Repeat2 className="w-3.5 h-3.5 text-secondary" />
                  <span className="text-xs">Trade Block shifts only</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={filters.premiumOnly}
                    onCheckedChange={(v) => onChange({ ...filters, premiumOnly: !!v })}
                  />
                  <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-xs">Premium / incentive shifts only</span>
                </label>
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {/* Active filter pills */}
      {active && (
        <div className="flex items-center gap-1 flex-wrap">
          {filters.shiftTypes.map((s) => (
            <Badge key={s} variant="secondary" className="text-[10px] h-6 gap-1 pr-1">
              {s}
              <button onClick={() => toggleShift(s)} className="ml-0.5 hover:text-destructive"><X className="w-3 h-3" /></button>
            </Badge>
          ))}
          {filters.roles.map((r) => (
            <Badge key={r} variant="secondary" className="text-[10px] h-6 gap-1 pr-1">
              {r}
              <button onClick={() => toggleRole(r)} className="ml-0.5 hover:text-destructive"><X className="w-3 h-3" /></button>
            </Badge>
          ))}
          {filters.locations.map((id) => {
            const loc = clinicLocations.find((l) => l.id === id);
            return (
              <Badge key={id} variant="secondary" className="text-[10px] h-6 gap-1 pr-1">
                <MapPin className="w-3 h-3" />
                {loc?.name.split(" ")[0]}
                <button onClick={() => toggleLocation(id)} className="ml-0.5 hover:text-destructive"><X className="w-3 h-3" /></button>
              </Badge>
            );
          })}
          {filters.tradeBlockOnly && (
            <Badge variant="secondary" className="text-[10px] h-6 gap-1 pr-1">
              <Repeat2 className="w-3 h-3" /> Trade Block
              <button onClick={() => onChange({ ...filters, tradeBlockOnly: false })} className="ml-0.5 hover:text-destructive"><X className="w-3 h-3" /></button>
            </Badge>
          )}
          {filters.premiumOnly && (
            <Badge variant="secondary" className="text-[10px] h-6 gap-1 pr-1">
              <DollarSign className="w-3 h-3" /> Premium
              <button onClick={() => onChange({ ...filters, premiumOnly: false })} className="ml-0.5 hover:text-destructive"><X className="w-3 h-3" /></button>
            </Badge>
          )}
        </div>
      )}
    </div>
  );
};

export default ScheduleFilters;
