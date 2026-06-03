import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { Badge, Button, Card, EmptyState, Input, Select } from "../components/ui";
import type {
  Competition,
  ExerciseType,
  GroupDetail,
} from "../types/models";

export function GroupPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const typedGroupId = groupId as Id<"groups">;

  const group = useQuery(api.groups.get, { groupId: typedGroupId }) as
    | GroupDetail
    | undefined;
  const competitions = useQuery(api.competitions.listForGroup, {
    groupId: typedGroupId,
  }) as Competition[] | undefined;
  const activeCompetition = useQuery(api.competitions.getActiveForGroup, {
    groupId: typedGroupId,
  }) as Competition | null | undefined;
  const exercises = useQuery(api.exerciseTypes.listForGroup, {
    groupId: typedGroupId,
  }) as ExerciseType[] | undefined;

  const createCompetition = useMutation(api.competitions.create);
  const createExercise = useMutation(api.exerciseTypes.create);
  const updateExercise = useMutation(api.exerciseTypes.update);

  const [compName, setCompName] = useState("");
  const [durationDays, setDurationDays] = useState("30");
  const [exerciseName, setExerciseName] = useState("");
  const [unit, setUnit] = useState<"minute" | "rep" | "mile" | "custom">(
    "minute",
  );
  const [unitLabel, setUnitLabel] = useState("minute");
  const [pointsPerUnit, setPointsPerUnit] = useState("1");
  const [error, setError] = useState<string | null>(null);

  const isAdmin = group?.role === "owner" || group?.role === "admin";

  async function handleCreateCompetition(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const id = await createCompetition({
        groupId: typedGroupId,
        name: compName,
        durationDays: Number(durationDays),
      });
      setCompName("");
      window.location.href = `/groups/${groupId}/competitions/${id}`;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create competition");
    }
  }

  async function handleCreateExercise(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await createExercise({
        groupId: typedGroupId,
        name: exerciseName,
        unit,
        unitLabel: unitLabel || unit,
        pointsPerUnit: Number(pointsPerUnit),
      });
      setExerciseName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create exercise");
    }
  }

  if (group === undefined) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-8">
        <p className="text-slate-400">Loading group…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <Link to="/" className="text-sm text-brand-500 hover:text-brand-100">
        ← Back to groups
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">{group.name}</h1>
          <p className="mt-1 text-slate-400">
            Invite code:{" "}
            <span className="font-mono text-brand-500">{group.inviteCode}</span>
          </p>
        </div>
        {activeCompetition && (
          <Link
            to={`/groups/${groupId}/competitions/${activeCompetition._id}`}
            className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-500"
          >
            View active competition →
          </Link>
        )}
      </div>

      {error && (
        <p className="mt-4 rounded-lg border border-red-800 bg-red-950/50 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card title="Members">
          <ul className="space-y-2">
            {group.members.map((member) => (
              <li
                key={member._id}
                className="flex items-center justify-between rounded-lg bg-slate-950/60 px-3 py-2"
              >
                <span className="text-sm text-white">
                  {member.user?.name ?? "Unknown"}
                </span>
                <Badge>{member.role}</Badge>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Competitions">
          {competitions === undefined ? (
            <p className="text-slate-400">Loading…</p>
          ) : competitions.length === 0 ? (
            <EmptyState message="No competitions yet." />
          ) : (
            <ul className="space-y-2">
              {competitions.map((comp) => (
                <li key={comp._id}>
                  <Link
                    to={`/groups/${groupId}/competitions/${comp._id}`}
                    className="flex items-center justify-between rounded-lg border border-slate-800 px-3 py-3 transition hover:border-brand-600"
                  >
                    <div>
                      <p className="font-medium text-white">{comp.name}</p>
                      <p className="text-xs text-slate-500">
                        {new Date(comp.startDate).toLocaleDateString()} –{" "}
                        {new Date(comp.endDate).toLocaleDateString()}
                      </p>
                    </div>
                    <Badge
                      color={
                        comp.status === "active"
                          ? "#059669"
                          : comp.status === "completed"
                            ? "#64748b"
                            : "#ca8a04"
                      }
                    >
                      {comp.status}
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {isAdmin && (
            <form
              onSubmit={(e) => void handleCreateCompetition(e)}
              className="mt-4 space-y-3 border-t border-slate-800 pt-4"
            >
              <p className="text-sm font-medium text-slate-300">
                New competition
              </p>
              <Input
                placeholder="Spring Sprint"
                value={compName}
                onChange={(e) => {
                  setCompName(e.target.value);
                }}
                required
              />
              <Select
                value={durationDays}
                onChange={(e) => {
                  setDurationDays(e.target.value);
                }}
              >
                <option value="7">1 week</option>
                <option value="14">2 weeks</option>
                <option value="30">1 month</option>
                <option value="90">3 months</option>
                <option value="180">6 months</option>
                <option value="365">1 year</option>
              </Select>
              <Button type="submit">Create competition</Button>
            </form>
          )}
        </Card>
      </div>

      <div className="mt-6">
        <Card title="Exercise scoring rules">
          {exercises === undefined ? (
            <p className="text-slate-400">Loading…</p>
          ) : exercises.length === 0 ? (
            <EmptyState message="No exercises configured." />
          ) : (
            <ul className="space-y-2">
              {exercises.map((exercise) => (
                <li
                  key={exercise._id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-950/60 px-3 py-2"
                >
                  <div>
                    <p className="font-medium text-white">{exercise.name}</p>
                    <p className="text-xs text-slate-500">
                      {exercise.pointsPerUnit} pts / {exercise.unitLabel}
                    </p>
                  </div>
                  {isAdmin && (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        void updateExercise({
                          exerciseTypeId: exercise._id,
                          isActive: !exercise.isActive,
                        });
                      }}
                    >
                      {exercise.isActive ? "Disable" : "Enable"}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}

          {isAdmin && (
            <form
              onSubmit={(e) => void handleCreateExercise(e)}
              className="mt-4 grid gap-3 border-t border-slate-800 pt-4 sm:grid-cols-2"
            >
              <Input
                placeholder="Exercise name"
                value={exerciseName}
                onChange={(e) => {
                  setExerciseName(e.target.value);
                }}
                required
              />
              <Select
                value={unit}
                onChange={(e) => {
                  const next = e.target.value as typeof unit;
                  setUnit(next);
                  setUnitLabel(next);
                }}
              >
                <option value="minute">Minutes</option>
                <option value="rep">Reps</option>
                <option value="mile">Miles</option>
                <option value="custom">Custom unit</option>
              </Select>
              <Input
                placeholder="Unit label"
                value={unitLabel}
                onChange={(e) => {
                  setUnitLabel(e.target.value);
                }}
              />
              <Input
                type="number"
                min="0.1"
                step="0.1"
                placeholder="Points per unit"
                value={pointsPerUnit}
                onChange={(e) => {
                  setPointsPerUnit(e.target.value);
                }}
                required
              />
              <div className="sm:col-span-2">
                <Button type="submit">Add exercise type</Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </main>
  );
}
