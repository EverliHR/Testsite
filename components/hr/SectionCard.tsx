import React from "react";

type Props = {
  title: string;
  description?: string;
  children: React.ReactNode;
};

export default function SectionCard({ title, description, children }: Props) {
  return (
    <section className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl p-5 shadow-sm">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{title}</h2>
        {description && <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{description}</p>}
      </div>
      {children}
    </section>
  );
}
