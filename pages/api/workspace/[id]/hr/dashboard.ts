import type { NextApiRequest, NextApiResponse } from "next";
import { withSessionRoute } from "@/lib/withSession";
import prisma from "@/utils/database";
import { ensureWorkspaceMembership } from "@/utils/hrWorkspaceAccess";

export default withSessionRoute(handler);

export async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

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

  const [employeeCount, pendingLeave, openCases, pendingOnboarding, activeAttendance, reviewCount, announcements] = await Promise.all([
    prisma.workspaceMember.count({ where: { workspaceGroupId: workspaceId } }),
    prisma.leaveRequest.count({ where: { workspaceGroupId: workspaceId, status: "PENDING" } }),
    prisma.hRCase.count({ where: { workspaceGroupId: workspaceId, status: { in: ["OPEN", "IN_REVIEW"] } } }),
    prisma.onboardingAssignment.count({
      where: {
        status: { in: ["PENDING", "IN_PROGRESS"] },
        task: { workspaceGroupId: workspaceId },
      },
    }),
    prisma.attendanceRecord.count({ where: { workspaceGroupId: workspaceId, clockOutAt: null } }),
    prisma.performanceReview.count({ where: { workspaceGroupId: workspaceId } }),
    prisma.announcement.findMany({
      where: { workspaceGroupId: workspaceId },
      orderBy: { publishedAt: "desc" },
      take: 5,
      select: { id: true, title: true, publishedAt: true },
    }),
  ]);

  return res.status(200).json({
    success: true,
    metrics: {
      employeeCount,
      pendingLeave,
      openCases,
      pendingOnboarding,
      activeAttendance,
      reviewCount,
    },
    announcements,
  });
}
