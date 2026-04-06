import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import { toast } from "react-hot-toast";
import type { pageWithLayout } from "@/layoutTypes";
import Workspace from "@/layouts/workspace";
import SectionCard from "@/components/hr/SectionCard";

const Cases: pageWithLayout = () => {
  const router = useRouter();
  const [cases, setCases] = useState<any[]>([]);
  const [subjectUserId, setSubjectUserId] = useState("");
  const [category, setCategory] = useState("WARNING");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");

  const load = async () => {
    if (!router.query.id) return;
    const res = await axios.get(`/api/workspace/${router.query.id}/hr/cases`);
    setCases(res.data.cases || []);
  };

  useEffect(() => {
    load().catch(() => toast.error("Failed to load HR cases"));
  }, [router.query.id]);

  const create = async () => {
    try {
      await axios.post(`/api/workspace/${router.query.id}/hr/cases`, {
        subjectUserId: Number(subjectUserId),
        category,
        title,
        details,
      });
      setTitle("");
      setDetails("");
      toast.success("HR case created");
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.error || "Failed to create case");
    }
  };

  return (
    <div className="pagePadding space-y-6">
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">HR Cases & Warnings</h1>

      <SectionCard title="Open New Case">
        <div className="grid md:grid-cols-2 gap-3">
          <input value={subjectUserId} onChange={(e) => setSubjectUserId(e.target.value)} placeholder="Subject user ID" className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900" />
          <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category" className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900" />
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Case title" className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900 md:col-span-2" />
          <textarea value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Details" className="min-h-24 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 bg-white dark:bg-zinc-900 md:col-span-2" />
        </div>
        <button onClick={create} className="mt-3 h-10 px-4 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500">Create Case</button>
      </SectionCard>

      <SectionCard title="Case Log">
        <div className="space-y-2">
          {cases.map((item) => (
            <div key={item.id} className="rounded-lg border border-zinc-200 dark:border-zinc-700 p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-medium">{item.title}</span>
                <span className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-700">{item.status}</span>
              </div>
              <p className="text-zinc-500 mt-1">{item.category} • severity {item.severity}</p>
              <p className="mt-2">{item.details}</p>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
};

Cases.layout = Workspace;
export default Cases;
