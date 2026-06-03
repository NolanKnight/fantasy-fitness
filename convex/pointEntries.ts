import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  getCurrentUser,
  getOrCreateCurrentUser,
  requireGroupMember,
} from "./lib/auth";

export const log = mutation({
  args: {
    competitionId: v.id("competitions"),
    exerciseTypeId: v.id("exerciseTypes"),
    quantity: v.number(),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getOrCreateCurrentUser(ctx);
    const competition = await ctx.db.get(args.competitionId);

    if (!competition) {
      throw new Error("Competition not found");
    }

    if (competition.status !== "active") {
      throw new Error("You can only log points during an active competition");
    }

    await requireGroupMember(ctx, competition.groupId, user._id);

    const teamMembership = await ctx.db
      .query("teamMembers")
      .withIndex("by_competition_and_user", (q) =>
        q.eq("competitionId", args.competitionId).eq("userId", user._id),
      )
      .unique();

    if (!teamMembership) {
      throw new Error("You must be assigned to a team to log points");
    }

    const exercise = await ctx.db.get(args.exerciseTypeId);
    if (!exercise || exercise.groupId !== competition.groupId) {
      throw new Error("Exercise type not found");
    }

    if (!exercise.isActive) {
      throw new Error("This exercise type is no longer active");
    }

    if (args.quantity <= 0) {
      throw new Error("Quantity must be greater than zero");
    }

    const points = Math.round(args.quantity * exercise.pointsPerUnit);

    return await ctx.db.insert("pointEntries", {
      competitionId: args.competitionId,
      groupId: competition.groupId,
      userId: user._id,
      teamId: teamMembership.teamId,
      exerciseTypeId: args.exerciseTypeId,
      quantity: args.quantity,
      points,
      note: args.note?.trim() || undefined,
      loggedAt: Date.now(),
    });
  },
});

export const listForCompetition = query({
  args: {
    competitionId: v.id("competitions"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const competition = await ctx.db.get(args.competitionId);
    if (!competition) {
      throw new Error("Competition not found");
    }

    const user = await getCurrentUser(ctx);
    await requireGroupMember(ctx, competition.groupId, user._id);

    const limit = args.limit ?? 50;

    const entries = await ctx.db
      .query("pointEntries")
      .withIndex("by_competition", (q) =>
        q.eq("competitionId", args.competitionId),
      )
      .order("desc")
      .take(limit);

    return await Promise.all(
      entries.map(async (entry) => {
        const athlete = await ctx.db.get(entry.userId);
        const exercise = await ctx.db.get(entry.exerciseTypeId);
        const team = await ctx.db.get(entry.teamId);
        return {
          ...entry,
          athleteName: athlete?.name ?? "Unknown",
          exerciseName: exercise?.name ?? "Unknown",
          teamName: team?.name ?? "Unknown",
          teamColor: team?.color ?? "#64748b",
        };
      }),
    );
  },
});

export const listMineForCompetition = query({
  args: { competitionId: v.id("competitions") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    const competition = await ctx.db.get(args.competitionId);
    if (!competition) {
      throw new Error("Competition not found");
    }

    await requireGroupMember(ctx, competition.groupId, user._id);

    const entries = await ctx.db
      .query("pointEntries")
      .withIndex("by_competition_and_user", (q) =>
        q.eq("competitionId", args.competitionId).eq("userId", user._id),
      )
      .order("desc")
      .collect();

    return await Promise.all(
      entries.map(async (entry) => {
        const exercise = await ctx.db.get(entry.exerciseTypeId);
        return {
          ...entry,
          exerciseName: exercise?.name ?? "Unknown",
        };
      }),
    );
  },
});
