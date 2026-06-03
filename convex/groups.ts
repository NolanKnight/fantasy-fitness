import { v } from "convex/values";
import type { MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import {
  generateInviteCode,
  getCurrentUser,
  getOrCreateCurrentUser,
  requireGroupAdmin,
  requireGroupMember,
} from "./lib/auth";

async function seedDefaultExercises(
  ctx: MutationCtx,
  groupId: Id<"groups">,
): Promise<void> {
  const defaults = [
    {
      name: "Cardio",
      unit: "minute" as const,
      unitLabel: "minute",
      pointsPerUnit: 1,
    },
    {
      name: "Push-ups",
      unit: "rep" as const,
      unitLabel: "rep",
      pointsPerUnit: 2,
    },
    {
      name: "Running",
      unit: "mile" as const,
      unitLabel: "mile",
      pointsPerUnit: 10,
    },
  ];

  for (const exercise of defaults) {
    await ctx.db.insert("exerciseTypes", {
      groupId,
      ...exercise,
      isActive: true,
      createdAt: Date.now(),
    });
  }
}

export const create = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const user = await getOrCreateCurrentUser(ctx);
    const name = args.name.trim();
    if (name.length < 2) {
      throw new Error("Group name must be at least 2 characters");
    }

    let inviteCode = generateInviteCode();
    while (
      await ctx.db
        .query("groups")
        .withIndex("by_invite_code", (q) => q.eq("inviteCode", inviteCode))
        .unique()
    ) {
      inviteCode = generateInviteCode();
    }

    const groupId = await ctx.db.insert("groups", {
      name,
      ownerId: user._id,
      inviteCode,
      createdAt: Date.now(),
    });

    await ctx.db.insert("groupMembers", {
      groupId,
      userId: user._id,
      role: "owner",
      joinedAt: Date.now(),
    });

    await seedDefaultExercises(ctx, groupId);

    return groupId;
  },
});

export const join = mutation({
  args: { inviteCode: v.string() },
  handler: async (ctx, args) => {
    const user = await getOrCreateCurrentUser(ctx);
    const inviteCode = args.inviteCode.trim().toUpperCase();

    const group = await ctx.db
      .query("groups")
      .withIndex("by_invite_code", (q) => q.eq("inviteCode", inviteCode))
      .unique();

    if (!group) {
      throw new Error("Invalid invite code");
    }

    const existing = await ctx.db
      .query("groupMembers")
      .withIndex("by_group_and_user", (q) =>
        q.eq("groupId", group._id).eq("userId", user._id),
      )
      .unique();

    if (existing) {
      return group._id;
    }

    await ctx.db.insert("groupMembers", {
      groupId: group._id,
      userId: user._id,
      role: "member",
      joinedAt: Date.now(),
    });

    return group._id;
  },
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    const memberships = await ctx.db
      .query("groupMembers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    const groups = await Promise.all(
      memberships.map(async (membership) => {
        const group = await ctx.db.get(membership.groupId);
        if (!group) {
          return null;
        }
        return {
          ...group,
          role: membership.role,
        };
      }),
    );

    return groups.filter((g) => g !== null);
  },
});

export const get = query({
  args: { groupId: v.id("groups") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    const membership = await requireGroupMember(ctx, args.groupId, user._id);
    const group = await ctx.db.get(args.groupId);
    if (!group) {
      throw new Error("Group not found");
    }

    const members = await ctx.db
      .query("groupMembers")
      .withIndex("by_group", (q) => q.eq("groupId", args.groupId))
      .collect();

    const membersWithUsers = await Promise.all(
      members.map(async (member) => {
        const memberUser = await ctx.db.get(member.userId);
        return {
          ...member,
          user: memberUser,
        };
      }),
    );

    return {
      ...group,
      role: membership.role,
      members: membersWithUsers,
    };
  },
});

export const updateName = mutation({
  args: {
    groupId: v.id("groups"),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getOrCreateCurrentUser(ctx);
    await requireGroupAdmin(ctx, args.groupId, user._id);
    const name = args.name.trim();
    if (name.length < 2) {
      throw new Error("Group name must be at least 2 characters");
    }
    await ctx.db.patch(args.groupId, { name });
  },
});
