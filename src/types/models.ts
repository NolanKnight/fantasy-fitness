import type { Id } from "../../convex/_generated/dataModel";

export type MemberRole = "owner" | "admin" | "member";
export type CompetitionStatus = "draft" | "active" | "completed";

export type UserSummary = {
  _id: Id<"users">;
  name: string;
  email: string;
};

export type GroupSummary = {
  _id: Id<"groups">;
  name: string;
  inviteCode: string;
  role: MemberRole;
};

export type GroupMember = {
  _id: Id<"groupMembers">;
  userId: Id<"users">;
  role: MemberRole;
  user: UserSummary | null;
};

export type GroupDetail = GroupSummary & {
  members: GroupMember[];
};

export type Competition = {
  _id: Id<"competitions">;
  groupId: Id<"groups">;
  name: string;
  startDate: number;
  endDate: number;
  status: CompetitionStatus;
};

export type ExerciseType = {
  _id: Id<"exerciseTypes">;
  name: string;
  unit: "minute" | "rep" | "mile" | "custom";
  unitLabel: string;
  pointsPerUnit: number;
  isActive: boolean;
};

export type Team = {
  _id: Id<"teams">;
  name: string;
  color: string;
  members: Array<{ userId: Id<"users">; name: string; email: string }>;
};

export type LeaderboardTeam = {
  teamId: Id<"teams">;
  name: string;
  color: string;
  totalPoints: number;
  members: Array<{ userId: Id<"users">; name: string; points: number }>;
};

export type PointEntry = {
  _id: Id<"pointEntries">;
  quantity: number;
  points: number;
  exerciseName: string;
};

export type ActivityEntry = PointEntry & {
  athleteName: string;
  teamName: string;
  teamColor: string;
};

export type TeamInfo = {
  _id: Id<"teams">;
  name: string;
  color: string;
};
