import type { NextApiRequest, NextApiResponse } from 'next';
import { withSessionRoute } from '@/lib/withSession';
import axios from 'axios';
import { getRobloxThumbnail } from '@/utils/roblox';
import { isUserBlocked, logBlockedAccess } from '@/utils/blocklist';
import { clearLoginAttempts } from '@/utils/accountLockout';
import { getOAuthConfig } from '@/utils/oauthConfig';
import { resolveOrCreateUserFromProvider } from '@/utils/oauthAccounts';
import { AuthProvider } from '@prisma/client';

export default withSessionRoute(handler);

interface RobloxTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope: string;
  id_token?: string;
}

interface RobloxUserInfo {
  sub: string;
  name: string;
  nickname: string;
  preferred_username: string;
  profile: string;
  picture: string;
}

export async function handler(req: NextApiRequest, res: NextApiResponse) {
	if (req.method !== 'GET') {
		return res.status(405).json({ error: 'Method not allowed' });
	}

	const { code, state, error } = req.query;

	if (error) {
		console.error('OAuth error:', error);
		return res.redirect('/login?error=oauth_error');
	}
	if (!code || !state) {
		return res.redirect('/login?error=missing_params');
	}
	if (state !== req.session.oauthStateRoblox) {
		console.error('OAuth state mismatch');
		return res.redirect('/login?error=state_mismatch');
	}
	const config = await getOAuthConfig('roblox');
	const clientId = config?.clientId;
	const clientSecret = config?.clientSecret;
	const redirectUri = config?.redirectUri;



	if (!clientId || !clientSecret || !redirectUri) {
		console.error('Missing Roblox OAuth configuration:', {
			clientId: clientId ? 'present' : 'missing',
			clientSecret: clientSecret ? 'present' : 'missing',
			redirectUri: redirectUri || 'missing'
		});
		return res.redirect('/login?error=config_error');
	}
	
	if (clientId && clientId.length < 10) {
		console.error('Client ID appears invalid (too short):', clientId.length, 'characters');
	}
	if (clientSecret && clientSecret.length < 20) {
		console.error('Client Secret appears invalid (too short):', clientSecret.length, 'characters');
	}

	try {

		const tokenResponse = await axios.post<RobloxTokenResponse>(
		'https://apis.roblox.com/oauth/v1/token',
		new URLSearchParams({
			client_id: clientId,
			client_secret: clientSecret,
			grant_type: 'authorization_code',
			code: code as string,
			redirect_uri: redirectUri,
		}),
		{
			headers: {
			'Content-Type': 'application/x-www-form-urlencoded',
			},
		}
		);

		const { access_token } = tokenResponse.data;

		const userResponse = await axios.get<RobloxUserInfo>(
		'https://apis.roblox.com/oauth/v1/userinfo',
			{
				headers: {
					Authorization: `Bearer ${access_token}`,
				},
			}
		);

		const userInfo = userResponse.data;
		const userId = parseInt(userInfo.sub, 10);

		if (!userId || isNaN(userId)) {
		console.error('Invalid user ID from Roblox:', userInfo.sub);
		return res.redirect('/login?error=invalid_user');
		}

		if (isUserBlocked(userId)) {
		logBlockedAccess(userId, 'OAuth callback');
		console.error('Blocked user attempted OAuth login:', userId);
		return res.redirect('/login?error=access_denied');
		}

		let thumbnail = await getRobloxThumbnail(userId);
		if (!thumbnail) thumbnail = undefined;

		const username = userInfo.preferred_username || userInfo.name;
		const displayName = userInfo.nickname || username;
		try {
		const user = await resolveOrCreateUserFromProvider({
			provider: AuthProvider.ROBLOX,
			providerUserId: String(userId),
			username,
			displayName,
			picture: thumbnail,
			metadata: {
				profile: userInfo.profile,
				nickname: userInfo.nickname,
			},
			accessToken: access_token,
		});

		if (user.banned) {
			return res.redirect('/login?error=account_suspended');
		}

		req.session.userid = Number(user.userid);
		req.session.authProvider = 'roblox';
		clearLoginAttempts(userId);
		await req.session.save();
		delete req.session.oauthStateRoblox;
		await req.session.save();

		res.redirect('/');
		} catch (prismaError) {
		console.error('Database error during OAuth login:', prismaError);
		return res.redirect('/login?error=database_error');
		}
	} catch (error) {
		console.error('OAuth callback error:', error);
		if (axios.isAxiosError(error)) {
			console.error('Response status:', error.response?.status);
			console.error('Error type:', error.response?.data?.error);
			if (error.response?.data?.error === 'invalid_grant' || 
			    error.response?.data?.error_description?.includes('Client credentials')) {
				console.error('Credential validation failed. Verify OAuth app configuration matches environment.');
			}
		}
		return res.redirect('/login?error=oauth_failed');
	}
}