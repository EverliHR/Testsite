import type { NextApiRequest, NextApiResponse } from "next";
import { withSessionRoute } from "@/lib/withSession";
import prisma from "@/utils/database";
import { ensureWorkspaceMembership } from "@/utils/hrWorkspaceAccess";
import { verificationStatusToClient } from "@/utils/verificationAccess";
import { VerificationStatus } from "@prisma/client";

export default withSessionRoute(handler);

function parseStatus(statusRaw?: string): VerificationStatus | undefined {
  if (!statusRaw) return undefined;
  const value = statusRaw.toUpperCase();
  if (value === "UNVERIFIED") return VerificationStatus.UNVERIFIED;
  if (value === "PENDING") return VerificationStatus.PENDING;
  if (value === "APPROVED") return VerificationStatus.APPROVED;
  if (value === "REJECTED") return VerificationStatus.REJECTED;
  return undefined;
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

  if (req.method !== "GET") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  const status = parseStatus(typeof req.query.status === "string" ? req.query.status : undefined);

  const submissions = await prisma.verificationSubmission.findMany({
    where: {
      workspaceGroupId: workspaceId,
      ...(status ? { status } : {}),
    },
    include: {
      user: {
        select: {
          userid: true,
          username: true,
          displayName: true,
          email: true,
          picture: true,
        },
      },
      reviewedBy: {
        select: {
          userid: true,
          username: true,
          displayName: true,
        },
      },
    },
    orderBy: [{ status: "asc" }, { submittedAt: "desc" }],
    take: 200,
  });

  return res.status(200).json({
    success: true,
    submissions: submissions.map((submission) => ({
      ...submission,
      statusLabel: verificationStatusToClient(submission.status),
      userId: Number(submission.userId),
      reviewedById: submission.reviewedById ? Number(submission.reviewedById) : null,
    })),
  });
}
