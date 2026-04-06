import type { NextApiRequest, NextApiResponse } from "next";
import { withSessionRoute } from "@/lib/withSession";
import prisma from "@/utils/database";
import { ensureWorkspaceMembership } from "@/utils/hrWorkspaceAccess";
import { verificationStatusToClient } from "@/utils/verificationAccess";
import { VerificationStatus } from "@prisma/client";

export default withSessionRoute(handler);

function toReviewStatus(value: unknown): VerificationStatus | null {
  if (typeof value !== "string") return null;
  const normalized = value.toLowerCase();
  if (normalized === "approved") return VerificationStatus.APPROVED;
  if (normalized === "rejected") return VerificationStatus.REJECTED;
  return null;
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
  if (!access.allowed || !access.isAdmin) {
    return res.status(403).json({ success: false, error: "Admin access required" });
  }

  if (req.method !== "PATCH") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  const { submissionId, status, reviewNotes } = req.body || {};
  const reviewStatus = toReviewStatus(status);

  if (typeof submissionId !== "string" || !reviewStatus) {
    return res.status(400).json({ success: false, error: "Invalid review payload" });
  }

  const existing = await prisma.verificationSubmission.findFirst({
    where: {
      id: submissionId,
      workspaceGroupId: workspaceId,
    },
    select: { id: true },
  });

  if (!existing) {
    return res.status(404).json({ success: false, error: "Submission not found" });
  }

  const updated = await prisma.verificationSubmission.update({
    where: { id: submissionId },
    data: {
      status: reviewStatus,
      reviewedById: BigInt(userId),
      reviewedAt: new Date(),
      reviewNotes: typeof reviewNotes === "string" ? reviewNotes.trim() || null : null,
    },
  });

  return res.status(200).json({
    success: true,
    status: verificationStatusToClient(updated.status),
    submission: updated,
  });
}
