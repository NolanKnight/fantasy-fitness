import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const memberRole = v.union(
  v.literal("owner"),
  v.literal("admin"),
  v.literal("member"),
);

export const competitionStatus = v.union(
  v.literal("draft"),
  v.literal("active"),
  v.literal("completed"),
);

export const exerciseUnit = v.union(
  v.literal("minute"),
  v.literal("rep"),
  v.literal("mile"),
  v.literal("custom"),
);

export default defineSchema({
  users: defineTable({
    tokenIdentifier: v.string(),
    name: v.string(),
    email: v.string(),
  }).index("by_token", ["tokenIdentifier"]),

  groups: defineTable({
    name: v.string(),
    ownerId: v.id("users"),
    inviteCode: v.string(),
    createdAt: v.number(),
  })
    .index("by_invite_code", ["inviteCode"])
    .index("by_owner", ["ownerId"]),

  groupMembers: defineTable({
    groupId: v.id("groups"),
    userId: v.id("users"),
    role: memberRole,
    joinedAt: v.number(),
  })
    .index("by_group", ["groupId"])
    .index("by_user", ["userId"])
    .index("by_group_and_user", ["groupId", "userId"]),

  competitions: defineTable({
    groupId: v.id("groups"),
    name: v.string(),
    startDate: v.number(),
    endDate: v.number(),
    status: competitionStatus,
    createdAt: v.number(),
  })
    .index("by_group", ["groupId"])
    .index("by_group_and_status", ["groupId", "status"])
    .index("by_status", ["status"]),

  teams: defineTable({
    competitionId: v.id("competitions"),
    groupId: v.id("groups"),
    name: v.string(),
    color: v.string(),
  }).index("by_competition", ["competitionId"]),

  teamMembers: defineTable({
    competitionId: v.id("competitions"),
    teamId: v.id("teams"),
    userId: v.id("users"),
    groupId: v.id("groups"),
  })
    .index("by_competition", ["competitionId"])
    .index("by_team", ["teamId"])
    .index("by_competition_and_user", ["competitionId", "userId"]),

  exerciseTypes: defineTable({
    groupId: v.id("groups"),
    name: v.string(),
    unit: exerciseUnit,
    unitLabel: v.string(),
    pointsPerUnit: v.number(),
    isActive: v.boolean(),
    createdAt: v.number(),
  }).index("by_group", ["groupId"]),

  pointEntries: defineTable({
    competitionId: v.id("competitions"),
    groupId: v.id("groups"),
    userId: v.id("users"),
    teamId: v.id("teams"),
    exerciseTypeId: v.id("exerciseTypes"),
    quantity: v.number(),
    points: v.number(),
    note: v.optional(v.string()),
    loggedAt: v.number(),
  })
    .index("by_competition", ["competitionId"])
    .index("by_competition_and_user", ["competitionId", "userId"])
    .index("by_competition_and_team", ["competitionId", "teamId"]),
});
