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
    const cases = await prisma.hRCase.findMany({
      where: access.isAdmin
        ? { workspaceGroupId: workspaceId }
        : { workspaceGroupId: workspaceId, OR: [{ subjectUserId: BigInt(userId) }, { raisedById: BigInt(userId) }] },
      include: {
        subjectUser: { select: { username: true, displayName: true } },
        raisedBy: { select: { username: true, displayName: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return res.status(200).json({ success: true, cases });
  }

  if (req.method === "POST") {
    if (!access.isAdmin) {
      return res.status(403).json({ success: false, error: "Admin access required" });
    }

    const { subjectUserId, category, title, details, severity } = req.body || {};
    if (!subjectUserId || !category || !title || !details) {
      return res.status(400).json({ success: false, error: "subjectUserId, category, title and details are required" });
    }

    const created = await prisma.hRCase.create({
      data: {
        workspaceGroupId: workspaceId,
        subjectUserId: BigInt(subjectUserId),
        raisedById: BigInt(userId),
        category,
        title,
        details,
        severity: Number.isFinite(Number(severity)) ? Math.max(1, Math.min(5, Number(severity))) : 2,
      },
    });

    return res.status(200).json({ success: true, case: created });
  }

  if (req.method === "PATCH") {
    if (!access.isAdmin) {
      return res.status(403).json({ success: false, error: "Admin access required" });
    }

    const { id, status, resolution } = req.body || {};
    if (!id || !status) {
      return res.status(400).json({ success: false, error: "id and status are required" });
    }

    const updated = await prisma.hRCase.update({
      where: { id },
      data: {
        status,
        resolution: typeof resolution === "string" ? resolution : undefined,
        closedAt: status === "CLOSED" ? new Date() : undefined,
      },
    });

    return res.status(200).json({ success: true, case: updated });
  }

  return res.status(405).json({ success: false, error: "Method not allowed" });
}
