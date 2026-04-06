import type { NextApiRequest, NextApiResponse } from "next";
import { HubItemType } from "@prisma/client";
import { withSessionRoute } from "@/lib/withSession";
import prisma from "@/utils/database";
import { ensureWorkspaceMembership } from "@/utils/hrWorkspaceAccess";
import { assertApprovedForHub, verificationStatusToClient } from "@/utils/verificationAccess";

export default withSessionRoute(handler);

function parseItemType(value: unknown): HubItemType {
  if (typeof value !== "string") return HubItemType.SERVICE;
  const normalized = value.toUpperCase();
  if (normalized === "ITEM") return HubItemType.ITEM;
  if (normalized === "PACKAGE") return HubItemType.PACKAGE;
  return HubItemType.SERVICE;
}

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

  if (req.method === "GET") {
    const items = await prisma.hubItem.findMany({
      where: {
        workspaceGroupId: workspaceId,
        isActive: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return res.status(200).json({ success: true, items });
  }

  if (req.method === "POST") {
    if (!access.isAdmin) {
      return res.status(403).json({ success: false, error: "Admin access required" });
    }

    const { name, description, priceCents, itemType } = req.body || {};
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ success: false, error: "name is required" });
    }

    const price = Number(priceCents);
    if (!Number.isFinite(price) || price <= 0) {
      return res.status(400).json({ success: false, error: "priceCents must be greater than 0" });
    }

    const created = await prisma.hubItem.create({
      data: {
        workspaceGroupId: workspaceId,
        name: name.trim(),
        description: typeof description === "string" ? description.trim() || null : null,
        priceCents: Math.round(price),
        itemType: parseItemType(itemType),
      },
    });

    return res.status(200).json({ success: true, item: created });
  }

  return res.status(405).json({ success: false, error: "Method not allowed" });
}
