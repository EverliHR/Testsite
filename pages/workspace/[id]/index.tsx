"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";
import type { pageWithLayout } from "@/layoutTypes";
import Workspace from "@/layouts/workspace";

const Home: pageWithLayout = () => {
  const [metrics, setMetrics] = useState<any>(null);
  const [announcements, setAnnouncements] = useState<any[]>([]);

  useEffect(() => {
    const workspaceId = window.location.pathname.split("/")[2];
    const load = async () => {
      const res = await axios.get(`/api/workspace/${workspaceId}/hr/dashboard`);
      setMetrics(res.data.metrics);
      setAnnouncements(res.data.announcements || []);
    };

    load().catch(() => toast.error("Failed to load HR dashboard"));
  }, []);

  const cards = [
    { key: "employeeCount", label: "Employees" },
    { key: "activeAttendance", label: "Currently Clocked In" },
    { key: "pendingLeave", label: "Pending Leave Requests" },
    { key: "openCases", label: "Open HR Cases" },
    { key: "pendingOnboarding", label: "Onboarding Tasks" },
    { key: "reviewCount", label: "Performance Reviews" },
  ];

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900">
      <div className="pagePadding space-y-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-zinc-500">HR Control Center</p>
          <h1 className="text-3xl font-semibold text-zinc-900 dark:text-zinc-100 mt-1">Organization Dashboard</h1>
          <p className="text-zinc-500 dark:text-zinc-400 mt-2">Monitor workforce activity, leave, compliance, and people operations from a single hub.</p>
        </div>

        <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((card) => (
            <article key={card.key} className="rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-5 shadow-sm">
              <p className="text-sm text-zinc-500">{card.label}</p>
              <p className="text-3xl font-semibold text-zinc-900 dark:text-zinc-100 mt-2">{metrics?.[card.key] ?? "-"}</p>
            </article>
          ))}
        </section>

        <section className="rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Latest Announcements</h2>
          <div className="mt-4 space-y-3">
            {announcements.length === 0 ? (
              <p className="text-sm text-zinc-500">No announcements yet.</p>
            ) : (
              announcements.map((item) => (
                <div key={item.id} className="rounded-xl border border-zinc-100 dark:border-zinc-700 px-4 py-3">
                  <p className="font-medium">{item.title}</p>
                  <p className="text-xs text-zinc-500 mt-1">{new Date(item.publishedAt).toLocaleString()}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

Home.layout = Workspace;
export default Home;
