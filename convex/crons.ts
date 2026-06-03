import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.interval(
  "complete-expired-competitions",
  { hours: 1 },
  internal.competitions.completeExpired,
);

export default crons;
