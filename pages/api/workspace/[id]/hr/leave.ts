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
    const requests = await prisma.leaveRequest.findMany({
      where: access.isAdmin ? { workspaceGroupId: workspaceId } : { workspaceGroupId: workspaceId, userId: BigInt(userId) },
      include: {
        user: {
          select: { username: true, displayName: true },
        },
        reviewedBy: {
          select: { username: true, displayName: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return res.status(200).json({ success: true, requests });
  }

  if (req.method === "POST") {
    const { leaveType, startDate, endDate, reason } = req.body || {};
    if (!leaveType || !startDate || !endDate) {
      return res.status(400).json({ success: false, error: "leaveType, startDate and endDate are required" });
    }

    const created = await prisma.leaveRequest.create({
      data: {
        workspaceGroupId: workspaceId,
        userId: BigInt(userId),
        leaveType,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        reason: typeof reason === "string" ? reason : undefined,
      },
    });

    return res.status(200).json({ success: true, request: created });
  }

  if (req.method === "PATCH") {
    if (!access.isAdmin) {
      return res.status(403).json({ success: false, error: "Admin access required" });
    }

    const { id, status, reviewNote } = req.body || {};
    if (!id || !status || !["APPROVED", "REJECTED", "CANCELLED"].includes(status)) {
      return res.status(400).json({ success: false, error: "Invalid leave request update" });
    }

    const updated = await prisma.leaveRequest.update({
      where: { id },
      data: {
        status,
        reviewedById: BigInt(userId),
        reviewedAt: new Date(),
        reviewNote: typeof reviewNote === "string" ? reviewNote : undefined,
      },
    });

    return res.status(200).json({ success: true, request: updated });
  }

  return res.status(405).json({ success: false, error: "Method not allowed" });
}
