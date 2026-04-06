import { VerificationStatus } from "@prisma/client";
import prisma from "@/utils/database";

export async function getVerificationStatus(workspaceId: number, userId: bigint): Promise<VerificationStatus> {
  const submission = await prisma.verificationSubmission.findUnique({
    where: {
      workspaceGroupId_userId: {
        workspaceGroupId: workspaceId,
        userId,
      },
    },
    select: { status: true },
  });

  return submission?.status || VerificationStatus.UNVERIFIED;
}

export async function assertApprovedForHub(workspaceId: number, userId: bigint) {
  const status = await getVerificationStatus(workspaceId, userId);
  return {
    approved: status === VerificationStatus.APPROVED,
    status,
  };
}

export function verificationStatusToClient(status: VerificationStatus): "unverified" | "pending" | "approved" | "rejected" {
  if (status === VerificationStatus.PENDING) return "pending";
  if (status === VerificationStatus.APPROVED) return "approved";
  if (status === VerificationStatus.REJECTED) return "rejected";
  return "unverified";
}
