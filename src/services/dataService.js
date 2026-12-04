import { supabase } from "../lib/supabase";
import { REFERENCE_MOROCCAN_COMPANIES } from "../data/referenceCompanies";

export async function fetchAllCompanies() {
  if (!supabase) return REFERENCE_MOROCCAN_COMPANIES;

  const { data, error } = await supabase
    .from("companies")
    .select("*")
    .order("is_verified", { ascending: false })
    .order("name", { ascending: true });

  if (error) {
    console.warn("Failed to load companies:", error.message);
    return REFERENCE_MOROCCAN_COMPANIES;
  }

  // If the database table hasn't been seeded with 002_seed_reference_companies.sql yet,
  // merge in reference profiles clearly flagged as reference directory samples.
  if (!data || data.length === 0) {
    return REFERENCE_MOROCCAN_COMPANIES;
  }

  return data;
}

export async function fetchCompanyById(companyId) {
  if (!companyId) return null;

  const refMatch = REFERENCE_MOROCCAN_COMPANIES.find(
    (c) => c.id === companyId || c.slug === companyId
  );

  if (!supabase || companyId.startsWith("ref-")) {
    return refMatch || null;
  }

  const { data, error } = await supabase
    .from("companies")
    .select("*")
    .eq("id", companyId)
    .maybeSingle();

  if (error) return refMatch || null;
  return data || refMatch || null;
}

export async function fetchActiveOffers(companyId = null) {
  if (!supabase) return [];

  let query = supabase
    .from("internship_offers")
    .select("*, company:companies(id, name, city, industry, logo_url, is_verified)")
    .eq("status", "active")
    .order("created_at", { ascending: false });

  if (companyId && !companyId.startsWith("ref-")) {
    query = query.eq("company_id", companyId);
  } else if (companyId?.startsWith("ref-")) {
    return [];
  }

  const { data, error } = await query;
  if (error) {
    console.warn("Failed to load offers:", error.message);
    return [];
  }
  return data || [];
}

export async function fetchSavedCompanyIds(studentId) {
  if (!supabase || !studentId) return [];
  const { data, error } = await supabase
    .from("saved_companies")
    .select("company_id")
    .eq("student_id", studentId);
  if (error) return [];
  return (data || []).map((r) => r.company_id);
}

export async function toggleSavedCompany(studentId, companyId, currentlySaved) {
  if (!supabase || !studentId || companyId.startsWith("ref-")) {
    return {
      error: companyId.startsWith("ref-")
        ? new Error(
            "Seed the companies table in Supabase (002_seed_reference_companies.sql) to persist favorites for directory companies."
          )
        : new Error("Not authenticated"),
    };
  }

  if (currentlySaved) {
    return supabase
      .from("saved_companies")
      .delete()
      .eq("student_id", studentId)
      .eq("company_id", companyId);
  }

  return supabase
    .from("saved_companies")
    .insert({ student_id: studentId, company_id: companyId });
}

export async function fetchStudentApplications(studentId) {
  if (!supabase || !studentId) return [];
  const { data, error } = await supabase
    .from("applications")
    .select(
      "*, company:companies(id, name, city, industry, logo_url, website, is_verified), offer:internship_offers(id, title, internship_type)"
    )
    .eq("student_id", studentId)
    .order("created_at", { ascending: false });

  if (error) {
    console.warn("Failed to fetch applications:", error.message);
    return [];
  }
  return data || [];
}

export async function fetchNotifications(userId) {
  if (!supabase || !userId) return [];
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) return [];
  return data || [];
}

export async function markNotificationRead(notificationId) {
  if (!supabase || !notificationId) return;
  return supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId);
}

export async function markAllNotificationsRead(userId) {
  if (!supabase || !userId) return;
  return supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", userId)
    .eq("is_read", false);
}

export async function uploadCvToStorage(userId, file) {
  if (!supabase || !userId) {
    throw new Error("Authentication required to upload CV.");
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${userId}/${Date.now()}_${safeName}`;
  const { error } = await supabase.storage.from("cvs").upload(path, file, {
    contentType: "application/pdf",
    upsert: false,
  });
  if (error) throw error;
  return path;
}

export async function getCvSignedUrl(cvPath) {
  if (!supabase || !cvPath) return null;
  const { data, error } = await supabase.storage
    .from("cvs")
    .createSignedUrl(cvPath, 300);
  if (error) throw error;
  return data?.signedUrl || null;
}

export async function uploadPublicImage(bucket, userId, file) {
  if (!supabase || !userId) throw new Error("Authentication required.");
  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  const path = `${userId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type,
    upsert: true,
  });
  if (error) throw error;
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}
