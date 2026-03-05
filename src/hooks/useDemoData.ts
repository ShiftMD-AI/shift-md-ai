import { useAuth } from "@/contexts/AuthContext";
import {
  staffMembers as mockStaff,
  buildMockSchedule,
  swapRequests as mockSwaps,
  tradingBlock as mockTradingBlock,
  leaveRequests as mockLeaves,
  defaultTeamRules as mockTeamRules,
  staffAvailabilities as mockStaffAvail,
  recentActivity as mockRecentActivity,
  type StaffMember,
  type SwapRequest,
  type TradingBlockItem,
  type LeaveRequest,
  type TeamRule,
  type ShiftAssignment,
} from "@/lib/mockData";

export function useDemoData() {
  const { isDemo } = useAuth();

  return {
    isDemo,
    staffMembers: isDemo ? mockStaff : [],
    buildSchedule: () => (isDemo ? buildMockSchedule() : {}),
    swapRequests: isDemo ? mockSwaps : [],
    tradingBlock: isDemo ? mockTradingBlock : [],
    leaveRequests: isDemo ? mockLeaves : [],
    teamRules: isDemo ? mockTeamRules : [],
    staffAvailabilities: isDemo ? mockStaffAvail : [],
    recentActivity: isDemo ? mockRecentActivity : [],
  };
}
