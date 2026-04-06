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
    const reviews = await prisma.performanceReview.findMany({
      where: access.isAdmin ? { workspaceGroupId: workspaceId } : { workspaceGroupId: workspaceId, employeeId: BigInt(userId) },
      include: {
        employee: { select: { username: true, displayName: true } },
        reviewer: { select: { username: true, displayName: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return res.status(200).json({ success: true, reviews });
  }

  if (req.method === "POST") {
    if (!access.isAdmin) {
      return res.status(403).json({ success: false, error: "Admin access required" });
    }

    const { employeeId, rating, summary, goals } = req.body || {};
    if (!employeeId || !rating || !summary) {
      return res.status(400).json({ success: false, error: "employeeId, rating and summary are required" });
    }

    const created = await prisma.performanceReview.create({
      data: {
        workspaceGroupId: workspaceId,
        employeeId: BigInt(employeeId),
        reviewerId: BigInt(userId),
        rating: Math.max(1, Math.min(5, Number(rating))),
        summary,
        goals: typeof goals === "string" ? goals : undefined,
      },
    });

    return res.status(200).json({ success: true, review: created });
  }

  return res.status(405).json({ success: false, error: "Method not allowed" });
}
