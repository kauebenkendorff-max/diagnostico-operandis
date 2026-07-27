import { Download } from "lucide-react";

export function BotaoPdf({ diagnosticoId }: { diagnosticoId: string }) {
  return (
    <a
      href={`/api/relatorios/${diagnosticoId}/pdf`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground shadow-sm hover:opacity-90"
    >
      <Download className="h-4 w-4" />
      Baixar PDF
    </a>
  );
}
