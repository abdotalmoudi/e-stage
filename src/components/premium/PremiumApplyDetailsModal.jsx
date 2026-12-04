import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Crown,
  ExternalLink,
  Headphones,
  Mail,
  Send,
} from "lucide-react";
import { Modal, CompanyAvatar, Badge } from "../ui/Primitives";

export default function PremiumApplyDetailsModal({
  open,
  company,
  onClose,
  onSupport,
  onStartWizard,
}) {
  const [copied, setCopied] = useState(false);

  if (!company) return null;

  const hasVerifiedEmail = Boolean(
    company.official_email_verified && company.official_email
  );
  const email = hasVerifiedEmail ? company.official_email : null;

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
    `Dear ${company.hr_contact_name || "Recruitment Team"},\n\nI am interested in applying for an internship at ${company.name}.\n\nPlease find my CV and motivation attached.\n\nBest regards`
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

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                HR Contact
              </p>
              <p className="text-sm font-semibold text-navy-950 dark:text-white">
                {company.hr_contact_name || "Recruitment Team"}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Department
              </p>
              <p className="text-sm font-semibold text-navy-950 dark:text-white">
                {company.department || "Human Resources"}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">
              Official Verified Email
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
                    Verified recruitment email not published yet
                  </p>
                  <p className="mt-0.5">
                    E-Stage never invents unverified company emails. Submit via
                    the Premium Application form below, visit their official
                    website, or contact E-Stage Support.
                  </p>
                  {company.website && (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 font-semibold underline"
                    >
                      Official Website <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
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
            <span>Launch Premium Application Workflow</span>
          </button>
        )}

        {/* Priority Support */}
        <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800/40 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Headphones className="h-4 w-4 text-emerald-700 dark:text-emerald-300" />
              <h4 className="font-display text-sm font-bold text-navy-950 dark:text-white">
                E-Stage Priority Support
              </h4>
            </div>
            <Badge variant="emerald">WhatsApp & Desk</Badge>
          </div>
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
            Need help tailoring your CV or cover letter for {company.name}?
          </p>
          <button
            type="button"
            onClick={onSupport}
            className="mt-3 w-full rounded-xl border border-emerald-600 px-4 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
          >
            Open Priority Support
          </button>
        </div>
      </div>
    </Modal>
  );
}
