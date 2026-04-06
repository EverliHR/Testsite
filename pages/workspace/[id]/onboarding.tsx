import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import { toast } from "react-hot-toast";
import type { pageWithLayout } from "@/layoutTypes";
import Workspace from "@/layouts/workspace";
import SectionCard from "@/components/hr/SectionCard";

const Onboarding: pageWithLayout = () => {
  const router = useRouter();
  const [tasks, setTasks] = useState<any[]>([]);

  const load = async () => {
    if (!router.query.id) return;
    const res = await axios.get(`/api/workspace/${router.query.id}/hr/onboarding`);
    setTasks(res.data.tasks || []);
  };

  useEffect(() => {
    load().catch(() => toast.error("Failed to load onboarding tasks"));
  }, [router.query.id]);

  const mark = async (taskId: string, status: "IN_PROGRESS" | "COMPLETE") => {
    try {
      await axios.post(`/api/workspace/${router.query.id}/hr/onboarding`, { taskId, status });
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.error || "Failed to update task");
    }
  };

  return (
    <div className="pagePadding space-y-6">
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Onboarding Checklist</h1>

      <SectionCard title="My Onboarding Tasks">
        <div className="space-y-2">
          {tasks.map((task) => {
            const assignment = task.assignments?.[0];
            const status = assignment?.status || "PENDING";
            return (
              <div key={task.id} className="rounded-lg border border-zinc-200 dark:border-zinc-700 p-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{task.title}</span>
                  <span className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-700">{status}</span>
                </div>
                {task.description && <p className="text-zinc-500 mt-1">{task.description}</p>}
                <div className="mt-3 flex gap-2">
                  <button onClick={() => mark(task.id, "IN_PROGRESS")} className="px-3 py-1.5 rounded bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 text-xs">Start</button>
                  <button onClick={() => mark(task.id, "COMPLETE")} className="px-3 py-1.5 rounded bg-emerald-600 text-white text-xs">Complete</button>
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>
    </div>
  );
};

Onboarding.layout = Workspace;
export default Onboarding;
