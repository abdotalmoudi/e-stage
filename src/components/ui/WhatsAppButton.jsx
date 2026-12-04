import { MessageCircle } from "lucide-react";
import { SUPPORT_WHATSAPP_RAW, SUPPORT_WHATSAPP_URL } from "../../data/constants";

export function WhatsAppButton() {
  return (
    <a
      href={SUPPORT_WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Contact E-Stage Support on WhatsApp (${SUPPORT_WHATSAPP_RAW})`}
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/30 transition hover:-translate-y-0.5 hover:bg-emerald-700 focus-visible:outline-emerald-400"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">WhatsApp {SUPPORT_WHATSAPP_RAW}</span>
    </a>
  );
}
