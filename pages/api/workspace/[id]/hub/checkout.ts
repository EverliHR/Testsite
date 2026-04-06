import type { NextApiRequest, NextApiResponse } from "next";
import { OrderStatus } from "@prisma/client";
import { withSessionRoute } from "@/lib/withSession";
import prisma from "@/utils/database";
import { ensureWorkspaceMembership } from "@/utils/hrWorkspaceAccess";
import { assertApprovedForHub, verificationStatusToClient } from "@/utils/verificationAccess";

type CartLine = {
  itemId: string;
  quantity: number;
};

export default withSessionRoute(handler);

export async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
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

  const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
  const cart: CartLine[] = rawItems
    .map((line: any) => ({
      itemId: typeof line?.itemId === "string" ? line.itemId : "",
      quantity: Number(line?.quantity || 1),
    }))
    .filter((line: CartLine) => line.itemId && Number.isFinite(line.quantity) && line.quantity > 0)
    .map((line: CartLine) => ({ ...line, quantity: Math.min(50, Math.round(line.quantity)) }));

  if (!cart.length) {
    return res.status(400).json({ success: false, error: "At least one cart item is required" });
  }

  const uniqueIds = [...new Set(cart.map((line) => line.itemId))];
  const hubItems = await prisma.hubItem.findMany({
    where: {
      id: { in: uniqueIds },
      workspaceGroupId: workspaceId,
      isActive: true,
    },
  });

  if (!hubItems.length || hubItems.length !== uniqueIds.length) {
    return res.status(400).json({ success: false, error: "One or more selected items are unavailable" });
  }

  const itemMap = new Map(hubItems.map((item) => [item.id, item]));
  const orderLines = cart.map((line) => {
    const item = itemMap.get(line.itemId)!;
    const unitPriceCents = item.priceCents;
    const lineTotalCents = unitPriceCents * line.quantity;
    return {
      item,
      quantity: line.quantity,
      unitPriceCents,
      lineTotalCents,
    };
  });

  const totalCents = orderLines.reduce((sum, line) => sum + line.lineTotalCents, 0);

  const order = await prisma.$transaction(async (tx) => {
    const createdOrder = await tx.hubOrder.create({
      data: {
        workspaceGroupId: workspaceId,
        userId: BigInt(userId),
        totalCents,
        status: OrderStatus.COMPLETED,
      },
    });

    await tx.hubOrderItem.createMany({
      data: orderLines.map((line) => ({
        orderId: createdOrder.id,
        itemId: line.item.id,
        quantity: line.quantity,
        unitPriceCents: line.unitPriceCents,
        lineTotalCents: line.lineTotalCents,
      })),
    });

    return createdOrder;
  });

  return res.status(200).json({
    success: true,
    order: {
      id: order.id,
      totalCents,
      status: order.status,
      createdAt: order.createdAt,
    },
  });
}
