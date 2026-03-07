import { useMemo } from "react";
import { useStaffMembers } from "./useStaffMembers";
import { useProfile } from "./useProfile";

/** Plan tier limits for licenses (staff) and locations */
const PLAN_LIMITS: Record<string, { maxLicenses: number; maxLocations: number; maxScheduleGenerations: number; maxAvailabilitySuggestions: number }> = {
  small:      { maxLicenses: 5,   maxLocations: 1,   maxScheduleGenerations: 10,  maxAvailabilitySuggestions: 20 },
  growing:    { maxLicenses: 10,  maxLocations: 1,   maxScheduleGenerations: 20,  maxAvailabilitySuggestions: 40 },
  mid:        { maxLicenses: 20,  maxLocations: 1,   maxScheduleGenerations: 30,  maxAvailabilitySuggestions: 60 },
  large:      { maxLicenses: 40,  maxLocations: 2,   maxScheduleGenerations: 40,  maxAvailabilitySuggestions: 80 },
  enterprise: { maxLicenses: 999, maxLocations: 999, maxScheduleGenerations: 100, maxAvailabilitySuggestions: 200 },
};

export interface PlanLimits {
  /** Max licenses included in plan tier */
  planLicenses: number;
  /** Max locations included in plan tier */
  planLocations: number;
  /** Currently used licenses (active staff members) */
  usedLicenses: number;
  /** Currently used locations (distinct locations tagged on staff) */
  usedLocations: number;
  /** Remaining available licenses */
  availableLicenses: number;
  /** Remaining available locations */
  availableLocations: number;
  /** Whether user can add more staff */
  canAddStaff: boolean;
  /** Whether user can add more locations */
  canAddLocation: boolean;
  /** Max AI schedule generations per month */
  maxScheduleGenerations: number;
  /** Max AI availability suggestions per month */
  maxAvailabilitySuggestions: number;
  /** Plan tier string */
  tier: string;
}

export function usePlanLimits(): PlanLimits {
  const { data: staffMembers = [] } = useStaffMembers();
  const { profile } = useProfile();

  return useMemo(() => {
    const tier = profile.plan_tier || "growing";
    const limits = PLAN_LIMITS[tier] || PLAN_LIMITS.growing;

    const usedLicenses = staffMembers.length;

    // Derive unique locations from all staff location tags
    const allLocations = new Set<string>();
    staffMembers.forEach((m) => {
      const locs = m.locations;
      if (locs) locs.forEach((l) => allLocations.add(l));
    });
    // Always count at least 1 location (primary)
    const usedLocations = Math.max(1, allLocations.size);

    const availableLicenses = Math.max(0, limits.maxLicenses - usedLicenses);
    const availableLocations = Math.max(0, limits.maxLocations - usedLocations);

    return {
      planLicenses: limits.maxLicenses,
      planLocations: limits.maxLocations,
      usedLicenses,
      usedLocations,
      availableLicenses,
      availableLocations,
      canAddStaff: usedLicenses < limits.maxLicenses,
      canAddLocation: usedLocations < limits.maxLocations,
      maxScheduleGenerations: limits.maxScheduleGenerations,
      maxAvailabilitySuggestions: limits.maxAvailabilitySuggestions,
      tier,
    };
  }, [staffMembers, profile.plan_tier]);
}
