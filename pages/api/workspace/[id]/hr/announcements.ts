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
    const announcements = await prisma.announcement.findMany({
      where: { workspaceGroupId: workspaceId },
      include: {
        author: {
          select: { username: true, displayName: true, picture: true },
        },
      },
      orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }],
      take: 50,
    });

    return res.status(200).json({ success: true, announcements });
  }

  if (req.method === "POST") {
    if (!access.isAdmin) {
      return res.status(403).json({ success: false, error: "Admin access required" });
    }

    const { title, content, isPinned } = req.body || {};
    if (!title || !content) {
      return res.status(400).json({ success: false, error: "title and content are required" });
    }

    const created = await prisma.announcement.create({
      data: {
        workspaceGroupId: workspaceId,
        authorId: BigInt(userId),
        title,
        content,
        isPinned: !!isPinned,
      },
    });

    return res.status(200).json({ success: true, announcement: created });
  }

  return res.status(405).json({ success: false, error: "Method not allowed" });
}
