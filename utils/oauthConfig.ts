import prisma from "@/utils/database";

export type ProviderOAuthConfig = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
};

type ProviderName = "roblox" | "discord";

function getDefaultRedirectUri(provider: ProviderName): string | null {
  const baseUrl = process.env.NEXTAUTH_URL?.trim().replace(/\/$/, "");
  if (!baseUrl) return null;

  if (provider === "roblox") {
    return `${baseUrl}/api/auth/roblox/callback`;
  }

  return `${baseUrl}/api/auth/discord/callback`;
}

const CONFIG_KEYS: Record<ProviderName, { clientId: string; clientSecret: string; redirectUri: string }> = {
  roblox: {
    clientId: "robloxClientId",
    clientSecret: "robloxClientSecret",
    redirectUri: "robloxRedirectUri",
  },
  discord: {
    clientId: "discordClientId",
    clientSecret: "discordClientSecret",
    redirectUri: "discordRedirectUri",
  },
};

function fromEnv(provider: ProviderName): ProviderOAuthConfig | null {
  if (provider === "roblox") {
    const clientId = process.env.ROBLOX_CLIENT_ID;
    const clientSecret = process.env.ROBLOX_CLIENT_SECRET;
    const redirectUri = process.env.ROBLOX_REDIRECT_URI || getDefaultRedirectUri("roblox");
    if (clientId && clientSecret && redirectUri) {
      return { clientId, clientSecret, redirectUri };
    }
    return null;
  }

  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;
  const redirectUri = process.env.DISCORD_REDIRECT_URI || getDefaultRedirectUri("discord");
  if (clientId && clientSecret && redirectUri) {
    return { clientId, clientSecret, redirectUri };
  }
  return null;
}

export async function getOAuthConfig(provider: ProviderName): Promise<ProviderOAuthConfig | null> {
  const envConfig = fromEnv(provider);
  if (envConfig) return envConfig;

  const keys = CONFIG_KEYS[provider];
  const rows = await prisma.instanceConfig.findMany({
    where: {
      key: { in: [keys.clientId, keys.clientSecret, keys.redirectUri] },
    },
  });

  const map = rows.reduce((acc, row) => {
    acc[row.key] = typeof row.value === "string" ? row.value.trim() : String(row.value ?? "").trim();
    return acc;
  }, {} as Record<string, string>);

  const clientId = map[keys.clientId];
  const clientSecret = map[keys.clientSecret];
  const redirectUri = map[keys.redirectUri] || getDefaultRedirectUri(provider);
  if (!clientId || !clientSecret || !redirectUri) return null;

  return {
    clientId,
    clientSecret,
    redirectUri,
  };
}

export async function getOAuthAvailability() {
  const [robloxConfig, discordConfig] = await Promise.all([
    getOAuthConfig("roblox"),
    getOAuthConfig("discord"),
  ]);

  const oauthOnly = process.env.OAUTH_ONLY_LOGIN === "true" || process.env.ROBLOX_OAUTH_ONLY === "true";

  return {
    roblox: !!robloxConfig,
    discord: !!discordConfig,
    oauthOnly,
  };
}
