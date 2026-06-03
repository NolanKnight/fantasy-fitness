import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { exerciseUnit } from "./schema";
import {
  getCurrentUser,
  getOrCreateCurrentUser,
  requireGroupAdmin,
  requireGroupMember,
} from "./lib/auth";

export const listForGroup = query({
  args: { groupId: v.id("groups") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    await requireGroupMember(ctx, args.groupId, user._id);

    return await ctx.db
      .query("exerciseTypes")
      .withIndex("by_group", (q) => q.eq("groupId", args.groupId))
      .collect();
  },
});

export const create = mutation({
  args: {
    groupId: v.id("groups"),
    name: v.string(),
    unit: exerciseUnit,
    unitLabel: v.string(),
    pointsPerUnit: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await getOrCreateCurrentUser(ctx);
    await requireGroupAdmin(ctx, args.groupId, user._id);

    const name = args.name.trim();
    if (name.length < 2) {
      throw new Error("Exercise name must be at least 2 characters");
    }

    if (args.pointsPerUnit <= 0) {
      throw new Error("Points per unit must be greater than zero");
    }

    return await ctx.db.insert("exerciseTypes", {
      groupId: args.groupId,
      name,
      unit: args.unit,
      unitLabel: args.unitLabel.trim() || args.unit,
      pointsPerUnit: args.pointsPerUnit,
      isActive: true,
      createdAt: Date.now(),
    });
  },
});

export const update = mutation({
  args: {
    exerciseTypeId: v.id("exerciseTypes"),
    name: v.optional(v.string()),
    unit: v.optional(exerciseUnit),
    unitLabel: v.optional(v.string()),
    pointsPerUnit: v.optional(v.number()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const exercise = await ctx.db.get(args.exerciseTypeId);
    if (!exercise) {
      throw new Error("Exercise type not found");
    }

    const user = await getOrCreateCurrentUser(ctx);
    await requireGroupAdmin(ctx, exercise.groupId, user._id);

    const updates: {
      name?: string;
      unit?: "minute" | "rep" | "mile" | "custom";
      unitLabel?: string;
      pointsPerUnit?: number;
      isActive?: boolean;
    } = {};

    if (args.name !== undefined) {
      const name = args.name.trim();
      if (name.length < 2) {
        throw new Error("Exercise name must be at least 2 characters");
      }
      updates.name = name;
    }

    if (args.unit !== undefined) {
      updates.unit = args.unit;
    }

    if (args.unitLabel !== undefined) {
      updates.unitLabel = args.unitLabel.trim();
    }

    if (args.pointsPerUnit !== undefined) {
      if (args.pointsPerUnit <= 0) {
        throw new Error("Points per unit must be greater than zero");
      }
      updates.pointsPerUnit = args.pointsPerUnit;
    }

    if (args.isActive !== undefined) {
      updates.isActive = args.isActive;
    }

    await ctx.db.patch(args.exerciseTypeId, updates);
  },
});
