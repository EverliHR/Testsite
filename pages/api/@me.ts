// Next.js API route support: https://nextjs.org/docs/api-routes/introduction
import type { NextApiRequest, NextApiResponse } from 'next'
import prisma from '@/utils/database';
import { withSessionRoute } from '@/lib/withSession'
import { getUsername, getThumbnail, getDisplayName } from '@/utils/userinfoEngine'

type User = {
	userId: number
	username: string
	canMakeWorkspace: boolean
	displayname: string
	thumbnail: string
	registered: boolean
	birthdayDay?: number | null
	birthdayMonth?: number | null
	isOwner: boolean
}

type Data = {
	success: boolean
	error?: string
	user?: User
	workspaces?: { 
		groupId: number
		groupThumbnail: string | null
		groupName: string | null
		ownerId: number | null
	}[]
}

// Simple in-memory cache to prevent excessive database queries
const userCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_DURATION = 30000; // 30 seconds

setInterval(() => {
	const now = Date.now();
	for (const [key, value] of userCache.entries()) {
		if (now - value.timestamp > CACHE_DURATION) {
			userCache.delete(key);
		}
	}
}, 60000); // Clean every minute

export default withSessionRoute(handler);

export async function handler(
	req: NextApiRequest,
	res: NextApiResponse<Data>
) {
	if (req.method !== 'GET') return res.status(405).json({ success: false, error: 'Method not allowed' })
	if (!await prisma.workspace.count()) return res.status(400).json({ success: false, error: 'Workspace not setup' })
	if (!req.session.userid) return res.status(401).json({ success: false, error: 'Not logged in' });
	
	const userId = Number(req.session.userid);
	const cacheKey = `user_${userId}`;
	const now = Date.now();
	const cached = userCache.get(cacheKey);
	if (cached && (now - cached.timestamp) < CACHE_DURATION) {
		return res.status(200).json(cached.data);
	}

	const dbuser = await prisma.user.findUnique({
		where: { userid: BigInt(userId) },
		include: {
			roles: true,
			workspaceMemberships: true,
			authAccounts: true,
		},
	});

	if (!dbuser) {
		return res.status(401).json({ success: false, error: 'Not logged in' });
	}

	const useRobloxFallback = dbuser.primaryAuthProvider === 'ROBLOX' || (!dbuser.primaryAuthProvider && userId > 0);
	const [usernameFromProvider, displaynameFromProvider] = useRobloxFallback
		? await Promise.all([
			getUsername(userId).catch(() => null),
			getDisplayName(userId).catch(() => null),
		])
		: [null, null];

	const username = dbuser.username || usernameFromProvider || `user-${userId}`;
	const displayname = dbuser.displayName || displaynameFromProvider || username;
	const thumbnail = dbuser.picture || (useRobloxFallback ? getThumbnail(userId) : '/favicon.ico');

	if (dbuser?.banned) {
		req.session.destroy();
		return res.status(401).json({ success: false, error: 'Your account has been suspended' });
	}
	let canMakeWorkspace = true;
	if (process.env.NEXT_PUBLIC_FIREFLI_LIMIT === 'true') {
		const limit = 2;
		const workspaceCount = await prisma.workspace.count({
			where: { ownerId: BigInt(userId) }
		});
		canMakeWorkspace = workspaceCount < limit;
	}

	const user: User = {
		userId: userId,
		username,
		displayname,
		canMakeWorkspace,
		thumbnail,
		registered: dbuser?.registered || false,
		birthdayDay: dbuser?.birthdayDay ?? null,
		birthdayMonth: dbuser?.birthdayMonth ?? null,
		isOwner: dbuser?.isOwner || false,
	}
	
	const workspaceIds = Array.from(
		new Set([
			...dbuser.roles.map((role) => role.workspaceGroupId),
			...dbuser.workspaceMemberships.map((membership) => membership.workspaceGroupId),
		])
	);

	const workspaces = workspaceIds.length
		? await prisma.workspace.findMany({
			where: { groupId: { in: workspaceIds } },
			select: { groupId: true, groupName: true, groupLogo: true, ownerId: true },
		  })
		: [];

	const roles = workspaces.map((workspace) => ({
		groupId: workspace.groupId,
		groupThumbnail: workspace.groupLogo,
		groupName: workspace.groupName,
		ownerId: workspace.ownerId ? Number(workspace.ownerId) : null,
	}));
	
	const response = { success: true, user, workspaces: roles };
	userCache.set(cacheKey, { data: response, timestamp: now });
	
	res.status(200).json(response);
	setImmediate(async () => {
		try {
			if (useRobloxFallback) {
				await prisma.user.update({
					where: { userid: BigInt(userId) },
					data: {
						picture: getThumbnail(userId),
						username: (await getUsername(userId).catch(() => dbuser.username)) || dbuser.username,
						displayName: (await getDisplayName(userId).catch(() => dbuser.displayName)) || dbuser.displayName,
						registered: true,
					},
				});
			}
			userCache.delete(cacheKey);
		} catch (error) {
			console.error('Error updating user info:', error);
		}
	});
}
