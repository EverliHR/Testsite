import type { NextApiRequest, NextApiResponse } from "next";
import { withSessionRoute } from "@/lib/withSession";
import prisma from "@/utils/database";
import { ensureWorkspaceMembership } from "@/utils/hrWorkspaceAccess";
import { assertApprovedForHub, verificationStatusToClient } from "@/utils/verificationAccess";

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

  const verification = await assertApprovedForHub(workspaceId, BigInt(userId));
  if (!verification.approved) {
    return res.status(403).json({
      success: false,
      requiresVerification: true,
      verificationStatus: verificationStatusToClient(verification.status),
      redirectTo: `/workspace/${workspaceId}/verification`,
      error: "Verification approval is required to access the Hub",
    });
  }

  const orders = await prisma.hubOrder.findMany({
    where: {
      workspaceGroupId: workspaceId,
      userId: BigInt(userId),
    },
    include: {
      items: {
        include: {
          item: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return res.status(200).json({ success: true, orders });
}
