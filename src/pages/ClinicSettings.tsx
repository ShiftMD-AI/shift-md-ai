import { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Save, Globe, MapPin, Clock, Users, Stethoscope, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const locationOptions = [
  { id: "global", name: "Global (All Locations)" },
  { id: "loc-1", name: "Chandler Urgent Care" },
  { id: "loc-2", name: "Gilbert Urgent Care" },
  { id: "loc-3", name: "Scottsdale Urgent Care" },
  { id: "loc-4", name: "Mesa Urgent Care" },
];

type RuleSet = {
  minHoursPerWeek: number;
  maxHoursPerWeek: number;
  maxShiftsPerWeek: number;
  maxConsecutiveDays: number;
  minRestHoursBetween: number;
  weekendShiftsPerMonth: number;
  noBackToBackCloseOpen: boolean;
};

type ProviderRuleSet = {
  minPatientsPerShift: number;
  maxPatientsPerShift: number;
  supervisionRequired: boolean;
  independentPractice: boolean;
  minOnSiteHoursPerWeek: number;
};

const defaultFullTime: RuleSet = {
  minHoursPerWeek: 36,
  maxHoursPerWeek: 44,
  maxShiftsPerWeek: 5,
  maxConsecutiveDays: 5,
  minRestHoursBetween: 10,
  weekendShiftsPerMonth: 2,
  noBackToBackCloseOpen: true,
};

const defaultPartTime: RuleSet = {
  minHoursPerWeek: 16,
  maxHoursPerWeek: 28,
  maxShiftsPerWeek: 3,
  maxConsecutiveDays: 3,
  minRestHoursBetween: 10,
  weekendShiftsPerMonth: 1,
  noBackToBackCloseOpen: true,
};

const defaultMD: ProviderRuleSet = {
  minPatientsPerShift: 12,
  maxPatientsPerShift: 24,
  supervisionRequired: false,
  independentPractice: true,
  minOnSiteHoursPerWeek: 32,
};

const defaultPANP: ProviderRuleSet = {
  minPatientsPerShift: 10,
  maxPatientsPerShift: 20,
  supervisionRequired: true,
  independentPractice: false,
  minOnSiteHoursPerWeek: 24,
};

type AllRules = {
  fullTime: RuleSet;
  partTime: RuleSet;
  md: ProviderRuleSet;
  paNp: ProviderRuleSet;
};

const RuleField = ({
  label,
  value,
  onChange,
  suffix,
  type = "number",
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  suffix?: string;
  type?: string;
}) => (
  <div className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-muted/30 transition-colors">
    <Label className="text-sm">{label}</Label>
    <div className="flex items-center gap-2">
      <Input
        type={type}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-20 text-center h-9"
        min={0}
      />
      {suffix && <span className="text-xs text-muted-foreground w-8">{suffix}</span>}
    </div>
  </div>
);

const ToggleField = ({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) => (
  <div className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-muted/30 transition-colors">
    <div>
      <Label className="text-sm">{label}</Label>
      {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
    </div>
    <Switch checked={checked} onCheckedChange={onChange} />
  </div>
);

const ShiftRulesCard = ({
  title,
  icon,
  badge,
  rules,
  onChange,
}: {
  title: string;
  icon: React.ReactNode;
  badge: string;
  rules: RuleSet;
  onChange: (r: RuleSet) => void;
}) => (
  <Card>
    <CardHeader className="pb-3">
      <div className="flex items-center justify-between">
        <CardTitle className="text-base flex items-center gap-2">
          {icon}
          {title}
        </CardTitle>
        <Badge variant="outline" className="text-xs">{badge}</Badge>
      </div>
    </CardHeader>
    <CardContent className="space-y-1">
      <RuleField label="Min Hours / Week" value={rules.minHoursPerWeek} onChange={(v) => onChange({ ...rules, minHoursPerWeek: v })} suffix="hrs" />
      <RuleField label="Max Hours / Week" value={rules.maxHoursPerWeek} onChange={(v) => onChange({ ...rules, maxHoursPerWeek: v })} suffix="hrs" />
      <RuleField label="Max Shifts / Week" value={rules.maxShiftsPerWeek} onChange={(v) => onChange({ ...rules, maxShiftsPerWeek: v })} />
      <RuleField label="Max Consecutive Days" value={rules.maxConsecutiveDays} onChange={(v) => onChange({ ...rules, maxConsecutiveDays: v })} suffix="days" />
      <RuleField label="Min Rest Between Shifts" value={rules.minRestHoursBetween} onChange={(v) => onChange({ ...rules, minRestHoursBetween: v })} suffix="hrs" />
      <RuleField label="Weekend Shifts / Month" value={rules.weekendShiftsPerMonth} onChange={(v) => onChange({ ...rules, weekendShiftsPerMonth: v })} />
      <ToggleField label="No Back-to-Back Close→Open" description="Prevent closing then opening next day" checked={rules.noBackToBackCloseOpen} onChange={(v) => onChange({ ...rules, noBackToBackCloseOpen: v })} />
    </CardContent>
  </Card>
);

const ProviderRulesCard = ({
  title,
  icon,
  badge,
  rules,
  onChange,
}: {
  title: string;
  icon: React.ReactNode;
  badge: string;
  rules: ProviderRuleSet;
  onChange: (r: ProviderRuleSet) => void;
}) => (
  <Card>
    <CardHeader className="pb-3">
      <div className="flex items-center justify-between">
        <CardTitle className="text-base flex items-center gap-2">
          {icon}
          {title}
        </CardTitle>
        <Badge variant="outline" className="text-xs">{badge}</Badge>
      </div>
    </CardHeader>
    <CardContent className="space-y-1">
      <RuleField label="Min Patients / Shift" value={rules.minPatientsPerShift} onChange={(v) => onChange({ ...rules, minPatientsPerShift: v })} suffix="pts" />
      <RuleField label="Max Patients / Shift" value={rules.maxPatientsPerShift} onChange={(v) => onChange({ ...rules, maxPatientsPerShift: v })} suffix="pts" />
      <RuleField label="Min On-Site Hours / Week" value={rules.minOnSiteHoursPerWeek} onChange={(v) => onChange({ ...rules, minOnSiteHoursPerWeek: v })} suffix="hrs" />
      <ToggleField label="Supervision Required" description="Must have supervising MD on-site" checked={rules.supervisionRequired} onChange={(v) => onChange({ ...rules, supervisionRequired: v })} />
      <ToggleField label="Independent Practice" description="Can see patients without oversight" checked={rules.independentPractice} onChange={(v) => onChange({ ...rules, independentPractice: v })} />
    </CardContent>
  </Card>
);

const ClinicSettings = () => {
  const { toast } = useToast();
  const [selectedLocation, setSelectedLocation] = useState("global");

  // Store rules per location; "global" is the default
  const [rulesMap, setRulesMap] = useState<Record<string, AllRules>>({
    global: { fullTime: { ...defaultFullTime }, partTime: { ...defaultPartTime }, md: { ...defaultMD }, paNp: { ...defaultPANP } },
  });

  const currentRules = rulesMap[selectedLocation] || rulesMap["global"];

  const updateRules = (key: keyof AllRules, value: any) => {
    setRulesMap((prev) => ({
      ...prev,
      [selectedLocation]: {
        ...(prev[selectedLocation] || prev["global"]),
        [key]: value,
      },
    }));
  };

  const isLocationOverride = selectedLocation !== "global" && rulesMap[selectedLocation] !== undefined;

  const handleSave = () => {
    const locName = locationOptions.find((l) => l.id === selectedLocation)?.name || selectedLocation;
    toast({ title: "Rules Saved", description: `Shift rules for ${locName} have been saved.` });
  };

  const handleResetToGlobal = () => {
    if (selectedLocation === "global") return;
    setRulesMap((prev) => {
      const next = { ...prev };
      delete next[selectedLocation];
      return next;
    });
    toast({ title: "Reset to Global", description: "Location-specific overrides have been removed." });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Clinic configuration & scheduling rules</p>
      </div>

      <Tabs defaultValue="shift-rules" className="space-y-4">
        <TabsList>
          <TabsTrigger value="shift-rules">Shift Rules</TabsTrigger>
          <TabsTrigger value="clinic-info">Clinic Info</TabsTrigger>
          <TabsTrigger value="shift-defs">Shift Definitions</TabsTrigger>
          <TabsTrigger value="coverage">Coverage</TabsTrigger>
        </TabsList>

        {/* Shift Rules — the new main content */}
        <TabsContent value="shift-rules" className="space-y-5">
          {/* Location Scope Selector */}
          <Card>
            <CardContent className="pt-5">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {selectedLocation === "global" ? (
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Globe className="w-5 h-5 text-primary" />
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-secondary/10 flex items-center justify-center">
                      <MapPin className="w-5 h-5 text-secondary" />
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold">Rule Scope</p>
                    <p className="text-xs text-muted-foreground">
                      {selectedLocation === "global"
                        ? "These rules apply to all locations unless overridden"
                        : "Location-specific override — falls back to global if reset"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                    <SelectTrigger className="w-56">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {locationOptions.map((loc) => (
                        <SelectItem key={loc.id} value={loc.id}>
                          <span className="flex items-center gap-2">
                            {loc.id === "global" ? <Globe className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
                            {loc.name}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {isLocationOverride && (
                    <Button size="sm" variant="outline" onClick={handleResetToGlobal} className="text-xs whitespace-nowrap">
                      Reset to Global
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Employment Type Rules */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              By Employment Type
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              <ShiftRulesCard
                title="Full-Time Rules"
                icon={<Users className="w-4 h-4 text-primary" />}
                badge="≥36 hrs/wk"
                rules={currentRules.fullTime}
                onChange={(r) => updateRules("fullTime", r)}
              />
              <ShiftRulesCard
                title="Part-Time Rules"
                icon={<Users className="w-4 h-4 text-secondary" />}
                badge="<36 hrs/wk"
                rules={currentRules.partTime}
                onChange={(r) => updateRules("partTime", r)}
              />
            </div>
          </div>

          {/* Provider Type Rules */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
              <Stethoscope className="w-4 h-4" />
              By Provider Type
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              <ProviderRulesCard
                title="MD Rules"
                icon={<ShieldCheck className="w-4 h-4 text-primary" />}
                badge="Physicians"
                rules={currentRules.md}
                onChange={(r) => updateRules("md", r)}
              />
              <ProviderRulesCard
                title="PA / NP Rules"
                icon={<Stethoscope className="w-4 h-4 text-secondary" />}
                badge="Mid-Levels"
                rules={currentRules.paNp}
                onChange={(r) => updateRules("paNp", r)}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button onClick={handleSave} className="gap-2">
              <Save className="w-4 h-4" />
              Save Rules
            </Button>
          </div>
        </TabsContent>

        {/* Clinic Info */}
        <TabsContent value="clinic-info">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Clinic Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="clinic-name">Clinic Name</Label>
                <Input id="clinic-name" defaultValue="Chandler Urgent Care" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input id="address" defaultValue="3000 S Alma School Rd, Chandler, AZ 85248" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="timezone">Timezone</Label>
                <Input id="timezone" defaultValue="America/Phoenix" disabled />
              </div>
              <Button>Save Changes</Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Shift Definitions */}
        <TabsContent value="shift-defs">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Shift Definitions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { name: "Morning", time: "8:00 AM – 4:00 PM", hours: 8 },
                  { name: "Mid", time: "12:00 PM – 12:00 AM", hours: 12 },
                  { name: "Evening", time: "4:00 PM – 12:00 AM", hours: 8 },
                ].map((shift) => (
                  <div key={shift.name} className="flex items-center justify-between py-3 border-b border-border/50 last:border-0">
                    <div>
                      <p className="text-sm font-medium">{shift.name}</p>
                      <p className="text-xs text-muted-foreground">{shift.time}</p>
                    </div>
                    <Badge variant="outline" className="text-xs">{shift.hours}h</Badge>
                  </div>
                ))}
              </div>
              <Button variant="outline" className="w-full mt-4">Edit Shifts</Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Coverage */}
        <TabsContent value="coverage">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Coverage Rules</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Minimum number of staff required per shift per day
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { shift: "Morning", min: 3 },
                  { shift: "Mid", min: 2 },
                  { shift: "Evening", min: 2 },
                ].map((rule) => (
                  <div key={rule.shift} className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                    <span className="text-sm font-medium">{rule.shift}</span>
                    <div className="flex items-center gap-2">
                      <Input type="number" defaultValue={rule.min} className="w-16 text-center h-9" min={1} />
                      <span className="text-xs text-muted-foreground">staff</span>
                    </div>
                  </div>
                ))}
              </div>
              <Button className="mt-4">Save Rules</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </motion.div>
  );
};

export default ClinicSettings;
