import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../convex/_generated/api";
import { Button, Card, EmptyState, Input } from "../components/ui";
import type { GroupSummary } from "../types/models";

export function HomePage() {
  const { isAuthenticated, isLoading: authLoading } = useConvexAuth();
  const groups = useQuery(
    api.groups.listMine,
    authLoading || !isAuthenticated ? "skip" : {},
  ) as GroupSummary[] | undefined;
  const createGroup = useMutation(api.groups.create);
  const joinGroup = useMutation(api.groups.join);

  const [groupName, setGroupName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await createGroup({ name: groupName });
      setGroupName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create group");
    } finally {
      setBusy(false);
    }
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await joinGroup({ inviteCode });
      setInviteCode("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join group");
    } finally {
      setBusy(false);
    }
  }

  const auth = useConvexAuth();

  console.log("auth", auth);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Your groups</h1>
        <p className="mt-2 text-slate-400">
          Create a league or join one with an invite code.
        </p>
      </div>

      {error && (
        <p className="mb-4 rounded-lg border border-red-800 bg-red-950/50 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Create a group">
          <form onSubmit={(e) => void handleCreate(e)} className="space-y-3">
            <Input
              placeholder="Office Warriors"
              value={groupName}
              onChange={(e) => {
                setGroupName(e.target.value);
              }}
              required
            />
            <Button type="submit" disabled={busy}>
              Create group
            </Button>
          </form>
        </Card>

        <Card title="Join with invite code">
          <form onSubmit={(e) => void handleJoin(e)} className="space-y-3">
            <Input
              placeholder="ABCD1234"
              value={inviteCode}
              onChange={(e) => {
                setInviteCode(e.target.value.toUpperCase());
              }}
              required
            />
            <Button type="submit" disabled={busy}>
              Join group
            </Button>
          </form>
        </Card>
      </div>

      <div className="mt-8">
        <Card title="Groups">
          {groups === undefined ? (
            <p className="text-slate-400">Loading groups…</p>
          ) : groups.length === 0 ? (
            <EmptyState message="No groups yet. Create one or join with an invite code." />
          ) : (
            <ul className="divide-y divide-slate-800">
              {groups.map((group) => (
                <li key={group._id}>
                  <Link
                    to={`/groups/${group._id}`}
                    className="flex items-center justify-between py-4 transition hover:bg-slate-800/40 px-2 -mx-2 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-white">{group.name}</p>
                      <p className="text-sm text-slate-400">
                        Invite code:{" "}
                        <span className="font-mono text-brand-500">
                          {group.inviteCode}
                        </span>
                      </p>
                    </div>
                    <span className="text-sm capitalize text-slate-500">
                      {group.role}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </main>
  );
}
