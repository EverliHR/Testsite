import prisma from "../utils/database";

async function main() {
  const ownerId = BigInt(1001);
  const workspaceGroupId = 9001;

  await prisma.user.upsert({
    where: { userid: ownerId },
    update: {
      username: "hr-admin",
      displayName: "HR Admin",
      email: "admin@example.com",
      registered: true,
      isOwner: true,
      primaryAuthProvider: "DISCORD",
    },
    create: {
      userid: ownerId,
      username: "hr-admin",
      displayName: "HR Admin",
      email: "admin@example.com",
      registered: true,
      isOwner: true,
      primaryAuthProvider: "DISCORD",
    },
  });

  await prisma.workspace.upsert({
    where: { groupId: workspaceGroupId },
    update: {
      groupName: "Example HR Org",
      groupLogo: "https://api.dicebear.com/9.x/shapes/svg?seed=example-hr",
      ownerId,
    },
    create: {
      groupId: workspaceGroupId,
      groupName: "Example HR Org",
      groupLogo: "https://api.dicebear.com/9.x/shapes/svg?seed=example-hr",
      ownerId,
      lastSynced: new Date(),
    },
  });

  await prisma.workspaceMember.upsert({
    where: {
      workspaceGroupId_userId: {
        workspaceGroupId,
        userId: ownerId,
      },
    },
    update: { isAdmin: true },
    create: {
      workspaceGroupId,
      userId: ownerId,
      isAdmin: true,
      joinDate: new Date(),
    },
  });

  const role = await prisma.role.upsert({
    where: { id: "4a8b7a6f-7b45-4d8e-9b2e-1b1167de0001" },
    update: {
      name: "HR Admin",
      workspaceGroupId,
      permissions: ["admin", "view_members", "view_directory", "manage_features"],
      groupRoles: [],
    },
    create: {
      id: "4a8b7a6f-7b45-4d8e-9b2e-1b1167de0001",
      name: "HR Admin",
      workspaceGroupId,
      permissions: ["admin", "view_members", "view_directory", "manage_features"],
      groupRoles: [],
      isOwnerRole: true,
    },
  });

  await prisma.user.update({
    where: { userid: ownerId },
    data: {
      roles: {
        connect: { id: role.id },
      },
    },
  });

  await prisma.employeeProfile.upsert({
    where: {
      workspaceGroupId_userId: {
        workspaceGroupId,
        userId: ownerId,
      },
    },
    update: {
      jobTitle: "People Operations Lead",
      employmentType: "Full-Time",
      startDate: new Date(),
    },
    create: {
      workspaceGroupId,
      userId: ownerId,
      jobTitle: "People Operations Lead",
      employmentType: "Full-Time",
      startDate: new Date(),
    },
  });

  await prisma.onboardingTask.createMany({
    data: [
      { workspaceGroupId, title: "Complete profile", order: 1 },
      { workspaceGroupId, title: "Read policies", order: 2 },
      { workspaceGroupId, title: "Set attendance schedule", order: 3 },
    ],
    skipDuplicates: true,
  });

  await prisma.announcement.create({
    data: {
      workspaceGroupId,
      authorId: ownerId,
      title: "Welcome to OrbitHR",
      content: "Your HR workspace has been provisioned with baseline modules.",
      isPinned: true,
    },
  }).catch(() => {});

  console.log(`Seeded workspace ${workspaceGroupId}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
