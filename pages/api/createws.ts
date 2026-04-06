import type { NextApiRequest, NextApiResponse } from "next";
import prisma from "@/utils/database";
import { withSessionRoute } from "@/lib/withSession";

type Data = {
  success: boolean;
  error?: string;
  workspaceGroupId?: number;
};

const DEFAULT_PERMISSIONS = [
  "view_wall",
  "post_on_wall",
  "view_members",
  "view_directory",
  "create_docs",
  "edit_docs",
  "create_policies",
  "view_compliance",
  "create_notices",
  "approve_notices",
  "manage_notices",
  "view_recommendations",
  "manage_recommendations",
  "manage_features",
  "workspace_customisation",
  "manage_apikeys",
  "view_audit_logs",
  "admin",
];

async function getNextWorkspaceId() {
  const max = await prisma.workspace.aggregate({ _max: { groupId: true } });
  return (max._max.groupId || 0) + 1;
}

export default withSessionRoute(handler);

export async function handler(req: NextApiRequest, res: NextApiResponse<Data>) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  if (!req.session.userid) {
    return res.status(401).json({ success: false, error: "Not logged in" });
  }

  const actorId = Number(req.session.userid);
  const body = req.body || {};
  const orgName = String(body.organizationName || body.groupName || "").trim();

  let groupId: number;
  if (body.groupId !== undefined && body.groupId !== null && String(body.groupId).trim() !== "") {
    const parsed = Number(body.groupId);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      return res.status(400).json({ success: false, error: "Invalid organization ID" });
    }
    groupId = parsed;
  } else {
    groupId = await getNextWorkspaceId();
  }

  const existing = await prisma.workspace.findUnique({ where: { groupId } });
  if (existing) {
    return res.status(409).json({ success: false, error: "Workspace already exists" });
  }

  const finalName = orgName || `Organization ${groupId}`;

  try {
    const workspace = await prisma.$transaction(async (tx) => {
      await tx.user.upsert({
        where: { userid: BigInt(actorId) },
        update: { isOwner: true, registered: true },
        create: {
          userid: BigInt(actorId),
          username: `user-${actorId}`,
          displayName: "Organization Owner",
          isOwner: true,
          registered: true,
        },
      });

      const ws = await tx.workspace.create({
        data: {
          groupId,
          groupName: finalName,
          groupLogo: "https://api.dicebear.com/9.x/shapes/svg?seed=hr-org",
          ownerId: BigInt(actorId),
          lastSynced: new Date(),
        },
      });

      await tx.workspaceMember.create({
        data: {
          workspaceGroupId: groupId,
          userId: BigInt(actorId),
          isAdmin: true,
          joinDate: new Date(),
        },
      });

      const adminRole = await tx.role.create({
        data: {
          workspaceGroupId: groupId,
          name: "HR Admin",
          permissions: DEFAULT_PERMISSIONS,
          groupRoles: [],
          color: "#0f766e",
          isOwnerRole: true,
        },
      });

      await tx.user.update({
        where: { userid: BigInt(actorId) },
        data: {
          roles: {
            connect: [{ id: adminRole.id }],
          },
        },
      });

      await tx.config.createMany({
        data: [
          { key: "theme", workspaceGroupId: groupId, value: "bg-emerald-600" },
          { key: "customization", workspaceGroupId: groupId, value: "bg-emerald-600" },
          {
            key: "home",
            workspaceGroupId: groupId,
            value: {
              widgets: ["attendance", "leave", "announcements", "reviews"],
            },
          },
          { key: "policies", workspaceGroupId: groupId, value: { enabled: true } },
          { key: "recommendations", workspaceGroupId: groupId, value: { enabled: true } },
        ],
      });

      await tx.employeeProfile.upsert({
        where: {
          workspaceGroupId_userId: {
            workspaceGroupId: groupId,
            userId: BigInt(actorId),
          },
        },
        update: {
          jobTitle: "HR Administrator",
          employmentType: "Full-Time",
          startDate: new Date(),
        },
        create: {
          workspaceGroupId: groupId,
          userId: BigInt(actorId),
          jobTitle: "HR Administrator",
          employmentType: "Full-Time",
          startDate: new Date(),
        },
      });

      await tx.onboardingTask.createMany({
        data: [
          { workspaceGroupId: groupId, title: "Complete your profile", order: 1 },
          { workspaceGroupId: groupId, title: "Review employee handbook", order: 2 },
          { workspaceGroupId: groupId, title: "Set up your attendance preferences", order: 3 },
          { workspaceGroupId: groupId, title: "Acknowledge workplace policy", order: 4 },
        ],
      });

      return ws;
    });

    return res.status(200).json({ success: true, workspaceGroupId: workspace.groupId });
  } catch (error) {
    console.error("[createws] failed:", error);
    return res.status(500).json({ success: false, error: "Failed to create workspace" });
  }
}
