import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { useLanguage } from "../../context/LanguageContext";
import { APPLICATION_STATUS_META } from "../../data/constants";

function BarBreakdown({ title, items }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="estage-card p-6 space-y-4">
      <h2 className="font-display text-base font-bold text-navy-950 dark:text-white">
        {title}
      </h2>
      {items.length === 0 ? (
        <p className="text-xs text-slate-500">No data recorded yet.</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-navy-950 dark:text-white">
                  {item.label}
                </span>
                <span className="font-bold text-violet-600 dark:text-violet-300">
                  {item.count}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-lavender-100 dark:bg-navy-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-600 to-blue-500"
                  style={{ width: `${Math.round((item.count / max) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminReportsPage() {
  const { t } = useLanguage();
  const [appsByStatus, setAppsByStatus] = useState([]);
  const [studentsByField, setStudentsByField] = useState([]);
  const [companiesByCity, setCompaniesByCity] = useState([]);

  useEffect(() => {
    if (!supabase) return;
    Promise.all([
      supabase.from("applications").select("status"),
      supabase.from("student_profiles").select("study_field"),
      supabase.from("companies").select("city"),
    ]).then(([apps, students, companies]) => {
      const statusCounts = {};
      (apps.data || []).forEach((a) => {
        const label = APPLICATION_STATUS_META[a.status]?.label || a.status;
        statusCounts[label] = (statusCounts[label] || 0) + 1;
      });
      setAppsByStatus(
        Object.entries(statusCounts).map(([label, count]) => ({ label, count }))
      );

      const fieldCounts = {};
      (students.data || []).forEach((s) => {
        fieldCounts[s.study_field] = (fieldCounts[s.study_field] || 0) + 1;
      });
      setStudentsByField(
        Object.entries(fieldCounts)
          .map(([label, count]) => ({ label, count }))
          .sort((a, b) => b.count - a.count)
      );

      const cityCounts = {};
      (companies.data || []).forEach((c) => {
        cityCounts[c.city] = (cityCounts[c.city] || 0) + 1;
      });
      setCompaniesByCity(
        Object.entries(cityCounts)
          .map(([label, count]) => ({ label, count }))
          .sort((a, b) => b.count - a.count)
      );
    });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
          {t("admin.reportsTitle")}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {t("admin.reportsSubtitle")}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <BarBreakdown title="Applications by Status" items={appsByStatus} />
        <BarBreakdown title="Students by Study Field" items={studentsByField} />
        <BarBreakdown title="Companies by City" items={companiesByCity} />
      </div>
    </div>
  );
}
