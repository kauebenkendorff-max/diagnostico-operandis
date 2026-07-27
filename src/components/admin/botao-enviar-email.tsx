"use client";

import { useState } from "react";
import { Mail, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

type Estado = "idle" | "enviando" | "sucesso" | "erro";

export function BotaoEnviarEmail({ diagnosticoId }: { diagnosticoId: string }) {
  const [estado, setEstado] = useState<Estado>("idle");
  const [mensagemErro, setMensagemErro] = useState<string | null>(null);

  async function enviar() {
    if (estado === "enviando") return; // impede clique duplo
    setEstado("enviando");
    setMensagemErro(null);

    try {
      const res = await fetch(`/api/relatorios/${diagnosticoId}/enviar-email`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setEstado("erro");
        setMensagemErro(data.erro || "Não foi possível enviar o e-mail.");
        return;
      }
      setEstado("sucesso");
      setTimeout(() => setEstado("idle"), 4000);
    } catch {
      setEstado("erro");
      setMensagemErro("Falha de conexão ao tentar enviar o e-mail.");
    }
  }

  if (estado === "sucesso") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700">
        <CheckCircle2 className="h-4 w-4" />
        E-mail enviado
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={enviar}
        disabled={estado === "enviando"}
        className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-secondary disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {estado === "enviando" ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Enviando...
          </>
        ) : (
          <>
            <Mail className="h-4 w-4" />
            Enviar e-mail
          </>
        )}
      </button>
      {estado === "erro" && (
        <span className="inline-flex items-center gap-1 text-xs text-rose-600" title={mensagemErro ?? undefined}>
          <AlertCircle className="h-3.5 w-3.5" />
          {mensagemErro ?? "Erro ao enviar"}
        </span>
      )}
    </div>
  );
}
