import type { NextPage } from "next";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import { useRecoilState } from "recoil";
import { loginState } from "@/state";

const Home: NextPage = () => {
  const router = useRouter();
  const [login, setLogin] = useRecoilState(loginState);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const check = async () => {
      try {
        const res = await axios.get("/api/@me");
        setLogin({ ...res.data.user, workspaces: res.data.workspaces || [] });

        if ((res.data.workspaces || []).length === 1) {
          router.push(`/workspace/${res.data.workspaces[0].groupId}`);
          return;
        }
      } catch {
        router.push("/login");
        return;
      } finally {
        setLoading(false);
      }
    };

    check();
  }, [router, setLogin]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-zinc-500">Loading workspace access...</div>;
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900">
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <p className="text-xs uppercase tracking-widest text-zinc-500">OrbitHR</p>
            <h1 className="text-3xl font-semibold text-zinc-900 dark:text-zinc-100">Your Organizations</h1>
          </div>
          <button
            onClick={() => router.push("/welcome")}
            className="h-10 px-4 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
          >
            Create Organization
          </button>
        </div>

        {login.workspaces?.length ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {login.workspaces.map((workspace) => (
              <button
                key={workspace.groupId}
                onClick={() => router.push(`/workspace/${workspace.groupId}`)}
                className="text-left rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-5 hover:border-emerald-500 transition-colors"
              >
                <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{workspace.groupName}</p>
                <p className="text-sm text-zinc-500 mt-1">Organization ID: {workspace.groupId}</p>
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-8 text-center">
            <p className="text-zinc-600 dark:text-zinc-300 mb-4">No organizations yet.</p>
            <button onClick={() => router.push("/welcome")} className="h-10 px-4 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500">
              Create your first organization
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;
