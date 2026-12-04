export function calculateStudentCompletion(profile, studentProfile, latestCv) {
  const checks = [
    { label: "Full Name", done: Boolean(profile?.full_name?.trim()) },
    { label: "Phone Number", done: Boolean(profile?.phone?.trim()) },
    { label: "City", done: Boolean(studentProfile?.city?.trim()) },
    { label: "University / School", done: Boolean(studentProfile?.university?.trim()) },
    { label: "Degree & Education Level", done: Boolean(studentProfile?.degree?.trim() && studentProfile?.education_level) },
    { label: "Study Field", done: Boolean(studentProfile?.study_field?.trim()) },
    { label: "Preferred Internship Type", done: Boolean(studentProfile?.internship_type) },
    { label: "Skills (at least 3)", done: (studentProfile?.skills?.length || 0) >= 3 },
    { label: "Languages", done: (studentProfile?.languages?.length || 0) >= 1 },
    {
      label: "Experience or Projects",
      done:
        (studentProfile?.experiences?.length || 0) > 0 ||
        (studentProfile?.projects?.length || 0) > 0,
    },
    { label: "Validated PDF CV", done: Boolean(latestCv?.is_valid_cv) },
  ];

  const completedCount = checks.filter((c) => c.done).length;
  const percentage = Math.round((completedCount / checks.length) * 100);
  const missing = checks.filter((c) => !c.done).map((c) => c.label);

  return {
    percentage,
    completedCount,
    totalCount: checks.length,
    checks,
    missing,
  };
}
