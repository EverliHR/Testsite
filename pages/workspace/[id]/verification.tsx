import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import { toast } from "react-hot-toast";
import type { pageWithLayout } from "@/layoutTypes";
import Workspace from "@/layouts/workspace";

type VerificationStatus = "unverified" | "pending" | "approved" | "rejected";

const statusConfig: Record<VerificationStatus, { title: string; color: string; message: string }> = {
  unverified: {
    title: "Unverified",
    color: "text-zinc-700 dark:text-zinc-300",
    message: "You must submit verification before using the Hub.",
  },
  pending: {
    title: "Pending Review",
    color: "text-amber-700 dark:text-amber-300",
    message: "Your submission is under review by an administrator.",
  },
  approved: {
    title: "Approved",
    color: "text-emerald-700 dark:text-emerald-300",
    message: "You can now access the Hub and place orders.",
  },
  rejected: {
    title: "Rejected",
    color: "text-red-700 dark:text-red-300",
    message: "Please update your details and submit again.",
  },
};

const VerificationCenter: pageWithLayout = () => {
  const router = useRouter();
  const workspaceId = String(router.query.id || "");

  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [status, setStatus] = useState<VerificationStatus>("unverified");
  const [submissionText, setSubmissionText] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [submission, setSubmission] = useState<any>(null);
  const [pendingSubmissions, setPendingSubmissions] = useState<any[]>([]);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  const loadStatus = async () => {
    if (!workspaceId) return;
    const res = await axios.get(`/api/workspace/${workspaceId}/verification`);
    setStatus(res.data.status || "unverified");
    setSubmission(res.data.submission || null);
    setIsAdmin(Boolean(res.data.isAdmin));
  };

  const loadAdminQueue = async () => {
    if (!workspaceId) return;
    try {
      const res = await axios.get(`/api/workspace/${workspaceId}/verification/submissions`, {
        params: { status: "pending" },
      });
      setPendingSubmissions(res.data.submissions || []);
    } catch {
      setPendingSubmissions([]);
    }
  };

  useEffect(() => {
    if (!workspaceId) return;
    setLoading(true);

    Promise.all([loadStatus(), loadAdminQueue()])
      .catch(() => toast.error("Failed to load verification center"))
      .finally(() => setLoading(false));
  }, [workspaceId]);

  const submitVerification = async () => {
    if (!workspaceId) return;
    try {
      const res = await axios.post(`/api/workspace/${workspaceId}/verification`, {
        submissionText,
        evidenceUrl,
      });
      setStatus(res.data.status || "pending");
      toast.success("Verification submitted for review");
      await loadStatus();
      if (isAdmin) await loadAdminQueue();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Failed to submit verification");
    }
  };

  const reviewSubmission = async (submissionId: string, reviewStatus: "approved" | "rejected") => {
    if (!workspaceId) return;
    try {
      await axios.patch(`/api/workspace/${workspaceId}/verification/review`, {
        submissionId,
        status: reviewStatus,
        reviewNotes: reviewNotes[submissionId] || "",
      });
      toast.success(`Submission ${reviewStatus}`);
      await loadAdminQueue();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Failed to review submission");
    }
  };

  const goToHub = () => {
    if (!workspaceId) return;
    router.push(`/workspace/${workspaceId}/hub`);
  };

  const activeStatus = useMemo(() => statusConfig[status], [status]);

  return (
    <div className="pagePadding space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-zinc-500">Access Control</p>
        <h1 className="text-3xl font-semibold text-zinc-900 dark:text-zinc-100 mt-1">Verification Center</h1>
        <p className="text-zinc-500 dark:text-zinc-400 mt-2">Complete identity review to unlock the Hub storefront and checkout.</p>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-5">Loading verification status...</div>
      ) : (
        <>
          <section className="rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-zinc-500">Current status</p>
                <p className={`text-xl font-semibold ${activeStatus.color}`}>{activeStatus.title}</p>
                <p className="text-sm text-zinc-500 mt-1">{activeStatus.message}</p>
              </div>
              {status === "approved" && (
                <button onClick={goToHub} className="h-10 px-4 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500">
                  Open Hub
                </button>
              )}
            </div>

            {submission?.reviewNotes && (
              <div className="mt-4 rounded-lg bg-zinc-100 dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-600 dark:text-zinc-300">
                Review notes: {submission.reviewNotes}
              </div>
            )}
          </section>

          {(status === "unverified" || status === "rejected") && (
            <section className="rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-5 shadow-sm space-y-4">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Submit Verification</h2>
              <textarea
                value={submissionText}
                onChange={(event) => setSubmissionText(event.target.value)}
                rows={5}
                placeholder="Share role, department, and verification details"
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 bg-white dark:bg-zinc-900"
              />
              <input
                value={evidenceUrl}
                onChange={(event) => setEvidenceUrl(event.target.value)}
                placeholder="Evidence URL (optional)"
                className="w-full h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900"
              />
              <button onClick={submitVerification} className="h-10 px-4 rounded-lg bg-indigo-600 text-white hover:bg-indigo-500">
                Submit for Review
              </button>
            </section>
          )}

          {isAdmin && (
            <section className="rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-5 shadow-sm">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Admin Review Queue</h2>
              {pendingSubmissions.length === 0 ? (
                <p className="text-sm text-zinc-500 mt-3">No pending submissions.</p>
              ) : (
                <div className="mt-4 space-y-4">
                  {pendingSubmissions.map((entry) => (
                    <article key={entry.id} className="rounded-xl border border-zinc-200 dark:border-zinc-700 p-4">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">
                        {entry.user?.displayName || entry.user?.username || `User ${entry.userId}`}
                      </p>
                      <p className="text-xs text-zinc-500 mt-1">{entry.user?.email || "No email"}</p>
                      <p className="text-sm mt-3 text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">{entry.submissionText || "No details submitted"}</p>
                      {entry.evidenceUrl && (
                        <a href={entry.evidenceUrl} target="_blank" rel="noreferrer" className="text-sm text-indigo-600 hover:underline mt-2 inline-block">
                          View evidence
                        </a>
                      )}
                      <textarea
                        value={reviewNotes[entry.id] || ""}
                        onChange={(event) =>
                          setReviewNotes((prev) => ({
                            ...prev,
                            [entry.id]: event.target.value,
                          }))
                        }
                        rows={3}
                        placeholder="Admin notes (optional)"
                        className="w-full mt-3 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 bg-white dark:bg-zinc-900"
                      />
                      <div className="flex gap-2 mt-3">
                        <button
                          onClick={() => reviewSubmission(entry.id, "approved")}
                          className="h-9 px-3 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => reviewSubmission(entry.id, "rejected")}
                          className="h-9 px-3 rounded-lg bg-red-600 text-white hover:bg-red-500"
                        >
                          Reject
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
};

VerificationCenter.layout = Workspace;

export default VerificationCenter;
