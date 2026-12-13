import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  History,
  MessageSquare,
  Play,
  Send,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { COMPANY_SECTORS } from "../../data/constants";
import { supabase } from "../../lib/supabase";
import { fetchInterviewSessions } from "../../services/dataService";
import { Badge } from "../../components/ui/Primitives";

export default function InterviewSimulatorPage() {
  const { user, studentProfile, latestCv } = useAuth();
  const { lang, t } = useLanguage();

  const [mode, setMode] = useState("technical");
  const [sector, setSector] = useState(COMPANY_SECTORS[0].en);
  const [targetRole, setTargetRole] = useState("PFE Software Engineering Intern");
  const [sessionLang, setSessionLang] = useState(lang);

  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answer, setAnswer] = useState("");
  const [responses, setResponses] = useState([]);

  const [loading, setLoading] = useState(false);
  const [configRequiredMsg, setConfigRequiredMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!user?.id) return;
    fetchInterviewSessions(user.id).then(setSessions);
  }, [user?.id]);

  const callEdge = async (payload) => {
    if (!supabase) throw new Error("Supabase is not configured.");
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) throw new Error("Authentication required.");

    const fnUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/interview-evaluate`;
    const res = await fetch(fnUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));
    if (res.status === 503 || data?.configured === false) {
      return { configured: false, error: data?.error };
    }
    if (!res.ok) {
      throw new Error(data?.error || `Request failed (${res.status})`);
    }
    return { configured: true, ...data };
  };

  const handleStartSession = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setConfigRequiredMsg("");
    setLoading(true);

    try {
      const mergedSkills = Array.from(
        new Set([
          ...(studentProfile?.skills || []),
          ...(latestCv?.extracted_skills || []),
        ])
      );

      const res = await callEdge({
        action: "generate_questions",
        mode,
        sector,
        targetRole,
        language: sessionLang,
        skills: mergedSkills,
      });

      if (!res.configured) {
        setConfigRequiredMsg(
          res.error || t("interview.configRequiredDesc")
        );
        setLoading(false);
        return;
      }

      const qs = res.questions || [];
      if (qs.length === 0) {
        throw new Error("No questions returned by AI provider.");
      }

      const { data: created, error: dbErr } = await supabase
        .from("interview_sessions")
        .insert({
          student_id: user.id,
          mode,
          sector_slug: sector,
          target_role: targetRole.trim(),
          language: sessionLang,
          status: "in_progress",
          ai_provider: res.provider || "",
        })
        .select("*")
        .single();

      if (dbErr) throw dbErr;

      setActiveSession(created);
      setQuestions(qs);
      setCurrentIdx(0);
      setResponses([]);
      setAnswer("");
    } catch (err) {
      setErrorMsg(
        err.message?.includes("Failed to fetch")
          ? t("interview.configRequiredDesc")
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();
    if (!activeSession || answer.trim().length < 10) {
      return setErrorMsg("Please write at least 10 characters for your answer.");
    }

    setErrorMsg("");
    setLoading(true);
    const currentQ = questions[currentIdx];

    try {
      const res = await callEdge({
        action: "evaluate_answer",
        mode: activeSession.mode,
        questionText: currentQ.question,
        userAnswer: answer.trim(),
        targetRole: activeSession.target_role,
        language: activeSession.language,
      });

      if (!res.configured) {
        setConfigRequiredMsg(res.error || t("interview.configRequiredDesc"));
        setLoading(false);
        return;
      }

      const { data: savedResp, error: respErr } = await supabase
        .from("interview_responses")
        .insert({
          session_id: activeSession.id,
          student_id: user.id,
          question_index: currentIdx + 1,
          question_text: currentQ.question,
          user_answer: answer.trim(),
          score: res.score,
          feedback: res.feedback,
          strengths: res.strengths || [],
          improvements: res.improvements || [],
          evaluated_by_ai: true,
        })
        .select("*")
        .single();

      if (respErr) throw respErr;

      const updatedResponses = [...responses, savedResp];
      setResponses(updatedResponses);
      setAnswer("");

      if (currentIdx + 1 < questions.length) {
        setCurrentIdx(currentIdx + 1);
      } else {
        const avgScore = Math.round(
          updatedResponses.reduce((acc, r) => acc + (r.score || 0), 0) /
            updatedResponses.length
        );
        const { data: completedSession } = await supabase
          .from("interview_sessions")
          .update({
            status: "completed",
            overall_score: avgScore,
            summary_feedback: `Completed ${updatedResponses.length} questions with an average evaluated score of ${avgScore}%.`,
            completed_at: new Date().toISOString(),
          })
          .eq("id", activeSession.id)
          .select("*")
          .single();

        setActiveSession(completedSession || { ...activeSession, status: "completed", overall_score: avgScore });
        fetchInterviewSessions(user.id).then(setSessions);
      }
    } catch (err) {
      setErrorMsg(err.message || "Failed to evaluate response.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
          {t("interview.title")}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {t("interview.subtitle")}
        </p>
      </div>

      {configRequiredMsg && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-xs text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <h2 className="font-display text-sm font-bold">
                {t("interview.configRequiredTitle")}
              </h2>
              <p className="mt-1 leading-relaxed">{configRequiredMsg}</p>
            </div>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700 dark:border-rose-800/40 dark:bg-rose-950/30 dark:text-rose-200">
          {errorMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Simulator Workspace */}
        <div className="estage-card p-6 space-y-5">
          {!activeSession ? (
            <form onSubmit={handleStartSession} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setMode("technical")}
                  className={`rounded-2xl border-2 p-4 text-left transition ${
                    mode === "technical"
                      ? "border-violet-600 bg-violet-50/70 dark:border-violet-400 dark:bg-violet-950/30"
                      : "border-lavender-200 dark:border-navy-700"
                  }`}
                >
                  <p className="font-display text-sm font-bold text-navy-950 dark:text-white">
                    {t("interview.technicalMode")}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Architecture, problem solving, tools, and practical engineering scenarios.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setMode("hr")}
                  className={`rounded-2xl border-2 p-4 text-left transition ${
                    mode === "hr"
                      ? "border-violet-600 bg-violet-50/70 dark:border-violet-400 dark:bg-violet-950/30"
                      : "border-lavender-200 dark:border-navy-700"
                  }`}
                >
                  <p className="font-display text-sm font-bold text-navy-950 dark:text-white">
                    {t("interview.hrMode")}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Motivation, STAR behavioral examples, teamwork, and PFE career goals.
                  </p>
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold">
                    {t("interview.targetRole")}
                  </label>
                  <input
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    className="estage-input"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    {t("interview.sessionLang")}
                  </label>
                  <select
                    value={sessionLang}
                    onChange={(e) => setSessionLang(e.target.value)}
                    className="estage-input"
                  >
                    <option value="en">English</option>
                    <option value="fr">Français</option>
                    <option value="ar">العربية</option>
                    <option value="darija">Moroccan Darija</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {t("interview.selectSector")}
                </label>
                <select
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  className="estage-input"
                >
                  {COMPANY_SECTORS.map((s) => (
                    <option key={s.slug} value={s.en}>
                      {s.en}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="estage-btn-primary w-full py-3"
              >
                <Play className="h-4 w-4" />
                <span>{loading ? t("common.loading") : t("interview.startSession")}</span>
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-lavender-100 pb-3 dark:border-navy-800">
                <div>
                  <Badge variant="violet">
                    {activeSession.mode.toUpperCase()} · {activeSession.language.toUpperCase()}
                  </Badge>
                  <h2 className="mt-1 font-display text-base font-bold text-navy-950 dark:text-white">
                    {activeSession.target_role}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSession(null);
                    setQuestions([]);
                    setResponses([]);
                  }}
                  className="estage-btn-secondary !px-3 !py-1.5 text-xs"
                >
                  New Session
                </button>
              </div>

              {activeSession.status !== "completed" && questions[currentIdx] && (
                <form onSubmit={handleSubmitAnswer} className="space-y-4">
                  <div className="rounded-2xl border border-violet-200 bg-violet-50/70 p-4 dark:border-violet-800/40 dark:bg-violet-950/30">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                      Question {currentIdx + 1} of {questions.length}
                    </p>
                    <p className="mt-1.5 text-sm font-semibold text-navy-950 dark:text-white">
                      {questions[currentIdx].question}
                    </p>
                  </div>

                  <textarea
                    rows={5}
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Write your structured interview answer..."
                    className="estage-input"
                    required
                  />

                  <button
                    type="submit"
                    disabled={loading}
                    className="estage-btn-primary w-full"
                  >
                    <Send className="h-4 w-4" />
                    <span>{loading ? t("common.loading") : t("interview.submitAnswer")}</span>
                  </button>
                </form>
              )}

              {activeSession.status === "completed" && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-xs text-emerald-900 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-200">
                  <div className="flex items-center gap-2 font-display text-base font-bold">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    <span>Session Completed — Overall Score: {activeSession.overall_score}%</span>
                  </div>
                  <p className="mt-1">{activeSession.summary_feedback}</p>
                </div>
              )}

              {/* Evaluated Responses in Current Session */}
              {responses.length > 0 && (
                <div className="space-y-3">
                  {responses.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-2xl border border-lavender-200 p-4 text-xs dark:border-navy-700"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-navy-950 dark:text-white">
                          Q{r.question_index}: {r.question_text}
                        </p>
                        <Badge variant={r.score >= 70 ? "emerald" : "amber"}>
                          {r.score}%
                        </Badge>
                      </div>
                      <p className="mt-2 text-slate-600 dark:text-slate-300">
                        {r.feedback}
                      </p>
                      {r.improvements?.length > 0 && (
                        <ul className="mt-2 list-disc space-y-0.5 ps-4 text-slate-500">
                          {r.improvements.map((imp, i) => (
                            <li key={i}>{imp}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Interview History */}
        <aside className="estage-card p-6 space-y-4">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-navy-950 dark:text-white">
            <History className="h-4 w-4 text-violet-600" />
            {t("interview.historyTitle")}
          </h2>

          {sessions.length === 0 ? (
            <div className="rounded-xl bg-lavender-50 p-4 text-center text-xs text-slate-500 dark:bg-navy-850">
              <MessageSquare className="mx-auto mb-2 h-6 w-6 text-slate-400" />
              No evaluated interview sessions recorded yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-lavender-200 p-3.5 text-xs dark:border-navy-700"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-navy-950 dark:text-white">
                      {s.target_role}
                    </span>
                    {typeof s.overall_score === "number" ? (
                      <Badge variant={s.overall_score >= 70 ? "emerald" : "blue"}>
                        {s.overall_score}%
                      </Badge>
                    ) : (
                      <Badge variant="neutral">{s.status}</Badge>
                    )}
                  </div>
                  <p className="mt-1 text-slate-500">
                    {s.mode.toUpperCase()} · {new Date(s.created_at).toLocaleDateString()} ·{" "}
                    {s.responses?.length || 0} answers
                  </p>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
