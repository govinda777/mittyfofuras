import { MessageCircle } from 'lucide-react';
import { buildGeneralQuestionUrl } from '@/domain/whatsapp-order';

export function FloatingWhatsApp({ whatsappNumber }: { whatsappNumber: string }) {
  const url = buildGeneralQuestionUrl(whatsappNumber);

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Tirar dúvida no WhatsApp da Mit"
      className="fixed bottom-5 right-5 z-30 inline-flex h-13 items-center gap-2 rounded-full bg-menta px-4 py-3 text-xs font-bold text-white shadow-lg transition hover:bg-menta-hover"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">Dúvidas? Fale com a Mit</span>
    </a>
  );
}
