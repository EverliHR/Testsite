import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import { toast } from "react-hot-toast";
import type { pageWithLayout } from "@/layoutTypes";
import Workspace from "@/layouts/workspace";
import SectionCard from "@/components/hr/SectionCard";

const Employees: pageWithLayout = () => {
  const router = useRouter();
  const [employees, setEmployees] = useState<any[]>([]);
  const [email, setEmail] = useState("");

  const load = async () => {
    if (!router.query.id) return;
    const res = await axios.get(`/api/workspace/${router.query.id}/hr/employees`);
    setEmployees(res.data.employees || []);
  };

  useEffect(() => {
    load().catch(() => toast.error("Failed to load employees"));
  }, [router.query.id]);

  const invite = async () => {
    try {
      await axios.post(`/api/workspace/${router.query.id}/hr/employees`, { email });
      setEmail("");
      toast.success("Employee added to organization");
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.error || "Failed to add employee");
    }
  };

  return (
    <div className="pagePadding space-y-6">
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Employee Directory</h1>

      <SectionCard title="Invite Existing User" description="Users can sign in with Discord or Roblox first, then be added to this organization.">
        <div className="flex gap-3">
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="employee@company.com"
            className="flex-1 h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900"
          />
          <button onClick={invite} className="px-4 h-10 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500">
            Add Employee
          </button>
        </div>
      </SectionCard>

      <SectionCard title="Team Members">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b border-zinc-200 dark:border-zinc-700">
                <th className="py-2">Name</th>
                <th>Email</th>
                <th>Title</th>
                <th>Employment</th>
                <th>Admin</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((employee) => (
                <tr key={employee.userId} className="border-b border-zinc-100 dark:border-zinc-800">
                  <td className="py-2">{employee.name}</td>
                  <td>{employee.email || "-"}</td>
                  <td>{employee.jobTitle || "Employee"}</td>
                  <td>{employee.employmentType || "-"}</td>
                  <td>{employee.isAdmin ? "Yes" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
};

Employees.layout = Workspace;
export default Employees;
