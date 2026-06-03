import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  getCurrentUser,
  getOrCreateCurrentUser,
  requireGroupAdmin,
} from "./lib/auth";

const TEAM_COLORS = [
  "#2563eb",
  "#dc2626",
  "#16a34a",
  "#ca8a04",
  "#9333ea",
  "#0891b2",
  "#ea580c",
  "#be185d",
];

export const create = mutation({
  args: {
    competitionId: v.id("competitions"),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const competition = await ctx.db.get(args.competitionId);
    if (!competition) {
      throw new Error("Competition not found");
    }

    const user = await getOrCreateCurrentUser(ctx);
    await requireGroupAdmin(ctx, competition.groupId, user._id);

    if (competition.status !== "draft") {
      throw new Error("Teams can only be added before a competition starts");
    }

    const name = args.name.trim();
    if (name.length < 1) {
      throw new Error("Team name is required");
    }

    const existingTeams = await ctx.db
      .query("teams")
      .withIndex("by_competition", (q) =>
        q.eq("competitionId", args.competitionId),
      )
      .collect();

    const color = TEAM_COLORS[existingTeams.length % TEAM_COLORS.length] ?? "#2563eb";

    return await ctx.db.insert("teams", {
      competitionId: args.competitionId,
      groupId: competition.groupId,
      name,
      color,
    });
  },
});

export const assignMember = mutation({
  args: {
    competitionId: v.id("competitions"),
    teamId: v.id("teams"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const competition = await ctx.db.get(args.competitionId);
    if (!competition) {
      throw new Error("Competition not found");
    }

    const user = await getOrCreateCurrentUser(ctx);
    await requireGroupAdmin(ctx, competition.groupId, user._id);

    if (competition.status !== "draft" && competition.status !== "active") {
      throw new Error("Cannot change teams after a competition ends");
    }

    const team = await ctx.db.get(args.teamId);
    if (!team || team.competitionId !== args.competitionId) {
      throw new Error("Team not found in this competition");
    }

    const existing = await ctx.db
      .query("teamMembers")
      .withIndex("by_competition_and_user", (q) =>
        q.eq("competitionId", args.competitionId).eq("userId", args.userId),
      )
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, { teamId: args.teamId });
      return existing._id;
    }

    return await ctx.db.insert("teamMembers", {
      competitionId: args.competitionId,
      teamId: args.teamId,
      userId: args.userId,
      groupId: competition.groupId,
    });
  },
});

export const listForCompetition = query({
  args: { competitionId: v.id("competitions") },
  handler: async (ctx, args) => {
    const competition = await ctx.db.get(args.competitionId);
    if (!competition) {
      throw new Error("Competition not found");
    }

    const teams = await ctx.db
      .query("teams")
      .withIndex("by_competition", (q) =>
        q.eq("competitionId", args.competitionId),
      )
      .collect();

    const teamMembers = await ctx.db
      .query("teamMembers")
      .withIndex("by_competition", (q) =>
        q.eq("competitionId", args.competitionId),
      )
      .collect();

    const membersByTeam = new Map<
      string,
      Array<{ userId: string; name: string; email: string }>
    >();

    for (const member of teamMembers) {
      const memberUser = await ctx.db.get(member.userId);
      const list = membersByTeam.get(member.teamId) ?? [];
      list.push({
        userId: member.userId,
        name: memberUser?.name ?? "Unknown",
        email: memberUser?.email ?? "",
      });
      membersByTeam.set(member.teamId, list);
    }

    return teams.map((team) => ({
      ...team,
      members: membersByTeam.get(team._id) ?? [],
    }));
  },
});

export const getMyTeam = query({
  args: { competitionId: v.id("competitions") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    const membership = await ctx.db
      .query("teamMembers")
      .withIndex("by_competition_and_user", (q) =>
        q.eq("competitionId", args.competitionId).eq("userId", user._id),
      )
      .unique();

    if (!membership) {
      return null;
    }

    const team = await ctx.db.get(membership.teamId);
    return team;
  },
});
