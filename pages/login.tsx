import { NextPage } from "next";
import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import { useRecoilValue } from "recoil";
import { IconBrandDiscord, IconBrandMinecraft, IconBriefcase2, IconShieldCheck } from "@tabler/icons-react";
import { OAuthAvailable } from "@/hooks/useOAuth";
import { themeState } from "@/state/theme";

const Login: NextPage = () => {
  const router = useRouter();
  const theme = useRecoilValue(themeState);
  const { providers, loading } = OAuthAvailable();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!router.isReady) return;

    const error = String(router.query.error || "");
    if (!error) return;

    const map: Record<string, string> = {
      access_denied: "Access denied for this account.",
      oauth_error: "OAuth sign-in failed. Please try again.",
      missing_params: "Authentication response was missing required parameters.",
      state_mismatch: "Security state check failed. Please restart sign-in.",
      config_error: "OAuth is not configured for this provider.",
      invalid_user: "Provider returned an invalid user profile.",
      database_error: "Database login failed. Please retry.",
      oauth_failed: "Sign-in could not be completed. Please retry.",
      account_suspended: "This account has been suspended.",
    };

    setErrorMessage(map[error] || "Authentication failed.");
    router.replace("/login", undefined, { shallow: true });
  }, [router.isReady, router.query.error]);

  const canSignIn = useMemo(
    () => providers.roblox || providers.discord,
    [providers.discord, providers.roblox]
  );

  return (
    <div className="min-h-screen w-full bg-zinc-50 dark:bg-zinc-950 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgba(16,185,129,0.22),transparent_36%),radial-gradient(circle_at_82%_14%,rgba(14,165,233,0.2),transparent_34%),radial-gradient(circle_at_50%_82%,rgba(251,191,36,0.16),transparent_40%)]" />
        <div className="absolute -top-20 -left-10 h-72 w-72 rounded-full bg-emerald-300/20 blur-3xl" />
        <div className="absolute top-1/3 right-0 h-80 w-80 rounded-full bg-cyan-300/20 blur-3xl" />
      </div>

      <div className="relative z-10 min-h-screen grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="px-6 py-10 md:px-10 lg:px-14 xl:px-20 lg:py-14 flex items-center border-b border-zinc-200/70 dark:border-zinc-800/70 lg:border-b-0 lg:border-r">
          <div className="w-full max-w-2xl">
            <div className="inline-flex items-center gap-3 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/70 px-4 py-3 backdrop-blur-sm shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                <IconBriefcase2 className="w-5 h-5 text-emerald-700 dark:text-emerald-300" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-zinc-500">HR Platform</p>
                <h1 className="text-xl md:text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Everli</h1>
              </div>
            </div>

            <div className="mt-8 lg:mt-12">
              <h2 className="text-3xl md:text-4xl xl:text-5xl leading-tight font-semibold text-zinc-900 dark:text-zinc-100">
                Your workforce command center starts here.
              </h2>
              <p className="mt-5 text-base md:text-lg text-zinc-600 dark:text-zinc-300 max-w-xl leading-relaxed">
                Manage teams, attendance, leave, reviews, and compliance from one platform.
                Sign in with your preferred identity provider.
              </p>
            </div>

            <div className="mt-8 grid sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white/75 dark:bg-zinc-900/70 p-4 backdrop-blur-sm">
                <p className="text-xs uppercase tracking-wider text-zinc-500">Security</p>
                <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">Provider-based auth and organization-aware access controls.</p>
              </div>
              <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white/75 dark:bg-zinc-900/70 p-4 backdrop-blur-sm">
                <p className="text-xs uppercase tracking-wider text-zinc-500">Operations</p>
                <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">People data, case handling, and lifecycle workflows in one place.</p>
              </div>
            </div>

            <ul className="mt-8 space-y-4 text-sm md:text-base text-zinc-700 dark:text-zinc-200">
              <li className="flex gap-3">
                <IconShieldCheck className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" />
                Secure provider-based authentication with role-based organization access.
              </li>
              <li className="flex gap-3">
                <IconShieldCheck className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" />
                Employee directory, attendance, leave requests, performance reviews, and HR cases.
              </li>
              <li className="flex gap-3">
                <IconShieldCheck className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" />
                Multi-workspace architecture suitable for companies and community teams.
              </li>
            </ul>

            <div className="mt-8 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/70 px-4 py-3 text-xs text-zinc-600 dark:text-zinc-300 backdrop-blur-sm inline-flex">
              Theme: {theme === "dark" ? "Dark" : "Light"} • OAuth-ready • Organization-first
            </div>
          </div>
        </section>

        <section className="px-6 py-10 md:px-10 lg:px-12 xl:px-16 lg:py-14 flex items-center justify-center">
          <div className="w-full max-w-xl rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/85 p-7 md:p-10 shadow-2xl backdrop-blur-md">
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Sign In</p>
            <h3 className="mt-2 text-2xl md:text-3xl font-semibold text-zinc-900 dark:text-zinc-100">Access your workspace</h3>
            <p className="mt-3 text-sm md:text-base text-zinc-600 dark:text-zinc-300">
              Continue with Discord or Roblox to authenticate and open your organization dashboard.
            </p>

            {errorMessage && (
              <div className="mt-6 rounded-xl border border-red-300/60 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-sm text-red-700 dark:text-red-200">
                {errorMessage}
              </div>
            )}

            <div className="mt-7">
              {loading ? (
                <div className="text-sm text-zinc-500">Checking sign-in providers...</div>
              ) : (
                <div className="space-y-3">
                  <button
                    disabled={!providers.discord}
                    onClick={() => (window.location.href = "/api/auth/discord/start")}
                    className="w-full h-12 md:h-13 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-indigo-600 text-white font-medium flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-indigo-500 transition-colors"
                  >
                    <IconBrandDiscord className="w-5 h-5" />
                    Continue with Discord
                  </button>

                  <button
                    disabled={!providers.roblox}
                    onClick={() => (window.location.href = "/api/auth/roblox/start")}
                    className="w-full h-12 md:h-13 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-900 font-medium flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
                  >
                    <IconBrandMinecraft className="w-5 h-5" />
                    Continue with Roblox
                  </button>
                </div>
              )}
            </div>

            {!canSignIn && !loading && (
              <p className="mt-4 text-sm text-amber-700 dark:text-amber-300">
                No OAuth providers are configured yet. Add Discord and/or Roblox OAuth keys in instance configuration.
              </p>
            )}

            <p className="mt-7 text-xs text-zinc-500">
              By signing in, you agree to your organization’s HR and privacy policies.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Login;
