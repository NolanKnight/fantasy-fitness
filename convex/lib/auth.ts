import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";

async function findUserByIdentity(
  ctx: QueryCtx | MutationCtx,
  tokenIdentifier: string,
): Promise<Doc<"users"> | null> {
  return await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", tokenIdentifier))
    .unique();
}

export async function getCurrentUser(
  ctx: QueryCtx | MutationCtx,
): Promise<Doc<"users">> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error("Not authenticated");
  }

  const user = await findUserByIdentity(ctx, identity.tokenIdentifier);
  if (!user) {
    throw new Error("User not found — try refreshing the page");
  }

  return user;
}

export async function getOrCreateCurrentUser(
  ctx: MutationCtx,
): Promise<Doc<"users">> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error("Not authenticated");
  }

  const existing = await findUserByIdentity(ctx, identity.tokenIdentifier);
  if (existing) {
    return existing;
  }

  const userId = await ctx.db.insert("users", {
    tokenIdentifier: identity.tokenIdentifier,
    name: identity.name ?? "Athlete",
    email: identity.email ?? "",
  });

  const user = await ctx.db.get(userId);
  if (!user) {
    throw new Error("Failed to create user profile");
  }

  return user;
}

export async function getOptionalUser(
  ctx: QueryCtx | MutationCtx,
): Promise<Doc<"users"> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    return null;
  }

  return await findUserByIdentity(ctx, identity.tokenIdentifier);
}

export async function requireGroupMember(
  ctx: QueryCtx | MutationCtx,
  groupId: Id<"groups">,
  userId: Id<"users">,
): Promise<Doc<"groupMembers">> {
  const membership = await ctx.db
    .query("groupMembers")
    .withIndex("by_group_and_user", (q) =>
      q.eq("groupId", groupId).eq("userId", userId),
    )
    .unique();

  if (!membership) {
    throw new Error("You are not a member of this group");
  }

  return membership;
}

export async function requireGroupAdmin(
  ctx: QueryCtx | MutationCtx,
  groupId: Id<"groups">,
  userId: Id<"users">,
): Promise<Doc<"groupMembers">> {
  const membership = await requireGroupMember(ctx, groupId, userId);
  if (membership.role === "member") {
    throw new Error("Admin access required");
  }
  return membership;
}

export function generateInviteCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

export const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function competitionDurationMs(days: number): number {
  return days * MS_PER_DAY;
}
