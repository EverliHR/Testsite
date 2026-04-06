import prisma from "@/utils/database";

export async function ensureWorkspaceMembership(userId: number, workspaceId: number) {
  const membership = await prisma.workspaceMember.findUnique({
    where: {
      workspaceGroupId_userId: {
        workspaceGroupId: workspaceId,
        userId: BigInt(userId),
      },
    },
    select: { isAdmin: true },
  });

  if (membership) {
    return { allowed: true, isAdmin: membership.isAdmin || false };
  }

  const role = await prisma.user.findFirst({
    where: {
      userid: BigInt(userId),
      roles: {
        some: { workspaceGroupId: workspaceId },
      },
    },
    select: { userid: true },
  });

  return {
    allowed: !!role,
    isAdmin: false,
  };
}
