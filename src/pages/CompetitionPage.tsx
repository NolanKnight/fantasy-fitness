import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { Badge, Button, Card, EmptyState, Input, Select } from "../components/ui";
import type {
  ActivityEntry,
  Competition,
  ExerciseType,
  GroupDetail,
  LeaderboardTeam,
  PointEntry,
  Team,
  TeamInfo,
} from "../types/models";

export function CompetitionPage() {
  const { groupId, competitionId } = useParams<{
    groupId: string;
    competitionId: string;
  }>();
  const typedGroupId = groupId as Id<"groups">;
  const typedCompetitionId = competitionId as Id<"competitions">;

  const group = useQuery(api.groups.get, { groupId: typedGroupId }) as
    | GroupDetail
    | undefined;
  const competition = useQuery(api.competitions.get, {
    competitionId: typedCompetitionId,
  }) as Competition | undefined;
  const teams = useQuery(api.teams.listForCompetition, {
    competitionId: typedCompetitionId,
  }) as Team[] | undefined;
  const leaderboard = useQuery(api.leaderboard.forCompetition, {
    competitionId: typedCompetitionId,
  }) as LeaderboardTeam[] | undefined;
  const exercises = useQuery(api.exerciseTypes.listForGroup, {
    groupId: typedGroupId,
  }) as ExerciseType[] | undefined;
  const myEntries = useQuery(api.pointEntries.listMineForCompetition, {
    competitionId: typedCompetitionId,
  }) as PointEntry[] | undefined;
  const recentActivity = useQuery(api.pointEntries.listForCompetition, {
    competitionId: typedCompetitionId,
    limit: 20,
  }) as ActivityEntry[] | undefined;
  const myTeam = useQuery(api.teams.getMyTeam, {
    competitionId: typedCompetitionId,
  }) as TeamInfo | null | undefined;

  const createTeam = useMutation(api.teams.create);
  const assignMember = useMutation(api.teams.assignMember);
  const startCompetition = useMutation(api.competitions.start);
  const completeCompetition = useMutation(api.competitions.complete);
  const logPoints = useMutation(api.pointEntries.log);

  const [teamName, setTeamName] = useState("");
  const [selectedExercise, setSelectedExercise] = useState("");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const isAdmin = group?.role === "owner" || group?.role === "admin";
  const isActive = competition?.status === "active";
  const isDraft = competition?.status === "draft";

  async function handleCreateTeam(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await createTeam({
        competitionId: typedCompetitionId,
        name: teamName,
      });
      setTeamName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create team");
    }
  }

  async function handleLogPoints(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await logPoints({
        competitionId: typedCompetitionId,
        exerciseTypeId: selectedExercise as Id<"exerciseTypes">,
        quantity: Number(quantity),
        note: note || undefined,
      });
      setQuantity("");
      setNote("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to log points");
    }
  }

  if (competition === undefined || group === undefined) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-8">
        <p className="text-slate-400">Loading competition…</p>
      </main>
    );
  }

  const activeExercises =
    exercises?.filter((exercise) => exercise.isActive) ?? [];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <Link
        to={`/groups/${groupId}`}
        className="text-sm text-brand-500 hover:text-brand-100"
      >
        ← Back to {group.name}
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">{competition.name}</h1>
          <p className="mt-1 text-sm text-slate-400">
            {new Date(competition.startDate).toLocaleDateString()} –{" "}
            {new Date(competition.endDate).toLocaleDateString()}
          </p>
          {myTeam && (
            <p className="mt-2 text-sm">
              Your team:{" "}
              <Badge color={myTeam.color}>{myTeam.name}</Badge>
            </p>
          )}
        </div>
        <Badge
          color={
            competition.status === "active"
              ? "#059669"
              : competition.status === "completed"
                ? "#64748b"
                : "#ca8a04"
          }
        >
          {competition.status}
        </Badge>
      </div>

      {error && (
        <p className="mt-4 rounded-lg border border-red-800 bg-red-950/50 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      )}

      {isAdmin && isDraft && (
        <div className="mt-6 flex flex-wrap gap-3">
          <Button
            onClick={() => {
              void startCompetition({ competitionId: typedCompetitionId }).catch(
                (err: unknown) => {
                  setError(
                    err instanceof Error
                      ? err.message
                      : "Failed to start competition",
                  );
                },
              );
            }}
          >
            Start competition
          </Button>
        </div>
      )}

      {isAdmin && isActive && (
        <div className="mt-6">
          <Button
            variant="danger"
            onClick={() => {
              void completeCompetition({
                competitionId: typedCompetitionId,
              }).catch((err: unknown) => {
                setError(
                  err instanceof Error
                    ? err.message
                    : "Failed to complete competition",
                );
              });
            }}
          >
            End competition & reset scores
          </Button>
          <p className="mt-2 text-xs text-slate-500">
            Ending marks this competition complete. Start a new one for a fresh
            scoreboard — past entries stay in history.
          </p>
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card title="Leaderboard">
          {leaderboard === undefined ? (
            <p className="text-slate-400">Loading…</p>
          ) : leaderboard.length === 0 ? (
            <EmptyState message="No teams yet. Admins can create teams below." />
          ) : (
            <ol className="space-y-4">
              {leaderboard.map((team, index) => (
                <li
                  key={team.teamId}
                  className="rounded-xl border border-slate-800 p-4"
                  style={{ borderLeftColor: team.color, borderLeftWidth: 4 }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl font-bold text-slate-500">
                        #{index + 1}
                      </span>
                      <div>
                        <p className="font-semibold text-white">{team.name}</p>
                        <p className="text-sm text-brand-500">
                          {team.totalPoints} pts
                        </p>
                      </div>
                    </div>
                  </div>
                  <ul className="mt-3 space-y-1 border-t border-slate-800 pt-3">
                    {team.members.map((member) => (
                      <li
                        key={member.userId}
                        className="flex justify-between text-sm text-slate-400"
                      >
                        <span>{member.name}</span>
                        <span>{member.points} pts</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <div className="space-y-6">
          {isActive && myTeam && (
            <Card title="Log your workout">
              <form onSubmit={(e) => void handleLogPoints(e)} className="space-y-3">
                <Select
                  value={selectedExercise}
                  onChange={(e) => {
                    setSelectedExercise(e.target.value);
                  }}
                  required
                >
                  <option value="">Select exercise</option>
                  {activeExercises.map((exercise) => (
                    <option key={exercise._id} value={exercise._id}>
                      {exercise.name} ({exercise.pointsPerUnit} pts/
                      {exercise.unitLabel})
                    </option>
                  ))}
                </Select>
                <Input
                  type="number"
                  min="0.1"
                  step="0.1"
                  placeholder="Amount"
                  value={quantity}
                  onChange={(e) => {
                    setQuantity(e.target.value);
                  }}
                  required
                />
                <Input
                  placeholder="Optional note"
                  value={note}
                  onChange={(e) => {
                    setNote(e.target.value);
                  }}
                />
                <Button type="submit">Log points</Button>
              </form>
            </Card>
          )}

          <Card title="Your entries">
            {myEntries === undefined ? (
              <p className="text-slate-400">Loading…</p>
            ) : myEntries.length === 0 ? (
              <EmptyState message="No entries logged yet." />
            ) : (
              <ul className="max-h-64 space-y-2 overflow-y-auto">
                {myEntries.map((entry) => (
                  <li
                    key={entry._id}
                    className="flex justify-between rounded-lg bg-slate-950/60 px-3 py-2 text-sm"
                  >
                    <span className="text-slate-300">
                      {entry.exerciseName} × {entry.quantity}
                    </span>
                    <span className="font-medium text-brand-500">
                      +{entry.points}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Teams">
          {teams === undefined ? (
            <p className="text-slate-400">Loading…</p>
          ) : teams.length === 0 ? (
            <EmptyState message="No teams yet." />
          ) : (
            <ul className="space-y-4">
              {teams.map((team) => (
                <li
                  key={team._id}
                  className="rounded-xl border border-slate-800 p-4"
                  style={{ borderLeftColor: team.color, borderLeftWidth: 4 }}
                >
                  <p className="font-semibold text-white">{team.name}</p>
                  <ul className="mt-2 space-y-1">
                    {team.members.map((member) => (
                      <li key={member.userId} className="text-sm text-slate-400">
                        {member.name}
                      </li>
                    ))}
                  </ul>
                  {isAdmin && (isDraft || isActive) && (
                    <div className="mt-3 border-t border-slate-800 pt-3">
                      <Select
                        defaultValue=""
                        onChange={(e) => {
                          const userId = e.target.value as Id<"users">;
                          if (!userId) return;
                          void assignMember({
                            competitionId: typedCompetitionId,
                            teamId: team._id,
                            userId,
                          }).catch((err: unknown) => {
                            setError(
                              err instanceof Error
                                ? err.message
                                : "Failed to assign member",
                            );
                          });
                          e.target.value = "";
                        }}
                      >
                        <option value="">Assign member…</option>
                        {group.members
                          .filter(
                            (member) =>
                              !team.members.some(
                                (m) => m.userId === member.userId,
                              ),
                          )
                          .map((member) => (
                            <option key={member.userId} value={member.userId}>
                              {member.user?.name ?? "Unknown"}
                            </option>
                          ))}
                      </Select>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          {isAdmin && isDraft && (
            <form
              onSubmit={(e) => void handleCreateTeam(e)}
              className="mt-4 flex gap-2 border-t border-slate-800 pt-4"
            >
              <Input
                placeholder="Team name"
                value={teamName}
                onChange={(e) => {
                  setTeamName(e.target.value);
                }}
                required
              />
              <Button type="submit">Add team</Button>
            </form>
          )}
        </Card>

        <Card title="Recent activity">
          {recentActivity === undefined ? (
            <p className="text-slate-400">Loading…</p>
          ) : recentActivity.length === 0 ? (
            <EmptyState message="No activity yet." />
          ) : (
            <ul className="max-h-96 space-y-2 overflow-y-auto">
              {recentActivity.map((entry) => (
                <li
                  key={entry._id}
                  className="rounded-lg bg-slate-950/60 px-3 py-2 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-white">{entry.athleteName}</span>
                    <span className="font-medium text-brand-500">
                      +{entry.points}
                    </span>
                  </div>
                  <p className="text-slate-500">
                    {entry.exerciseName} × {entry.quantity} ·{" "}
                    <span style={{ color: entry.teamColor }}>
                      {entry.teamName}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </main>
  );
}
