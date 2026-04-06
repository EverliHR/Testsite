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
    const members = await prisma.workspaceMember.findMany({
      where: { workspaceGroupId: workspaceId },
      orderBy: { joinDate: "desc" },
      include: {
        user: {
          select: {
            userid: true,
            username: true,
            displayName: true,
            picture: true,
            email: true,
          },
        },
      },
    });

    const profiles = await prisma.employeeProfile.findMany({
      where: { workspaceGroupId: workspaceId },
      select: {
        userId: true,
        jobTitle: true,
        employmentType: true,
        startDate: true,
        departmentId: true,
        teamId: true,
      },
    });

    const profileMap = new Map(profiles.map((p) => [String(p.userId), p]));

    return res.status(200).json({
      success: true,
      employees: members.map((member) => {
        const profile = profileMap.get(String(member.userId));
        return {
          userId: Number(member.userId),
          name: member.user.displayName || member.user.username || `User ${member.userId}`,
          username: member.user.username,
          email: member.user.email,
          avatar: member.user.picture,
          isAdmin: member.isAdmin || false,
          joinDate: member.joinDate,
          jobTitle: profile?.jobTitle || "Employee",
          employmentType: profile?.employmentType || "Full-Time",
          departmentId: profile?.departmentId || null,
          teamId: profile?.teamId || null,
        };
      }),
    });
  }

  if (req.method === "POST") {
    if (!access.isAdmin) {
      return res.status(403).json({ success: false, error: "Admin access required" });
    }

    const { email, jobTitle, employmentType } = req.body || {};
    if (!email || typeof email !== "string") {
      return res.status(400).json({ success: false, error: "Email is required" });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { userid: true },
    });

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        error: "No account found with that email. Ask the person to sign in first.",
      });
    }

    await prisma.workspaceMember.upsert({
      where: {
        workspaceGroupId_userId: {
          workspaceGroupId: workspaceId,
          userId: existingUser.userid,
        },
      },
      update: {},
      create: {
        workspaceGroupId: workspaceId,
        userId: existingUser.userid,
        joinDate: new Date(),
      },
    });

    await prisma.employeeProfile.upsert({
      where: {
        workspaceGroupId_userId: {
          workspaceGroupId: workspaceId,
          userId: existingUser.userid,
        },
      },
      update: {
        jobTitle: typeof jobTitle === "string" ? jobTitle : undefined,
        employmentType: typeof employmentType === "string" ? employmentType : undefined,
      },
      create: {
        workspaceGroupId: workspaceId,
        userId: existingUser.userid,
        jobTitle: typeof jobTitle === "string" ? jobTitle : "Employee",
        employmentType: typeof employmentType === "string" ? employmentType : "Full-Time",
      },
    });

    return res.status(200).json({ success: true });
  }

  return res.status(405).json({ success: false, error: "Method not allowed" });
}
