import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import { toast } from "react-hot-toast";
import type { pageWithLayout } from "@/layoutTypes";
import Workspace from "@/layouts/workspace";
import SectionCard from "@/components/hr/SectionCard";

const Attendance: pageWithLayout = () => {
  const router = useRouter();
  const [records, setRecords] = useState<any[]>([]);

  const load = async () => {
    if (!router.query.id) return;
    const res = await axios.get(`/api/workspace/${router.query.id}/hr/attendance`);
    setRecords(res.data.records || []);
  };

  useEffect(() => {
    load().catch(() => toast.error("Failed to load attendance"));
  }, [router.query.id]);

  const mark = async (action: "clock-in" | "clock-out") => {
    try {
      await axios.post(`/api/workspace/${router.query.id}/hr/attendance`, { action });
      toast.success(action === "clock-in" ? "Clocked in" : "Clocked out");
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.error || "Attendance update failed");
    }
  };

  return (
    <div className="pagePadding space-y-6">
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Attendance</h1>

      <SectionCard title="Time Tracking">
        <div className="flex gap-3">
          <button onClick={() => mark("clock-in")} className="px-4 h-10 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500">
            Clock In
          </button>
          <button onClick={() => mark("clock-out")} className="px-4 h-10 rounded-lg bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
            Clock Out
          </button>
        </div>
      </SectionCard>

      <SectionCard title="Recent Attendance Records">
        <div className="space-y-2 text-sm">
          {records.map((record) => (
            <div key={record.id} className="flex items-center justify-between rounded-lg border border-zinc-200 dark:border-zinc-700 px-3 py-2">
              <span>{record.user?.displayName || record.user?.username || "Employee"}</span>
              <span>
                {new Date(record.clockInAt).toLocaleString()} - {record.clockOutAt ? new Date(record.clockOutAt).toLocaleString() : "Active"}
              </span>
              <span>{record.minutesWorked || "-"} min</span>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
};

Attendance.layout = Workspace;
export default Attendance;
