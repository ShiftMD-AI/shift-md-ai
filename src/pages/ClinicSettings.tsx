import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const ClinicSettings = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Clinic configuration & scheduling rules</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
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

        <Card className="md:col-span-2">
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
                    <Input
                      type="number"
                      defaultValue={rule.min}
                      className="w-16 text-center h-9"
                      min={1}
                    />
                    <span className="text-xs text-muted-foreground">staff</span>
                  </div>
                </div>
              ))}
            </div>
            <Button className="mt-4">Save Rules</Button>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
};

export default ClinicSettings;
