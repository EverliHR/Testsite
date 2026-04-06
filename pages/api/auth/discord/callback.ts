import type { NextApiRequest, NextApiResponse } from "next";
import axios from "axios";
import { AuthProvider } from "@prisma/client";
import { withSessionRoute } from "@/lib/withSession";
import { getOAuthConfig } from "@/utils/oauthConfig";
import { resolveOrCreateUserFromProvider } from "@/utils/oauthAccounts";
import { clearLoginAttempts } from "@/utils/accountLockout";

type DiscordTokenResponse = {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  scope: string;
};

type DiscordUser = {
  id: string;
  username: string;
  global_name?: string | null;
  avatar?: string | null;
  email?: string | null;
};

function getAvatarUrl(user: DiscordUser): string | undefined {
  if (!user.avatar) return undefined;
  return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`;
}

export default withSessionRoute(handler);

export async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { code, state, error } = req.query;

  if (error) {
    return res.redirect("/login?error=oauth_error");
  }

  if (!code || !state) {
    return res.redirect("/login?error=missing_params");
  }

  if (state !== req.session.oauthStateDiscord) {
    return res.redirect("/login?error=state_mismatch");
  }

  const config = await getOAuthConfig("discord");
  if (!config) {
    return res.redirect("/login?error=config_error");
  }

  try {
    const tokenResponse = await axios.post<DiscordTokenResponse>(
      "https://discord.com/api/oauth2/token",
      new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        grant_type: "authorization_code",
        code: String(code),
        redirect_uri: config.redirectUri,
      }),
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      }
    );

    const token = tokenResponse.data;

    const userResponse = await axios.get<DiscordUser>("https://discord.com/api/users/@me", {
      headers: {
        Authorization: `Bearer ${token.access_token}`,
      },
    });

    const discordUser = userResponse.data;

    const user = await resolveOrCreateUserFromProvider({
      provider: AuthProvider.DISCORD,
      providerUserId: discordUser.id,
      username: discordUser.username,
      displayName: discordUser.global_name || discordUser.username,
      picture: getAvatarUrl(discordUser) || null,
      email: discordUser.email || null,
      accessToken: token.access_token,
      refreshToken: token.refresh_token || null,
      tokenExpiresAt: new Date(Date.now() + token.expires_in * 1000),
      metadata: {
        discordId: discordUser.id,
      },
    });

    req.session.userid = Number(user.userid);
    req.session.authProvider = "discord";
    clearLoginAttempts(Number(user.userid));
    delete req.session.oauthStateDiscord;
    await req.session.save();

    return res.redirect("/");
  } catch (e) {
    console.error("Discord OAuth callback failed", e);
    return res.redirect("/login?error=oauth_failed");
  }
}
