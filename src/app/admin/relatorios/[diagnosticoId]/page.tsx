import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Shield,
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  ClipboardList,
  Scale,
  Users,
  GraduationCap,
  ArrowRight,
  CalendarClock,
  BadgeCheck,
} from "lucide-react";
import { buscarDadosRelatorio } from "@/lib/relatorio";
import { BotaoPdf } from "@/components/botao-pdf";
import { BotaoEnviarEmail } from "@/components/admin/botao-enviar-email";

// CSS de impressão (A4), capa e design do relatório. Injetado como estilo global.
const ESTILO_RELATORIO = `
.report-root { color-adjust: exact; -webkit-print-color-adjust: exact; print-color-adjust: exact; }

/* Logo Operandis vetorial (sempre renderiza e sai nítida no PDF) */
.op-logo { display: inline-flex; align-items: center; gap: 12px; }
.op-logo-mark {
  width: 46px; height: 46px; border-radius: 14px;
  background: linear-gradient(140deg, hsl(217 85% 47%), hsl(213 78% 30%));
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 8px 20px hsl(var(--primary) / 0.28);
}
.op-logo-word { font-size: 27px; font-weight: 800; letter-spacing: -0.02em; color: hsl(217 33% 17%); }

/* Capa */
.pdf-cover {
  position: relative; overflow: hidden;
  border: 1px solid hsl(var(--border));
  border-radius: 20px;
  padding: 44px 40px 36px;
  background:
    radial-gradient(120% 90% at 90% -10%, hsl(199 89% 48% / 0.10), transparent 60%),
    linear-gradient(180deg, hsl(var(--secondary) / 0.55), transparent 70%);
}
.pdf-cover::before {
  content: ""; position: absolute; left: 0; top: 0; height: 6px; width: 100%;
  background: linear-gradient(90deg, hsl(var(--primary)), hsl(var(--accent)));
}
.pdf-kicker { font-size: 12px; letter-spacing: 0.2em; text-transform: uppercase; color: hsl(var(--primary)); font-weight: 700; margin-top: 26px; }
.pdf-title { font-size: 32px; font-weight: 800; line-height: 1.12; letter-spacing: -0.02em; margin: 8px 0 6px; color: hsl(217 33% 17%); }
.pdf-subtitle { font-size: 14px; color: hsl(var(--muted-foreground)); max-width: 30rem; }

.pdf-verdict { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 22px; }
.pdf-chip {
  display: flex; align-items: baseline; gap: 8px;
  border: 1px solid hsl(var(--border)); border-radius: 12px;
  padding: 10px 14px; background: hsl(var(--card));
}
.pdf-chip b { font-size: 20px; font-weight: 800; }
.pdf-chip span { font-size: 12px; color: hsl(var(--muted-foreground)); }

.pdf-company { margin-top: 26px; padding-top: 20px; border-top: 1px solid hsl(var(--border)); }
.pdf-company strong { font-size: 18px; color: hsl(217 33% 17%); }
.pdf-cover-footer { margin-top: 20px; font-size: 11px; color: hsl(var(--muted-foreground)); }

/* Seções (padrão editorial de consultoria, sem cara de template) */
.report-section {
  border: 1px solid hsl(var(--border));
  border-radius: 18px;
  background: hsl(var(--card));
  padding: 24px 26px;
}
.section-head { display: flex; align-items: flex-start; gap: 14px; margin-bottom: 18px; }
.section-num {
  flex: none; width: 32px; height: 32px; border-radius: 10px;
  background: hsl(var(--primary)); color: #fff;
  font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center;
}
.section-eyebrow { font-size: 11px; letter-spacing: 0.15em; text-transform: uppercase; color: hsl(var(--muted-foreground)); font-weight: 600; margin-bottom: 2px; }
.section-title { font-size: 19px; font-weight: 700; line-height: 1.2; color: hsl(217 33% 17%); }

/* CTA final */
.cta {
  border-radius: 18px; padding: 30px 28px; color: #fff;
  background:
    radial-gradient(90% 120% at 100% 0%, hsl(199 89% 52% / 0.55), transparent 55%),
    linear-gradient(135deg, hsl(213 78% 32%), hsl(217 60% 22%));
}
.cta h3 { font-size: 22px; font-weight: 800; letter-spacing: -0.01em; }
`;

