import { CheckCircle2 } from "lucide-react";

export default function ConclusaoPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-16 bg-gradient-to-b from-white to-secondary/40">
      <div className="w-full max-w-lg text-center animate-fade-in">
        <CheckCircle2 className="h-16 w-16 text-primary mx-auto" />

        <h1 className="mt-6 text-2xl sm:text-3xl font-semibold text-foreground">
          Diagnóstico concluído com sucesso
        </h1>

        <p className="mt-4 text-base text-muted-foreground leading-relaxed">
          Seu Diagnóstico de Saúde e Segurança do Trabalho foi concluído.
        </p>
        <p className="mt-2 text-base text-muted-foreground leading-relaxed">
          O relatório com os resultados será enviado para o e-mail informado no início do diagnóstico.
        </p>

        <div className="mt-10 border-t border-border pt-8 space-y-3">
          <p className="text-sm text-muted-foreground">Acesse nosso site e conheça nossas soluções:</p>
          <a
            href="https://www.operandis.com.br"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-lg font-semibold text-primary hover:underline"
          >
            www.operandis.com.br
          </a>
          <p className="text-sm text-muted-foreground italic pt-1">
            Somos a parceira de SST de confiança da sua Contabilidade.
          </p>
        </div>
      </div>
    </main>
  );
}
