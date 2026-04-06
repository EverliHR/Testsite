import { useState } from "react";
import type { NextPage } from "next";
import { useRouter } from "next/router";
import axios from "axios";
import { toast } from "react-hot-toast";

const Welcome: NextPage = () => {
  const router = useRouter();
  const [organizationName, setOrganizationName] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [loading, setLoading] = useState(false);

  const create = async () => {
    setLoading(true);
    try {
      const res = await axios.post("/api/createws", {
        organizationName,
        groupId: organizationId ? Number(organizationId) : undefined,
      });

      toast.success("Organization created");
      router.push(`/workspace/${res.data.workspaceGroupId}`);
    } catch (e: any) {
      toast.error(e?.response?.data?.error || "Failed to create organization");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center p-6">
      <div className="w-full max-w-xl rounded-3xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-8 shadow-xl">
        <p className="text-xs uppercase tracking-widest text-zinc-500">OrbitHR setup</p>
        <h1 className="text-3xl font-semibold text-zinc-900 dark:text-zinc-100 mt-2">Create Organization</h1>
        <p className="text-zinc-500 mt-2">Set up your HR workspace for teams, attendance, leave, and performance workflows.</p>

        <div className="mt-6 space-y-3">
          <input
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
            placeholder="Organization name"
            className="w-full h-11 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900"
          />
          <input
            value={organizationId}
            onChange={(e) => setOrganizationId(e.target.value)}
            placeholder="Optional custom organization ID"
            className="w-full h-11 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900"
          />
        </div>

        <button
          disabled={loading}
          onClick={create}
          className="mt-5 w-full h-11 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50"
        >
          {loading ? "Creating..." : "Create Organization"}
        </button>
      </div>
    </div>
  );
};

export default Welcome;
