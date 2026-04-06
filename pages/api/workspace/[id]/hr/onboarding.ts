import type { NextApiRequest, NextApiResponse } from "next";
import { withSessionRoute } from "@/lib/withSession";
import prisma from "@/utils/database";
import { ensureWorkspaceMembership } from "@/utils/hrWorkspaceAccess";

export default withSessionRoute(handler);

export async function handler(req: NextApiRequest, res: NextApiResponse) {
  const workspaceId = Number(req.query.id);
  const userId = Number(req.session.userid);

  if (!workspaceId || Number.isNaN(workspaceId)) {
    return res.status(400).json({ success: false, error: "Invalid workspace id" });
  }
  if (!userId) {
    return res.status(401).json({ success: false, error: "Not authenticated" });
  }

  const access = await ensureWorkspaceMembership(userId, workspaceId);
  if (!access.allowed) {
    return res.status(403).json({ success: false, error: "Forbidden" });
  }

  if (req.method === "GET") {
    const tasks = await prisma.onboardingTask.findMany({
      where: { workspaceGroupId: workspaceId },
      include: {
        assignments: {
          where: { userId: BigInt(userId) },
        },
      },
      orderBy: { order: "asc" },
    });

    return res.status(200).json({ success: true, tasks });
  }

  if (req.method === "POST") {
    const { taskId, status } = req.body || {};
    if (!taskId || !status) {
      return res.status(400).json({ success: false, error: "taskId and status are required" });
    }

    const assignment = await prisma.onboardingAssignment.upsert({
      where: {
        taskId_userId: {
          taskId,
          userId: BigInt(userId),
        },
      },
      update: {
        status,
        completedAt: status === "COMPLETE" ? new Date() : null,
      },
      create: {
        taskId,
        userId: BigInt(userId),
        status,
        completedAt: status === "COMPLETE" ? new Date() : null,
      },
    });

    return res.status(200).json({ success: true, assignment });
  }

  return res.status(405).json({ success: false, error: "Method not allowed" });
}
