import type { NextApiRequest, NextApiResponse } from 'next';
import { withSessionRoute } from '@/lib/withSession';
import { getOAuthConfig } from '@/utils/oauthConfig';

export default withSessionRoute(handler);

export async function handler(req: NextApiRequest, res: NextApiResponse) {
	if (req.method !== 'GET') {
		return res.status(405).json({ error: 'Method not allowed' });
	}

	if (req.session.userid) {
		return res.redirect('/');
	}

	const config = await getOAuthConfig('roblox');
	const clientId = config?.clientId;
	const redirectUri = config?.redirectUri;

	if (!clientId || !redirectUri) {
		console.error('Missing Roblox OAuth configuration');
		return res.status(500).json({ error: 'OAuth configuration error' });
	}

	const state = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
	req.session.oauthStateRoblox = state;
	await req.session.save();

	const authUrl = new URL('https://apis.roblox.com/oauth/v1/authorize');
	authUrl.searchParams.set('client_id', clientId);
	authUrl.searchParams.set('redirect_uri', redirectUri);
	authUrl.searchParams.set('scope', 'openid profile');
	authUrl.searchParams.set('response_type', 'code');
	authUrl.searchParams.set('state', state);

	res.redirect(authUrl.toString());
}