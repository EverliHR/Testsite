import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import { toast } from "react-hot-toast";
import type { pageWithLayout } from "@/layoutTypes";
import Workspace from "@/layouts/workspace";
import SectionCard from "@/components/hr/SectionCard";

const Reviews: pageWithLayout = () => {
  const router = useRouter();
  const [reviews, setReviews] = useState<any[]>([]);
  const [employeeId, setEmployeeId] = useState("");
  const [rating, setRating] = useState(3);
  const [summary, setSummary] = useState("");

  const load = async () => {
    if (!router.query.id) return;
    const res = await axios.get(`/api/workspace/${router.query.id}/hr/reviews`);
    setReviews(res.data.reviews || []);
  };

  useEffect(() => {
    load().catch(() => toast.error("Failed to load reviews"));
  }, [router.query.id]);

  const create = async () => {
    try {
      await axios.post(`/api/workspace/${router.query.id}/hr/reviews`, {
        employeeId: Number(employeeId),
        rating,
        summary,
      });
      setSummary("");
      toast.success("Review saved");
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.error || "Failed to save review");
    }
  };

  return (
    <div className="pagePadding space-y-6">
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Performance Reviews</h1>

      <SectionCard title="Create Review">
        <div className="grid md:grid-cols-4 gap-3">
          <input value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} placeholder="Employee ID" className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900" />
          <input value={rating} onChange={(e) => setRating(Number(e.target.value))} type="number" min={1} max={5} className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900" />
          <input value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Summary" className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900 md:col-span-2" />
        </div>
        <button onClick={create} className="mt-3 h-10 px-4 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500">Save Review</button>
      </SectionCard>

      <SectionCard title="Recent Reviews">
        <div className="space-y-2">
          {reviews.map((review) => (
            <div key={review.id} className="rounded-lg border border-zinc-200 dark:border-zinc-700 p-3 text-sm">
              <div className="flex items-center justify-between">
                <span>{review.employee?.displayName || review.employee?.username || review.employeeId}</span>
                <span className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-700">{review.rating}/5</span>
              </div>
              <p className="mt-2">{review.summary}</p>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
};

Reviews.layout = Workspace;
export default Reviews;