function faixaCorClasse(rotulo: string): string {
  if (rotulo === "Consolidado") return "text-emerald-600";
  if (rotulo === "Em evolução") return "text-teal-600";
  if (rotulo === "Em atenção") return "text-amber-600";
  return "text-rose-600";
}
function faixaAnelCor(rotulo: string): string {
  if (rotulo === "Consolidado") return "#059669";
  if (rotulo === "Em evolução") return "#0d9488";
  if (rotulo === "Em atenção") return "#d97706";
  return "#e11d48";
}
function corBarra(pct: number): string {
  if (pct >= 80) return "bg-emerald-500";
  if (pct >= 60) return "bg-teal-500";
  if (pct >= 40) return "bg-amber-500";
  return "bg-rose-500";
}
function corRiscoClasse(nivel: string): string {
  if (nivel === "Alto") return "text-rose-600";
  if (nivel === "Médio") return "text-amber-600";
  return "text-emerald-600";
}
// O Supabase retorna timestamptz em UTC; o servidor (Vercel) também roda em
// UTC, então toLocaleDateString/toLocaleTimeString sem timeZone explícito
// exibem a hora errada. Fixamos America/Sao_Paulo para exibir o horário de
// Brasília, sem alterar o valor armazenado no banco.
const FUSO_BRASIL = "America/Sao_Paulo";

function formatarDataHora(data: string | null): string {
  if (!data) return "-";
  const d = new Date(data);
  const dataFormatada = d.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: FUSO_BRASIL,
  });
  const horaFormatada = d.toLocaleTimeString("pt-BR", { timeZone: FUSO_BRASIL });
  const capitalizado = dataFormatada.charAt(0).toUpperCase() + dataFormatada.slice(1);
  return `${capitalizado} às ${horaFormatada}`;
}

function LogoOperandis() {
  return (
    <div className="op-logo">
      <span className="op-logo-mark">
        <Shield className="h-6 w-6 text-white" strokeWidth={2.2} />
      </span>
      <span className="op-logo-word">Operandis</span>
    </div>
  );
}

