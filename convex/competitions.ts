import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import {
  competitionDurationMs,
  getCurrentUser,
  getOrCreateCurrentUser,
  requireGroupAdmin,
  requireGroupMember,
} from "./lib/auth";

const MIN_DURATION_DAYS = 7;
const MAX_DURATION_DAYS = 365;

export const create = mutation({
  args: {
    groupId: v.id("groups"),
    name: v.string(),
    durationDays: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await getOrCreateCurrentUser(ctx);
    await requireGroupAdmin(ctx, args.groupId, user._id);

    const durationDays = Math.floor(args.durationDays);
    if (durationDays < MIN_DURATION_DAYS || durationDays > MAX_DURATION_DAYS) {
      throw new Error(
        `Competition must last between ${String(MIN_DURATION_DAYS)} and ${String(MAX_DURATION_DAYS)} days`,
      );
    }

    const name = args.name.trim();
    if (name.length < 2) {
      throw new Error("Competition name must be at least 2 characters");
    }

    const active = await ctx.db
      .query("competitions")
      .withIndex("by_group_and_status", (q) =>
        q.eq("groupId", args.groupId).eq("status", "active"),
      )
      .unique();

    if (active) {
      throw new Error("Finish the current competition before starting a new one");
    }

    const startDate = Date.now();
    const endDate = startDate + competitionDurationMs(durationDays);

    return await ctx.db.insert("competitions", {
      groupId: args.groupId,
      name,
      startDate,
      endDate,
      status: "draft",
      createdAt: startDate,
    });
  },
});

export const start = mutation({
  args: { competitionId: v.id("competitions") },
  handler: async (ctx, args) => {
    const competition = await ctx.db.get(args.competitionId);
    if (!competition) {
      throw new Error("Competition not found");
    }

    const user = await getOrCreateCurrentUser(ctx);
    await requireGroupAdmin(ctx, competition.groupId, user._id);

    if (competition.status !== "draft") {
      throw new Error("Only draft competitions can be started");
    }

    const active = await ctx.db
      .query("competitions")
      .withIndex("by_group_and_status", (q) =>
        q.eq("groupId", competition.groupId).eq("status", "active"),
      )
      .unique();

    if (active) {
      throw new Error("Another competition is already active");
    }

    const teams = await ctx.db
      .query("teams")
      .withIndex("by_competition", (q) =>
        q.eq("competitionId", args.competitionId),
      )
      .collect();

    if (teams.length < 2) {
      throw new Error("Create at least 2 teams before starting");
    }

    await ctx.db.patch(args.competitionId, { status: "active" });
  },
});

export const complete = mutation({
  args: { competitionId: v.id("competitions") },
  handler: async (ctx, args) => {
    const competition = await ctx.db.get(args.competitionId);
    if (!competition) {
      throw new Error("Competition not found");
    }

    const user = await getOrCreateCurrentUser(ctx);
    await requireGroupAdmin(ctx, competition.groupId, user._id);

    if (competition.status !== "active") {
      throw new Error("Only active competitions can be completed");
    }

    await ctx.db.patch(args.competitionId, { status: "completed" });
  },
});

export const listForGroup = query({
  args: { groupId: v.id("groups") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    await requireGroupMember(ctx, args.groupId, user._id);

    return await ctx.db
      .query("competitions")
      .withIndex("by_group", (q) => q.eq("groupId", args.groupId))
      .order("desc")
      .collect();
  },
});

export const get = query({
  args: { competitionId: v.id("competitions") },
  handler: async (ctx, args) => {
    const competition = await ctx.db.get(args.competitionId);
    if (!competition) {
      throw new Error("Competition not found");
    }

    const user = await getCurrentUser(ctx);
    await requireGroupMember(ctx, competition.groupId, user._id);

    return competition;
  },
});

export const completeExpired = internalMutation({
  args: {},
  handler: async (ctx) => {
    const activeCompetitions = await ctx.db
      .query("competitions")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .collect();

    const now = Date.now();
    for (const competition of activeCompetitions) {
      if (competition.endDate <= now) {
        await ctx.db.patch(competition._id, { status: "completed" });
      }
    }
  },
});

export const getActiveForGroup = query({
  args: { groupId: v.id("groups") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    await requireGroupMember(ctx, args.groupId, user._id);

    return await ctx.db
      .query("competitions")
      .withIndex("by_group_and_status", (q) =>
        q.eq("groupId", args.groupId).eq("status", "active"),
      )
      .unique();
  },
});
