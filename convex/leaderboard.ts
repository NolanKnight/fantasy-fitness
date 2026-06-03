import { v } from "convex/values";
import { query } from "./_generated/server";
import { getCurrentUser, requireGroupMember } from "./lib/auth";

export const forCompetition = query({
  args: { competitionId: v.id("competitions") },
  handler: async (ctx, args) => {
    const competition = await ctx.db.get(args.competitionId);
    if (!competition) {
      throw new Error("Competition not found");
    }

    const user = await getCurrentUser(ctx);
    await requireGroupMember(ctx, competition.groupId, user._id);

    const teams = await ctx.db
      .query("teams")
      .withIndex("by_competition", (q) =>
        q.eq("competitionId", args.competitionId),
      )
      .collect();

    const entries = await ctx.db
      .query("pointEntries")
      .withIndex("by_competition", (q) =>
        q.eq("competitionId", args.competitionId),
      )
      .collect();

    const teamTotals = new Map<string, number>();
    const memberTotals = new Map<string, number>();

    for (const entry of entries) {
      teamTotals.set(
        entry.teamId,
        (teamTotals.get(entry.teamId) ?? 0) + entry.points,
      );
      memberTotals.set(
        entry.userId,
        (memberTotals.get(entry.userId) ?? 0) + entry.points,
      );
    }

    const teamMembers = await ctx.db
      .query("teamMembers")
      .withIndex("by_competition", (q) =>
        q.eq("competitionId", args.competitionId),
      )
      .collect();

    const leaderboard = await Promise.all(
      teams.map(async (team) => {
        const members = teamMembers.filter((m) => m.teamId === team._id);
        const memberScores = await Promise.all(
          members.map(async (member) => {
            const memberUser = await ctx.db.get(member.userId);
            return {
              userId: member.userId,
              name: memberUser?.name ?? "Unknown",
              points: memberTotals.get(member.userId) ?? 0,
            };
          }),
        );

        return {
          teamId: team._id,
          name: team.name,
          color: team.color,
          totalPoints: teamTotals.get(team._id) ?? 0,
          members: memberScores.sort((a, b) => b.points - a.points),
        };
      }),
    );

    return leaderboard.sort((a, b) => b.totalPoints - a.totalPoints);
  },
});
