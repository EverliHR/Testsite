import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import { toast } from "react-hot-toast";
import type { pageWithLayout } from "@/layoutTypes";
import Workspace from "@/layouts/workspace";
import SectionCard from "@/components/hr/SectionCard";

const Leave: pageWithLayout = () => {
  const router = useRouter();
  const [requests, setRequests] = useState<any[]>([]);
  const [leaveType, setLeaveType] = useState("Vacation");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");

  const load = async () => {
    if (!router.query.id) return;
    const res = await axios.get(`/api/workspace/${router.query.id}/hr/leave`);
    setRequests(res.data.requests || []);
  };

  useEffect(() => {
    load().catch(() => toast.error("Failed to load leave requests"));
  }, [router.query.id]);

  const submit = async () => {
    try {
      await axios.post(`/api/workspace/${router.query.id}/hr/leave`, {
        leaveType,
        startDate,
        endDate,
        reason,
      });
      setReason("");
      toast.success("Leave request submitted");
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.error || "Failed to submit request");
    }
  };

  const review = async (id: string, status: "APPROVED" | "REJECTED") => {
    try {
      await axios.patch(`/api/workspace/${router.query.id}/hr/leave`, { id, status });
      toast.success(`Request ${status.toLowerCase()}`);
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.error || "Failed to update leave request");
    }
  };

  return (
    <div className="pagePadding space-y-6">
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Leave Management</h1>

      <SectionCard title="Request Leave">
        <div className="grid md:grid-cols-4 gap-3">
          <input value={leaveType} onChange={(e) => setLeaveType(e.target.value)} className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900" placeholder="Type" />
          <input value={startDate} onChange={(e) => setStartDate(e.target.value)} type="date" className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900" />
          <input value={endDate} onChange={(e) => setEndDate(e.target.value)} type="date" className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900" />
          <button onClick={submit} className="h-10 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500">Submit</button>
        </div>
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} className="mt-3 w-full min-h-20 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 bg-white dark:bg-zinc-900" placeholder="Reason" />
      </SectionCard>

      <SectionCard title="Requests">
        <div className="space-y-2 text-sm">
          {requests.map((request) => (
            <div key={request.id} className="rounded-lg border border-zinc-200 dark:border-zinc-700 p-3">
              <div className="flex items-center justify-between">
                <span className="font-medium">{request.user?.displayName || request.user?.username || "Employee"}</span>
                <span className="text-xs px-2 py-1 rounded bg-zinc-100 dark:bg-zinc-700">{request.status}</span>
              </div>
              <p className="text-zinc-500 mt-1">{request.leaveType} • {new Date(request.startDate).toLocaleDateString()} to {new Date(request.endDate).toLocaleDateString()}</p>
              {request.reason && <p className="mt-2">{request.reason}</p>}
              {request.status === "PENDING" && (
                <div className="flex gap-2 mt-3">
                  <button onClick={() => review(request.id, "APPROVED")} className="px-3 py-1.5 rounded bg-emerald-600 text-white text-xs">Approve</button>
                  <button onClick={() => review(request.id, "REJECTED")} className="px-3 py-1.5 rounded bg-red-600 text-white text-xs">Reject</button>
                </div>
              )}
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
};

Leave.layout = Workspace;
export default Leave;
