/**
 * /api/schedule — thin route handlers.
 * GET ?wallet=… → list scheduled jobs. POST → create one.
 */
import { listScheduledJobs, createScheduledJob } from "@/lib/queries";

export async function GET(request: Request) {
  const wallet = new URL(request.url).searchParams.get("wallet");
  if (!wallet) {
    return Response.json({ error: "Missing ?wallet= address." }, { status: 400 });
  }
  try {
    const jobs = await listScheduledJobs(wallet);
    return Response.json({ jobs });
  } catch (error) {
    return Response.json(
      { error: `Could not list jobs: ${(error as Error).message}` },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      walletAddress?: unknown;
      action?: unknown;
      runAt?: unknown;
    };
    const walletAddress =
      typeof body.walletAddress === "string" ? body.walletAddress : "";
    const action = typeof body.action === "string" ? body.action.trim() : "";
    const runAt = typeof body.runAt === "string" ? body.runAt : "";
    if (!walletAddress || !action || !runAt || Number.isNaN(Date.parse(runAt))) {
      return Response.json(
        { error: "walletAddress, action and a valid runAt are required." },
        { status: 400 }
      );
    }
    const job = await createScheduledJob({
      walletAddress,
      action,
      runAt: new Date(runAt).toISOString(),
    });
    return Response.json({ job });
  } catch (error) {
    return Response.json(
      { error: `Schedule failed: ${(error as Error).message}` },
      { status: 500 }
    );
  }
}
