import type { NextApiRequest, NextApiResponse } from "next";
import { withSessionRoute } from "@/lib/withSession";
import { getOAuthConfig } from "@/utils/oauthConfig";

export default withSessionRoute(handler);

export async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (req.session.userid) {
    return res.redirect("/");
  }

  const config = await getOAuthConfig("discord");
  if (!config) {
    return res.status(500).json({ error: "Discord OAuth is not configured" });
  }

  const state = `${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
  req.session.oauthStateDiscord = state;
  await req.session.save();

  const authUrl = new URL("https://discord.com/oauth2/authorize");
  authUrl.searchParams.set("client_id", config.clientId);
  authUrl.searchParams.set("redirect_uri", config.redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "identify email");
  authUrl.searchParams.set("state", state);

  return res.redirect(authUrl.toString());
}