export default async function RelatorioDiagnosticoPage({
  params,
}: {
  params: Promise<{ diagnosticoId: string }>;
}) {
  const { diagnosticoId } = await params;
  const dados = await buscarDadosRelatorio(diagnosticoId);
  if (!dados) notFound();

  const nomeEmpresa = dados.empresa.fantasia || dados.empresa.razaoSocial;
  const faixaCor = faixaCorClasse(dados.faixaRotulo);
  const corRisco = corRiscoClasse(dados.nivelRisco);
  const circ = 2 * Math.PI * 52;
  const dash = (dados.indice / 100) * circ;

  return (
    <div className="report-root space-y-6 max-w-3xl mx-auto pb-16">
      <style dangerouslySetInnerHTML={{ __html: ESTILO_RELATORIO }} />

      <div className="flex items-center justify-between">
        <Link
          href="/admin/relatorios"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para Respostas do Diagnóstico
        </Link>
        <div className="flex items-center gap-2">
          <BotaoEnviarEmail diagnosticoId={dados.diagnosticoId} />
          <BotaoPdf diagnosticoId={dados.diagnosticoId} />
        </div>
      </div>

      {/* Capa */}
      <section className="pdf-cover">
        <LogoOperandis />
        <p className="pdf-kicker">Relatório de Diagnóstico</p>
        <h1 className="pdf-title">Maturidade e Risco em Medicina do Trabalho</h1>
        <p className="pdf-subtitle">
          Uma leitura técnica e independente da sua exposição legal, do seu passivo em potencial e do
          caminho para blindar a empresa. Por Operandis Consultoria em Segurança e Saúde do Trabalho.
        </p>

        <div className="pdf-verdict">
          <div className="pdf-chip">
            <b className={faixaCor}>{dados.indice}</b>
            <span>
              de 100
              <br />
              Índice de maturidade
            </span>
          </div>
          <div className="pdf-chip">
            <b className={corRisco}>{dados.nivelRisco}</b>
            <span>
              Nível de
              <br />
              risco atual
            </span>
          </div>
          <div className="pdf-chip">
            <b className="text-foreground">{dados.faixaRotulo}</b>
            <span>
              Estágio da
              <br />
              gestão
            </span>
          </div>
        </div>

        <div className="pdf-company">
          <strong>{nomeEmpresa}</strong>
          <div className="text-muted-foreground text-sm mt-1">
            {dados.empresa.cnpj ? `CNPJ ${dados.empresa.cnpj}` : ""}
            {dados.empresa.cidade ? ` · ${dados.empresa.cidade}/${dados.empresa.estado}` : ""}
            {dados.empresa.funcionarios ? ` · ${dados.empresa.funcionarios} colaboradores` : ""}
          </div>
          <div className="text-muted-foreground text-sm">
            {dados.empresa.responsavel ? `Responsável: ${dados.empresa.responsavel}` : ""}
          </div>
          <div className="text-muted-foreground text-sm mt-1">{formatarDataHora(dados.fim ?? dados.inicio)}</div>
        </div>
        <p className="pdf-cover-footer">
          Documento confidencial · Uso exclusivo da empresa diagnosticada e da Operandis
        </p>
      </section>

      {/* 01 - Indice geral + KPIs */}
      <section className="report-section">
        <div className="section-head">
          <span className="section-num">01</span>
          <div>
            <p className="section-eyebrow">Resultado geral</p>
            <h2 className="section-title">Índice de Maturidade em Medicina do Trabalho</h2>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative shrink-0">
            <svg width="150" height="150" viewBox="0 0 140 140">
              <circle cx="70" cy="70" r="52" fill="none" stroke="#e5e7eb" strokeWidth="14" />
              <circle
                cx="70"
                cy="70"
                r="52"
                fill="none"
                stroke={faixaAnelCor(dados.faixaRotulo)}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={`${dash} ${circ}`}
                transform="rotate(-90 70 70)"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-4xl font-bold ${faixaCor}`}>{dados.indice}</span>
              <span className="text-xs text-muted-foreground">de 100</span>
            </div>
          </div>
          <div className="flex-1 w-full grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-border p-3">
              <p className={`text-lg font-bold ${faixaCor}`}>{dados.faixaRotulo}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Classificação</p>
            </div>
            <div className="rounded-xl border border-border p-3">
              <p className={`text-lg font-bold ${corRisco}`}>{dados.nivelRisco}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Nível de risco</p>
            </div>
            <div className="rounded-xl border border-border p-3">
              <p className="text-lg font-bold text-foreground">
                {dados.favTotal}/{dados.totalAvaliado}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">Sinais favoráveis</p>
            </div>
          </div>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed mt-5 border-t border-border pt-4">
          O índice traduz, em uma única nota, o quanto a empresa está protegida hoje. Quanto mais
          baixo, maior a chance de uma autuação ou ação trabalhista encontrar a empresa despreparada.
        </p>
      </section>

      {/* 02 - Resumo executivo */}
      <section className="report-section">
        <div className="section-head">
          <span className="section-num">02</span>
          <div>
            <p className="section-eyebrow">Leitura da consultoria</p>
            <h2 className="section-title">Resumo Executivo</h2>
          </div>
        </div>
        <p className="text-sm text-foreground leading-relaxed">{dados.resumoExecutivo}</p>
      </section>

      {/* 03 - Desempenho por eixo */}
      {dados.eixos.length > 0 && (
        <section className="report-section">
          <div className="section-head">
            <span className="section-num">03</span>
            <div>
              <p className="section-eyebrow">Onde você está forte e frágil</p>
              <h2 className="section-title">Desempenho por Eixo</h2>
            </div>
          </div>
          <div className="space-y-4">
            {dados.eixos.map((e) => (
              <div key={e.nome} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-foreground">{e.nome}</span>
                  <span className="text-muted-foreground">
                    {e.pct}%{" "}
                    <span className="text-xs">
                      ({e.fav}/{e.total})
                    </span>
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                  <div className={`h-full rounded-full ${corBarra(e.pct)}`} style={{ width: `${e.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 04 - Alertas prioritarios */}
      <section className="report-section">
        <div className="section-head">
          <span className="section-num">04</span>
          <div>
            <p className="section-eyebrow">O que não pode esperar</p>
            <h2 className="section-title flex items-center gap-2">
              Alertas e Riscos Prioritários
              <AlertTriangle className="h-4 w-4 text-amber-500" />
            </h2>
          </div>
        </div>
        <div className="space-y-3">
          {dados.alertas.length === 0 ? (
            <div className="flex items-start gap-2 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
              <span>Nenhum risco relevante identificado neste ciclo. Manter a rotina de conformidade.</span>
            </div>
          ) : (
            dados.alertas.map((a, i) => (
              <div
                key={i}
                className={`rounded-xl border p-3.5 ${
                  a.severidade === "alta" ? "border-rose-200 bg-rose-50" : "border-amber-200 bg-amber-50"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      a.severidade === "alta" ? "bg-rose-200 text-rose-800" : "bg-amber-200 text-amber-800"
                    }`}
                  >
                    {a.severidade === "alta" ? "Crítico" : "Atenção"}
                  </span>
                  <p className="text-sm font-semibold text-foreground">{a.titulo}</p>
                </div>
                <p className="text-sm text-muted-foreground mt-1.5">{a.detalhe}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 05 - Prioridades por porte (KPIs) */}
      <section className="report-section">
        <div className="section-head">
          <span className="section-num">05</span>
          <div>
            <p className="section-eyebrow">O que o seu porte exige</p>
            <h2 className="section-title">Prioridades para {dados.porte.porte}</h2>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-border bg-secondary/30 p-3.5 mb-4">
          <div className="h-10 w-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">
              {dados.empresa.funcionarios ?? 0} colaboradores · {dados.porte.porte}
            </p>
            <p className="text-xs text-muted-foreground">
              Faixa de {dados.porte.faixa}. Este é o pacote de segurança e treinamento que a legislação e a
              boa prática esperam de uma empresa deste tamanho.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {dados.porte.itens.map((item, i) => (
            <div key={i} className="rounded-xl border border-border p-3.5 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span
                  className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    item.tag === "Obrigatório" ? "bg-primary/10 text-primary" : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {item.tag}
                </span>
                {item.tag === "Obrigatório" ? (
                  <BadgeCheck className="h-4 w-4 text-primary" />
                ) : (
                  <GraduationCap className="h-4 w-4 text-amber-500" />
                )}
              </div>
              <p className="text-sm font-semibold text-foreground">{item.titulo}</p>
              <p className="text-xs text-muted-foreground leading-relaxed flex-1">{item.detalhe}</p>
              <div className="flex items-center gap-1.5 text-xs font-medium text-primary pt-1 border-t border-border/70 mt-1">
                <ArrowRight className="h-3.5 w-3.5" />
                {item.oferta}
              </div>
            </div>
          ))}
        </div>

        <p className="text-xs text-muted-foreground mt-4">
          O dimensionamento exato de CIPA e SESMT também depende do grau de risco (CNAE) da atividade.
          A Operandis faz esse enquadramento para a sua empresa e monta o cronograma de implantação.
        </p>
      </section>

      {/* 06 - Panorama nacional (pesquisa) */}
      <section className="report-section">
        <div className="section-head">
          <span className="section-num">06</span>
          <div>
            <p className="section-eyebrow">Por que agir agora</p>
            <h2 className="section-title flex items-center gap-2">
              Panorama Nacional
              <Scale className="h-4 w-4 text-primary" />
            </h2>
          </div>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          O custo de negligenciar a Medicina do Trabalho no Brasil não é hipotético. Os números
          oficiais mostram por que o diagnóstico contínuo deixou de ser opcional.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {dados.panorama.map((p, i) => (
            <div key={i} className="rounded-xl border border-border p-3.5">
              <p className="text-2xl font-extrabold text-primary tracking-tight">{p.valor}</p>
              <p className="text-sm font-semibold text-foreground">{p.titulo}</p>
              <p className="text-xs text-muted-foreground mt-1">{p.detalhe}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 07 - Plano de acao */}
      <section className="report-section">
        <div className="section-head">
          <span className="section-num">07</span>
          <div>
            <p className="section-eyebrow">O caminho, em ordem</p>
            <h2 className="section-title flex items-center gap-2">
              Plano de Ação Recomendado
              <ClipboardList className="h-4 w-4 text-primary" />
            </h2>
          </div>
        </div>
        <div className="space-y-5">
          {[
            { horizonte: "Próximos 30 dias", itens: dados.acoes30 },
            { horizonte: "Próximos 60 dias", itens: dados.acoes60 },
            { horizonte: "Próximos 90 dias", itens: dados.acoes90 },
          ].map((bloco) => (
            <div key={bloco.horizonte} className="pl-4 border-l-2 border-primary/30">
              <p className="text-sm font-semibold text-foreground mb-2 flex items-center gap-1.5">
                <CalendarClock className="h-4 w-4 text-primary" />
                {bloco.horizonte}
              </p>
              <ul className="space-y-1.5">
                {bloco.itens.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <TrendingUp className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 08 - CTA Operandis */}
      <section className="cta">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/70">Próximo passo</p>
        <h3 className="mt-1">A Operandis assume esse plano com você</h3>
        <p className="text-sm text-white/85 leading-relaxed mt-3 max-w-2xl">
          Cada dia de documentação vencida, liderança sem treinamento ou adicional mal enquadrado é
          um passivo silencioso que só aparece na autuação ou na perícia, quando já é caro demais.
          Este diagnóstico mostra exatamente onde agir. A Operandis executa com consultoria,
          treinamentos e palestras sob medida para o seu porte.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
          {dados.recomendacoes.slice(0, 3).map((r, i) => (
            <div key={i} className="rounded-xl bg-white/10 border border-white/15 p-3">
              <CheckCircle2 className="h-4 w-4 text-white mb-1.5" />
              <p className="text-xs text-white/90 leading-snug">{r}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <span className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-primary">
            Falar com um especialista Operandis
            <ArrowRight className="h-4 w-4" />
          </span>
        </div>
      </section>

      {/* Como a Operandis pode ajudar (detalhado) */}
      {dados.recomendacoes.length > 0 && (
        <section className="report-section">
          <div className="section-head">
            <span className="section-num">09</span>
            <div>
              <p className="section-eyebrow">Escopo sugerido</p>
              <h2 className="section-title">Como a Operandis pode ajudar</h2>
            </div>
          </div>
          <ul className="space-y-2">
            {dados.recomendacoes.map((r, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-500" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Anexo - Respostas detalhadas */}
      {dados.categorias.map((categoria) => (
        <section key={categoria.id} className="report-section">
          <div className="section-head">
            <span className="section-num">
              <ClipboardList className="h-4 w-4" />
            </span>
            <div>
              <p className="section-eyebrow">Anexo · Respostas do diagnóstico</p>
              <h2 className="section-title">{categoria.nome}</h2>
            </div>
          </div>
          <div className="space-y-5">
            {categoria.perguntas.map((pergunta) => {
              const isSimNao = pergunta.tipo === "sim_nao" && pergunta.valorFormatado;
              return (
                <div key={pergunta.id} className="space-y-1.5">
                  <p className="text-sm font-medium text-foreground">{pergunta.titulo}</p>
                  {pergunta.valorFormatado ? (
                    isSimNao && (pergunta.valorFormatado === "Sim" || pergunta.valorFormatado === "Não") ? (
                      <span
                        className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                          pergunta.valorFormatado === "Sim"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {pergunta.valorFormatado}
                      </span>
                    ) : (
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{pergunta.valorFormatado}</p>
                    )
                  ) : (
                    <p className="text-sm text-muted-foreground italic">Sem resposta</p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}

      <p className="text-xs text-muted-foreground text-center pt-2">
        Documento gerado por Operandis · Diagnóstico de Medicina do Trabalho · Confidencial
      </p>
    </div>
  );
}
