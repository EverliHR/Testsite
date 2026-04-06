import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import { toast } from "react-hot-toast";
import type { pageWithLayout } from "@/layoutTypes";
import Workspace from "@/layouts/workspace";
import SectionCard from "@/components/hr/SectionCard";

const Analytics: pageWithLayout = () => {
  const router = useRouter();
  const [metrics, setMetrics] = useState<any>(null);

  useEffect(() => {
    const load = async () => {
      if (!router.query.id) return;
      const res = await axios.get(`/api/workspace/${router.query.id}/hr/dashboard`);
      setMetrics(res.data.metrics);
    };

    load().catch(() => toast.error("Failed to load analytics"));
  }, [router.query.id]);

  const cards = [
    { key: "employeeCount", label: "Employees" },
    { key: "activeAttendance", label: "Currently Clocked In" },
    { key: "pendingLeave", label: "Pending Leave" },
    { key: "openCases", label: "Open HR Cases" },
    { key: "pendingOnboarding", label: "Pending Onboarding Tasks" },
    { key: "reviewCount", label: "Performance Reviews" },
  ];

  return (
    <div className="pagePadding space-y-6">
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Analytics</h1>
      <SectionCard title="Workforce Snapshot" description="Live HR metrics for this organization.">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((card) => (
            <div key={card.key} className="rounded-xl border border-zinc-200 dark:border-zinc-700 p-4 bg-zinc-50 dark:bg-zinc-900">
              <p className="text-sm text-zinc-500">{card.label}</p>
              <p className="text-2xl font-semibold mt-1">{metrics?.[card.key] ?? "-"}</p>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
};

Analytics.layout = Workspace;
export default Analytics;
