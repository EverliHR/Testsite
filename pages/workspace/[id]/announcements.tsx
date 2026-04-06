import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import { toast } from "react-hot-toast";
import type { pageWithLayout } from "@/layoutTypes";
import Workspace from "@/layouts/workspace";
import SectionCard from "@/components/hr/SectionCard";

const Announcements: pageWithLayout = () => {
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const load = async () => {
    if (!router.query.id) return;
    const res = await axios.get(`/api/workspace/${router.query.id}/hr/announcements`);
    setItems(res.data.announcements || []);
  };

  useEffect(() => {
    load().catch(() => toast.error("Failed to load announcements"));
  }, [router.query.id]);

  const post = async () => {
    try {
      await axios.post(`/api/workspace/${router.query.id}/hr/announcements`, { title, content, isPinned: false });
      setTitle("");
      setContent("");
      toast.success("Announcement published");
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.error || "Failed to publish announcement");
    }
  };

  return (
    <div className="pagePadding space-y-6">
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Announcements</h1>

      <SectionCard title="New Announcement">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="w-full h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900" />
        <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Message" className="mt-3 w-full min-h-24 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 bg-white dark:bg-zinc-900" />
        <button onClick={post} className="mt-3 h-10 px-4 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500">Publish</button>
      </SectionCard>

      <SectionCard title="Recent Announcements">
        <div className="space-y-3">
          {items.map((item) => (
            <article key={item.id} className="rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
              <h3 className="font-semibold">{item.title}</h3>
              <p className="text-sm text-zinc-500 mt-1">{new Date(item.publishedAt).toLocaleString()} • {item.author?.displayName || item.author?.username || "HR"}</p>
              <p className="mt-2 text-sm whitespace-pre-line">{item.content}</p>
            </article>
          ))}
        </div>
      </SectionCard>
    </div>
  );
};

Announcements.layout = Workspace;
export default Announcements;
