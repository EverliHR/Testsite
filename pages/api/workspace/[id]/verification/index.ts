import type { NextApiRequest, NextApiResponse } from "next";
import { withSessionRoute } from "@/lib/withSession";
import prisma from "@/utils/database";
import { ensureWorkspaceMembership } from "@/utils/hrWorkspaceAccess";
import { verificationStatusToClient } from "@/utils/verificationAccess";
import { VerificationStatus } from "@prisma/client";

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
    const submission = await prisma.verificationSubmission.findUnique({
      where: {
        workspaceGroupId_userId: {
          workspaceGroupId: workspaceId,
          userId: BigInt(userId),
        },
      },
      include: {
        reviewedBy: {
          select: {
            userid: true,
            displayName: true,
            username: true,
          },
        },
      },
    });

    const status = submission?.status || VerificationStatus.UNVERIFIED;

    return res.status(200).json({
      success: true,
      status: verificationStatusToClient(status),
      submission,
      isAdmin: access.isAdmin,
    });
  }

  if (req.method === "POST") {
    const { submissionText, evidenceUrl } = req.body || {};

    if (typeof submissionText !== "string" || submissionText.trim().length < 10) {
      return res.status(400).json({ success: false, error: "Please provide at least 10 characters for your verification details." });
    }

    const created = await prisma.verificationSubmission.upsert({
      where: {
        workspaceGroupId_userId: {
          workspaceGroupId: workspaceId,
          userId: BigInt(userId),
        },
      },
      update: {
        status: VerificationStatus.PENDING,
        submissionText: submissionText.trim(),
        evidenceUrl: typeof evidenceUrl === "string" ? evidenceUrl.trim() || null : null,
        submittedAt: new Date(),
        reviewedAt: null,
        reviewedById: null,
        reviewNotes: null,
      },
      create: {
        workspaceGroupId: workspaceId,
        userId: BigInt(userId),
        status: VerificationStatus.PENDING,
        submissionText: submissionText.trim(),
        evidenceUrl: typeof evidenceUrl === "string" ? evidenceUrl.trim() || null : null,
        submittedAt: new Date(),
      },
    });

    return res.status(200).json({
      success: true,
      status: verificationStatusToClient(created.status),
      submission: created,
    });
  }

  return res.status(405).json({ success: false, error: "Method not allowed" });
}
