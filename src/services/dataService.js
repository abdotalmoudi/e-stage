import { supabase } from "../lib/supabase";
import { REFERENCE_MOROCCAN_COMPANIES } from "../data/referenceCompanies";
import {
  COMPANY_SECTORS,
  MOROCCO_CITIES,
  MOROCCO_REGIONS,
} from "../data/constants";

export async function fetchAllCompanies() {
  if (!supabase) return REFERENCE_MOROCCAN_COMPANIES;

  const { data, error } = await supabase
    .from("companies")
    .select("*, sector:sectors(slug, name_en, name_fr, name_ar, color_hex), region_obj:regions(code, name_en, name_fr, name_ar)")
    .order("is_verified", { ascending: false })
    .order("name", { ascending: true });

  if (error) {
    console.warn("Failed to load companies:", error.message);
    return REFERENCE_MOROCCAN_COMPANIES;
  }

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
    .select("*, sector:sectors(slug, name_en, name_fr, name_ar, color_hex), region_obj:regions(code, name_en, name_fr, name_ar)")
    .eq("id", companyId)
    .maybeSingle();

  if (error) return refMatch || null;
  return data || refMatch || null;
}

export async function fetchTaxonomies() {
  if (!supabase) {
    return {
      regions: MOROCCO_REGIONS.map((r) => ({
        id: r.code,
        code: r.code,
        name_en: r.en,
        name_fr: r.fr,
        name_ar: r.ar,
      })),
      cities: MOROCCO_CITIES.map((name) => ({ id: name, name, name_fr: name, name_ar: name })),
      sectors: COMPANY_SECTORS.map((s) => ({
        id: s.slug,
        slug: s.slug,
        name_en: s.en,
        name_fr: s.fr,
        name_ar: s.ar,
        color_hex: s.color,
      })),
    };
  }

  const [{ data: regions }, { data: cities }, { data: sectors }] =
    await Promise.all([
      supabase.from("regions").select("*").order("code"),
      supabase.from("cities").select("*").order("name"),
      supabase.from("sectors").select("*").order("name_en"),
    ]);

  return {
    regions: regions || [],
    cities: cities || [],
    sectors: sectors || [],
  };
}

export async function fetchSkillsAndCareerPaths() {
  if (!supabase) return { skills: [], careerPaths: [] };
  const [{ data: skills }, { data: careerPaths }] = await Promise.all([
    supabase.from("skills").select("*").order("name"),
    supabase.from("career_paths").select("*").order("title_en"),
  ]);
  return {
    skills: skills || [],
    careerPaths: careerPaths || [],
  };
}

export async function fetchActiveOffers(companyId = null) {
  if (!supabase) return [];

  let query = supabase
    .from("internship_offers")
    .select("*, company:companies(id, name, city, industry, logo_url, is_verified, verification_status)")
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
            "Run the database seed migrations in Supabase to persist saved directory companies."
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

export async function fetchPremiumCompanyContact(companyId) {
  if (!supabase || !companyId || companyId.startsWith("ref-")) {
    return { authorized: false, reason: "not_seeded" };
  }
  const { data, error } = await supabase.rpc("get_premium_company_contact", {
    p_company_id: companyId,
  });
  if (error) {
    return { authorized: false, reason: error.message };
  }
  return data || { authorized: false };
}

// ============================================================================
// APPLICATION TRACKING SYSTEM (ATS)
// ============================================================================
export async function fetchStudentApplications(studentId) {
  if (!supabase || !studentId) return [];
  const { data, error } = await supabase
    .from("applications")
    .select(
      "*, company:companies(id, name, city, region, industry, logo_url, website, is_verified, verification_status), offer:internship_offers(id, title, internship_type)"
    )
    .eq("student_id", studentId)
    .order("created_at", { ascending: false });

  if (error) {
    console.warn("Failed to fetch applications:", error.message);
    return [];
  }
  return data || [];
}

export async function fetchApplicationHistory(applicationId) {
  if (!supabase || !applicationId) return [];
  const { data } = await supabase
    .from("application_history")
    .select("*")
    .eq("application_id", applicationId)
    .order("created_at", { ascending: false });
  return data || [];
}

export async function createTrackedApplication(payload) {
  if (!supabase) return { error: new Error("Supabase not configured") };
  return supabase.from("applications").insert(payload).select("*").single();
}

export async function updateTrackedApplication(appId, patch) {
  if (!supabase || !appId) return { error: new Error("Invalid application") };
  return supabase.from("applications").update(patch).eq("id", appId).select("*").single();
}

export async function deleteTrackedApplication(appId) {
  if (!supabase || !appId) return { error: new Error("Invalid application") };
  return supabase.from("applications").delete().eq("id", appId);
}

// ============================================================================
// CAREER PASSPORT, SKILL LEARNING & INTERVIEW SIMULATOR
// ============================================================================
export async function fetchSkillLearningProgress(studentId) {
  if (!supabase || !studentId) return [];
  const { data } = await supabase
    .from("skill_learning_progress")
    .select("*")
    .eq("student_id", studentId);
  return data || [];
}

export async function upsertSkillLearningProgress(studentId, payload) {
  if (!supabase || !studentId) return { error: new Error("Not authenticated") };
  return supabase
    .from("skill_learning_progress")
    .upsert(
      {
        student_id: studentId,
        ...payload,
      },
      { onConflict: "student_id,skill_name" }
    )
    .select("*")
    .single();
}

export async function fetchInterviewSessions(studentId) {
  if (!supabase || !studentId) return [];
  const { data } = await supabase
    .from("interview_sessions")
    .select("*, responses:interview_responses(*)")
    .eq("student_id", studentId)
    .order("created_at", { ascending: false });
  return data || [];
}

export async function saveCareerPassport(studentId, passportData) {
  if (!supabase || !studentId) return { error: new Error("Not authenticated") };
  return supabase
    .from("career_passports")
    .upsert(
      {
        student_id: studentId,
        ...passportData,
        calculated_at: new Date().toISOString(),
      },
      { onConflict: "student_id" }
    )
    .select("*")
    .single();
}

// ============================================================================
// SUPPORT TICKETS & NOTIFICATIONS
// ============================================================================
export async function fetchSupportTickets(userId = null, isAdmin = false) {
  if (!supabase) return [];
  let q = supabase
    .from("support_tickets")
    .select("*, author:profiles!support_tickets_user_id_fkey(full_name, email, role)")
    .order("created_at", { ascending: false });
  if (!isAdmin && userId) {
    q = q.eq("user_id", userId);
  }
  const { data } = await q;
  return data || [];
}

export async function fetchTicketMessages(ticketId) {
  if (!supabase || !ticketId) return [];
  const { data } = await supabase
    .from("support_ticket_messages")
    .select("*, sender:profiles(full_name, role)")
    .eq("ticket_id", ticketId)
    .order("created_at", { ascending: true });
  return data || [];
}

export async function uploadSupportAttachment(userId, file) {
  if (!supabase || !userId) throw new Error("Authentication required.");
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Attachment exceeds 5 MB limit.");
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${userId}/${Date.now()}_${safeName}`;
  const { error } = await supabase.storage
    .from("support-attachments")
    .upload(path, file, { contentType: file.type || "application/octet-stream" });
  if (error) throw error;
  return path;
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
