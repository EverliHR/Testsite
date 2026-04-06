import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import { toast } from "react-hot-toast";
import type { pageWithLayout } from "@/layoutTypes";
import Workspace from "@/layouts/workspace";
import SectionCard from "@/components/hr/SectionCard";

const Departments: pageWithLayout = () => {
  const router = useRouter();
  const [departments, setDepartments] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [type, setType] = useState<"department" | "team">("department");

  const load = async () => {
    if (!router.query.id) return;
    const res = await axios.get(`/api/workspace/${router.query.id}/hr/departments`);
    setDepartments(res.data.departments || []);
    setTeams(res.data.teams || []);
  };

  useEffect(() => {
    load().catch(() => toast.error("Failed to load departments"));
  }, [router.query.id]);

  const create = async () => {
    try {
      await axios.post(`/api/workspace/${router.query.id}/hr/departments`, { type, name });
      setName("");
      toast.success(`${type === "department" ? "Department" : "Team"} created`);
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.error || "Failed to create");
    }
  };

  return (
    <div className="pagePadding space-y-6">
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Departments & Teams</h1>

      <SectionCard title="Create Structure">
        <div className="flex flex-col md:flex-row gap-3">
          <select value={type} onChange={(e) => setType(e.target.value as any)} className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900">
            <option value="department">Department</option>
            <option value="team">Team</option>
          </select>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="flex-1 h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900" />
          <button onClick={create} className="h-10 px-4 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500">Create</button>
        </div>
      </SectionCard>

      <SectionCard title="Departments">
        <ul className="space-y-2 text-sm">
          {departments.map((department) => (
            <li key={department.id} className="rounded-lg border border-zinc-200 dark:border-zinc-700 p-2">{department.name}</li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard title="Teams">
        <ul className="space-y-2 text-sm">
          {teams.map((team) => (
            <li key={team.id} className="rounded-lg border border-zinc-200 dark:border-zinc-700 p-2">{team.name}</li>
          ))}
        </ul>
      </SectionCard>
    </div>
  );
};

Departments.layout = Workspace;
export default Departments;
