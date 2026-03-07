import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

export interface ProfileData {
  display_name: string;
  position: string;
  employment_type: string;
  phone_number: string;
  preferred_contact: string;
  avatar_url: string;
  hobbies: string;
  plan_tier: string | null;
  notification_in_app: boolean;
  notification_email: boolean;
  notification_sms: boolean;
}

const defaults: ProfileData = {
  display_name: "",
  position: "",
  employment_type: "Full-Time",
  phone_number: "",
  preferred_contact: "email",
  avatar_url: "",
  hobbies: "",
  plan_tier: null,
  notification_in_app: true,
  notification_email: false,
  notification_sms: false,
};

export function useProfile() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = useState<ProfileData>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name, position, employment_type, phone_number, preferred_contact, avatar_url, hobbies, plan_tier, notification_in_app, notification_email, notification_sms")
        .eq("user_id", user.id)
        .maybeSingle();
      if (data) {
        setProfile({
          display_name: data.display_name || "",
          position: (data as any).position || "",
          employment_type: (data as any).employment_type || "Full-Time",
          phone_number: data.phone_number || "",
          preferred_contact: (data as any).preferred_contact || "email",
          avatar_url: (data as any).avatar_url || "",
          hobbies: (data as any).hobbies || "",
          plan_tier: (data as any).plan_tier || null,
          notification_in_app: data.notification_in_app ?? true,
          notification_email: data.notification_email ?? false,
          notification_sms: data.notification_sms ?? false,
        });
      }
      setLoading(false);
    };
    fetch();
  }, [user]);

  const updateProfile = useCallback(async (updates: Partial<ProfileData>) => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update(updates as any)
      .eq("user_id", user.id);
    if (error) {
      toast({ title: "Error", description: "Failed to save profile.", variant: "destructive" });
    } else {
      setProfile((prev) => ({ ...prev, ...updates }));
      toast({ title: "Profile Saved", description: "Your profile has been updated." });
    }
    setSaving(false);
  }, [user, toast]);

  const uploadAvatar = useCallback(async (file: File) => {
    if (!user) return;
    setSaving(true);
    const ext = file.name.split(".").pop();
    const path = `${user.id}/avatar.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, file, { upsert: true });

    if (uploadError) {
      toast({ title: "Upload failed", description: uploadError.message, variant: "destructive" });
      setSaving(false);
      return;
    }

    const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(path);
    const avatar_url = `${urlData.publicUrl}?t=${Date.now()}`;

    await supabase.from("profiles").update({ avatar_url } as any).eq("user_id", user.id);
    setProfile((prev) => ({ ...prev, avatar_url }));
    toast({ title: "Photo Updated", description: "Your profile photo has been uploaded." });
    setSaving(false);
  }, [user, toast]);

  return { profile, loading, saving, updateProfile, uploadAvatar };
}
