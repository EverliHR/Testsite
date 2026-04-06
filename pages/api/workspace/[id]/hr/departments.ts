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
    const [departments, teams] = await Promise.all([
      prisma.department.findMany({
        where: { workspaceGroupId: workspaceId },
        orderBy: { name: "asc" },
      }),
      prisma.team.findMany({
        where: { workspaceGroupId: workspaceId },
        orderBy: { name: "asc" },
      }),
    ]);

    return res.status(200).json({ success: true, departments, teams });
  }

  if (req.method === "POST") {
    if (!access.isAdmin) {
      return res.status(403).json({ success: false, error: "Admin access required" });
    }

    const { type, name, description, departmentId } = req.body || {};
    if (!name || typeof name !== "string") {
      return res.status(400).json({ success: false, error: "Name is required" });
    }

    if (type === "team") {
      const team = await prisma.team.create({
        data: {
          workspaceGroupId: workspaceId,
          name,
          description: typeof description === "string" ? description : undefined,
          departmentId: typeof departmentId === "string" ? departmentId : undefined,
        },
      });
      return res.status(200).json({ success: true, team });
    }

    const department = await prisma.department.create({
      data: {
        workspaceGroupId: workspaceId,
        name,
        color: "#0f766e",
      },
    });

    return res.status(200).json({ success: true, department });
  }

  return res.status(405).json({ success: false, error: "Method not allowed" });
}
