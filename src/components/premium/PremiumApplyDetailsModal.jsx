import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Crown,
  ExternalLink,
  Headphones,
  Mail,
  Phone,
  Send,
} from "lucide-react";
import { OFFICIAL_SUPPORT_EMAIL, OFFICIAL_SUPPORT_MAILTO } from "../../data/constants";
import { fetchPremiumCompanyContact } from "../../services/dataService";
import { Modal, CompanyAvatar, Badge } from "../ui/Primitives";

export default function PremiumApplyDetailsModal({
  open,
  company,
  onClose,
  onSupport,
  onStartWizard,
}) {
  const [copied, setCopied] = useState(false);
  const [contactData, setContactData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !company?.id) return;
    let active = true;
    setLoading(true);
    fetchPremiumCompanyContact(company.id).then((res) => {
      if (!active) return;
      setContactData(res);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [open, company?.id]);

  if (!company) return null;

  const email = contactData?.authorized ? contactData.recruitment_email : null;
  const hrPhone = contactData?.authorized ? contactData.hr_phone : null;
  const careersUrl =
    (contactData?.authorized && contactData.careers_url) ||
    company.careers_url ||
    company.website;

  const copyEmail = async () => {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const subject = encodeURIComponent(`Internship Application - ${company.name}`);
  const body = encodeURIComponent(
    `Dear ${contactData?.hr_contact_name || company.hr_contact_name || "Recruitment Team"},\n\nI am writing to express my interest in an internship opportunity at ${company.name}.\n\nPlease find my CV and cover letter attached for your review.\n\nBest regards`
  );

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-xl">
      <div className="-mt-4">
        <div className="flex items-center gap-4">
          <CompanyAvatar company={company} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-navy-950 dark:text-white">
                {company.name}
              </h2>
              <Badge variant="emerald">
                <Crown className="h-3 w-3" />
                Premium Access Unlocked
              </Badge>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {company.industry} · {company.city}
            </p>
          </div>
        </div>

        {/* Official Recruitment Contact */}
        <div className="mt-5 rounded-2xl border border-violet-200 bg-lavender-50 p-5 dark:border-navy-700 dark:bg-navy-850">
          <h3 className="font-display text-sm font-bold text-navy-950 dark:text-white">
            Official Recruitment Contact
          </h3>

          {loading ? (
            <p className="mt-3 text-xs text-slate-500">Verifying server-side entitlement...</p>
          ) : (
            <>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">
                    HR Contact
                  </p>
                  <p className="text-sm font-semibold text-navy-950 dark:text-white">
                    {contactData?.hr_contact_name || company.hr_contact_name || "Recruitment Team"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">
                    Department
                  </p>
                  <p className="text-sm font-semibold text-navy-950 dark:text-white">
                    {contactData?.department || company.department || "Human Resources"}
                  </p>
                </div>
              </div>

              {hrPhone && (
                <div className="mt-3 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <Phone className="h-3.5 w-3.5 text-violet-600" />
                  <span className="font-mono font-semibold">{hrPhone}</span>
                </div>
              )}

              <div className="mt-4">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">
                  Verified Official Recruitment Email
                </p>
                {email ? (
                  <div className="mt-1.5 space-y-2.5">
                    <p className="break-all font-mono text-sm font-semibold text-violet-700 dark:text-violet-300">
                      {email}
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={copyEmail}
                        className="estage-btn-secondary w-full"
                      >
                        {copied ? (
                          <>
                            <Check className="h-4 w-4 text-emerald-600" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4" />
                            <span>Copy Email</span>
                          </>
                        )}
                      </button>
                      <a
                        href={`mailto:${email}?subject=${subject}&body=${body}`}
                        className="estage-btn-primary w-full"
                      >
                        <Mail className="h-4 w-4" />
                        <span>Email Directly</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="mt-2 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-semibold">
                        No verified recruitment email on file yet
                      </p>
                      <p className="mt-0.5">
                        E-STAGE never fabricates unverified company emails. Use the official website/careers portal below or submit via the in-platform workflow.
                      </p>
                      {careersUrl && (
                        <a
                          href={careersUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1 font-semibold underline"
                        >
                          Official Careers / Website <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 rounded-xl border border-lavender-200 bg-white p-3 text-[11px] text-slate-600 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-300">
                <strong>Outreach Tip:</strong> Attach your PDF CV, mention your target internship track (e.g., PFE 4–6 months) and graduation year in the subject line, and log your outreach in the ATS tracker.
              </div>
            </>
          )}
        </div>

        {/* Submit Premium Application In-Platform */}
        {onStartWizard && (
          <button
            type="button"
            onClick={() => {
              onClose?.();
              onStartWizard(company);
            }}
            className="estage-btn-primary mt-4 w-full py-3"
          >
            <Send className="h-4 w-4" />
            <span>Launch In-Platform Application Workflow</span>
          </button>
        )}

        {/* Priority Support */}
        <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800/40 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Headphones className="h-4 w-4 text-emerald-700 dark:text-emerald-300" />
              <h4 className="font-display text-sm font-bold text-navy-950 dark:text-white">
                E-STAGE Support Desk
              </h4>
            </div>
            <Badge variant="emerald">AI & Human</Badge>
          </div>
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
            Need help tailoring your outreach for {company.name}? Reach us at{" "}
            <a href={OFFICIAL_SUPPORT_MAILTO} className="font-semibold underline">
              {OFFICIAL_SUPPORT_EMAIL}
            </a>{" "}
            or open E-STAGE AI Support.
          </p>
          {onSupport && (
            <button
              type="button"
              onClick={onSupport}
              className="mt-3 w-full rounded-xl border border-emerald-600 px-4 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
            >
              Open Support Assistant
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
