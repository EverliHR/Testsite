import prisma from "@/utils/database";
import { AuthProvider } from "@prisma/client";
import type { Prisma } from "@prisma/client";

export type ProviderProfile = {
  provider: AuthProvider;
  providerUserId: string;
  username?: string | null;
  displayName?: string | null;
  picture?: string | null;
  email?: string | null;
  accessToken?: string | null;
  refreshToken?: string | null;
  tokenExpiresAt?: Date | null;
  metadata?: Record<string, unknown> | null;
};

function hashStringToSafeInt(seed: string, offset: number): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const normalized = Math.abs(hash >>> 0);
  return offset + (normalized % 900000000);
}

async function getAvailableGeneratedUserId(seed: string): Promise<number> {
  const attempts = [seed, `${seed}-1`, `${seed}-2`, `${seed}-${Date.now()}`];
  for (const attempt of attempts) {
    const generated = hashStringToSafeInt(attempt, 3000000000);
    const existing = await prisma.user.findUnique({
      where: { userid: BigInt(generated) },
      select: { userid: true },
    });
    if (!existing) return generated;
  }

  return hashStringToSafeInt(`${seed}-${Math.random()}`, 3900000000);
}

export async function resolveOrCreateUserFromProvider(profile: ProviderProfile) {
  const existingAccount = await prisma.authAccount.findUnique({
    where: {
      provider_providerUserId: {
        provider: profile.provider,
        providerUserId: profile.providerUserId,
      },
    },
    include: { user: true },
  });

  if (existingAccount?.user) {
    const updated = await prisma.user.update({
      where: { userid: existingAccount.userId },
      data: {
        username: profile.username ?? existingAccount.user.username,
        displayName: profile.displayName ?? existingAccount.user.displayName,
        picture: profile.picture ?? existingAccount.user.picture,
        email: profile.email ?? existingAccount.user.email,
        primaryAuthProvider: existingAccount.user.primaryAuthProvider ?? profile.provider,
        lastLoginAt: new Date(),
        registered: true,
      },
    });

    await prisma.authAccount.update({
      where: { id: existingAccount.id },
      data: {
        providerEmail: profile.email ?? undefined,
        providerUsername: profile.username ?? undefined,
        accessToken: profile.accessToken ?? undefined,
        refreshToken: profile.refreshToken ?? undefined,
        tokenExpiresAt: profile.tokenExpiresAt ?? undefined,
        metadata: (profile.metadata as Prisma.InputJsonValue) ?? undefined,
      },
    });

    return updated;
  }

  let linkedUser = null;
  if (profile.email) {
    linkedUser = await prisma.user.findUnique({
      where: { email: profile.email },
      select: { userid: true },
    });
  }

  const userId = linkedUser?.userid
    ? Number(linkedUser.userid)
    : profile.provider === AuthProvider.ROBLOX
      ? parseInt(profile.providerUserId, 10)
      : await getAvailableGeneratedUserId(`${profile.provider}:${profile.providerUserId}`);

  const user = await prisma.user.upsert({
    where: { userid: BigInt(userId) },
    update: {
      username: profile.username ?? undefined,
      displayName: profile.displayName ?? undefined,
      picture: profile.picture ?? undefined,
      email: profile.email ?? undefined,
      primaryAuthProvider: profile.provider,
      lastLoginAt: new Date(),
      registered: true,
    },
    create: {
      userid: BigInt(userId),
      username: profile.username ?? undefined,
      displayName: profile.displayName ?? undefined,
      picture: profile.picture ?? undefined,
      email: profile.email ?? undefined,
      primaryAuthProvider: profile.provider,
      lastLoginAt: new Date(),
      registered: true,
      isOwner: false,
    },
  });

  await prisma.authAccount.upsert({
    where: {
      provider_providerUserId: {
        provider: profile.provider,
        providerUserId: profile.providerUserId,
      },
    },
    update: {
      userId: user.userid,
      providerEmail: profile.email ?? undefined,
      providerUsername: profile.username ?? undefined,
      accessToken: profile.accessToken ?? undefined,
      refreshToken: profile.refreshToken ?? undefined,
      tokenExpiresAt: profile.tokenExpiresAt ?? undefined,
      metadata: (profile.metadata as Prisma.InputJsonValue) ?? undefined,
    },
    create: {
      userId: user.userid,
      provider: profile.provider,
      providerUserId: profile.providerUserId,
      providerEmail: profile.email ?? undefined,
      providerUsername: profile.username ?? undefined,
      accessToken: profile.accessToken ?? undefined,
      refreshToken: profile.refreshToken ?? undefined,
      tokenExpiresAt: profile.tokenExpiresAt ?? undefined,
      metadata: (profile.metadata as Prisma.InputJsonValue) ?? undefined,
    },
  });

  return user;
}
