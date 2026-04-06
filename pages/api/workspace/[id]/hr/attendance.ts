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
    const records = await prisma.attendanceRecord.findMany({
      where: { workspaceGroupId: workspaceId },
      include: {
        user: {
          select: { username: true, displayName: true, picture: true },
        },
      },
      orderBy: { clockInAt: "desc" },
      take: 100,
    });

    return res.status(200).json({ success: true, records });
  }

  if (req.method === "POST") {
    const { action } = req.body || {};
    if (action !== "clock-in" && action !== "clock-out") {
      return res.status(400).json({ success: false, error: "Invalid action" });
    }

    if (action === "clock-in") {
      const openRecord = await prisma.attendanceRecord.findFirst({
        where: {
          workspaceGroupId: workspaceId,
          userId: BigInt(userId),
          clockOutAt: null,
        },
      });

      if (openRecord) {
        return res.status(409).json({ success: false, error: "You are already clocked in" });
      }

      const record = await prisma.attendanceRecord.create({
        data: {
          workspaceGroupId: workspaceId,
          userId: BigInt(userId),
          clockInAt: new Date(),
        },
      });

      return res.status(200).json({ success: true, record });
    }

    const openRecord = await prisma.attendanceRecord.findFirst({
      where: {
        workspaceGroupId: workspaceId,
        userId: BigInt(userId),
        clockOutAt: null,
      },
      orderBy: { clockInAt: "desc" },
    });

    if (!openRecord) {
      return res.status(404).json({ success: false, error: "No active attendance session found" });
    }

    const clockOutAt = new Date();
    const minutesWorked = Math.max(1, Math.round((clockOutAt.getTime() - openRecord.clockInAt.getTime()) / 60000));

    const record = await prisma.attendanceRecord.update({
      where: { id: openRecord.id },
      data: {
        clockOutAt,
        minutesWorked,
      },
    });

    return res.status(200).json({ success: true, record });
  }

  return res.status(405).json({ success: false, error: "Method not allowed" });
}
