import { useAuth } from "@workos-inc/authkit-react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useEffect, useState, type ReactNode } from "react";
import { api } from "../../convex/_generated/api";

export function AuthGate({ children }: { children: ReactNode }) {
  const { user, isLoading: workosLoading, signIn, signOut } = useAuth();
  const {
    isLoading: convexLoading,
    isAuthenticated: convexAuthenticated,
  } = useConvexAuth();
  const storeUser = useMutation(api.users.store);
  const [syncError, setSyncError] = useState<string | null>(null);

  const identity = useQuery(api.users.debugIdentity);
  console.log(identity);
  
  useEffect(() => {
    // console.log("convexAuthenticated changed", convexAuthenticated);
  }, [convexAuthenticated]);
  
  useEffect(() => {
    // console.log("convexLoading changed", convexLoading);
  }, [convexLoading]);

  useEffect(() => {
    // console.log("useEffect");
    if (!user || !convexAuthenticated) {
      return;
    }

    void storeUser({})
      .then(() => {
        setSyncError(null);
      })
      .catch((err: unknown) => {
        setSyncError(
          err instanceof Error ? err.message : "Failed to sync user profile",
        );
      });
  }, [user, convexAuthenticated, storeUser]);

  // console.log("convexLoading", convexLoading);
  // console.log("convexAuthenticated", convexAuthenticated);

  if (workosLoading || (user && convexLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-slate-400">Loading…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-4">
        <div className="max-w-md text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-500">
            Fantasy Fitness
          </p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight text-white">
            Compete with your crew
          </h1>
          <p className="mt-3 text-slate-400">
            Create groups, split into teams, log custom exercise points, and
            climb the leaderboard until the competition resets.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            void signIn();
          }}
          className="rounded-xl bg-brand-600 px-6 py-3 font-semibold text-white transition hover:bg-brand-500"
        >
          Sign in to get started
        </button>
      </div>
    );
  }

  if (!convexAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-slate-300">
          Signed in with WorkOS, but Convex is not authenticated yet.
        </p>
        <p className="max-w-md text-sm text-slate-500">
          Set your WorkOS client ID on the Convex deployment, then restart{" "}
          <code className="font-mono text-brand-500">npx convex dev</code>:
        </p>
        <pre className="rounded-lg bg-slate-900 px-4 py-3 text-left text-xs text-slate-300">
          npx convex env set WORKOS_CLIENT_ID your_client_id
        </pre>
        {syncError && (
          <p className="text-sm text-red-300">{syncError}</p>
        )}
      </div>
    );
  }

  return (
    <>
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-brand-500">
              Fantasy Fitness
            </p>
            <p className="text-sm text-slate-300">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              void signOut();
            }}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Sign out
          </button>
        </div>
      </header>
      {syncError && (
        <p className="mx-auto max-w-6xl px-4 pt-4 text-sm text-amber-300">
          {syncError}
        </p>
      )}
      {children}
    </>
  );
}
