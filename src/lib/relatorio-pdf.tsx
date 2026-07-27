import React from "react";
import { Document, Page, View, Text, StyleSheet, renderToBuffer } from "@react-pdf/renderer";
import type { DadosRelatorio } from "@/lib/relatorio";

// ============================================================
// PDF do relatório — usa exatamente os dados de buscarDadosRelatorio
// (mesma fonte usada pela página HTML). Sem cálculo próprio.
// ============================================================

const COR_PRIMARIA = "#124B91";
const COR_ACCENT = "#0DA2E7";
const COR_TEXTO = "#1f2937";
const COR_MUTED = "#6b7280";
const COR_BORDA = "#e5e7eb";
const COR_FUNDO_SUAVE = "#f3f6fb";

function corDaFaixa(rotulo: string): string {
  if (rotulo === "Consolidado") return "#059669";
  if (rotulo === "Em evolução") return "#0d9488";
  if (rotulo === "Em atenção") return "#d97706";
  return "#e11d48";
}

function corDoRisco(nivel: string): string {
  if (nivel === "Alto") return "#e11d48";
  if (nivel === "Médio") return "#d97706";
  return "#059669";
}

// O Supabase retorna timestamptz em UTC; o servidor (Vercel) também roda em
// UTC, então toLocaleDateString/toLocaleTimeString sem timeZone explícito
// exibem a hora errada. Fixamos America/Sao_Paulo para exibir o horário de
// Brasília, sem alterar o valor armazenado no banco.
const FUSO_BRASIL = "America/Sao_Paulo";

function formatarDataHora(data: string | null): string {
  if (!data) return "-";
  const d = new Date(data);
  const dataFormatada = d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: FUSO_BRASIL });
  const horaFormatada = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: FUSO_BRASIL });
  return `${dataFormatada} às ${horaFormatada}`;
}

const styles = StyleSheet.create({
  page: { paddingTop: 70, paddingBottom: 50, paddingHorizontal: 40, fontSize: 10, color: COR_TEXTO, fontFamily: "Helvetica" },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 46,
    paddingHorizontal: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: COR_BORDA,
  },
  headerBrand: { flexDirection: "row", alignItems: "center", gap: 8 },
  headerLogoBox: { width: 22, height: 22, borderRadius: 6, backgroundColor: COR_PRIMARIA, alignItems: "center", justifyContent: "center" },
  headerLogoText: { color: "#ffffff", fontSize: 10, fontWeight: 700 },
  headerBrandText: { fontSize: 12, fontWeight: 700, color: COR_PRIMARIA },
  headerSubtitle: { fontSize: 8, color: COR_MUTED },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 34,
    paddingHorizontal: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: COR_BORDA,
  },
  footerText: { fontSize: 8, color: COR_MUTED },
  footerLink: { fontSize: 8, color: COR_PRIMARIA },

  coverTitleBox: { marginTop: 10, marginBottom: 24 },
  coverKicker: { fontSize: 9, letterSpacing: 2, textTransform: "uppercase", color: COR_ACCENT, fontWeight: 700, marginBottom: 6 },
  coverTitle: { fontSize: 24, fontWeight: 700, color: COR_PRIMARIA, marginBottom: 8 },
  coverSubtitle: { fontSize: 10, color: COR_MUTED, lineHeight: 1.5, maxWidth: 380 },

  chipsRow: { flexDirection: "row", gap: 10, marginTop: 18, marginBottom: 22 },
  chip: { borderWidth: 1, borderColor: COR_BORDA, borderRadius: 8, paddingVertical: 10, paddingHorizontal: 12, flex: 1 },
  chipValue: { fontSize: 20, fontWeight: 700, marginBottom: 2 },
  chipLabel: { fontSize: 8, color: COR_MUTED },

  companyBox: { borderTopWidth: 1, borderTopColor: COR_BORDA, paddingTop: 14, marginTop: 6 },
  companyName: { fontSize: 14, fontWeight: 700, color: COR_TEXTO, marginBottom: 3 },
  companyLine: { fontSize: 9, color: COR_MUTED, marginBottom: 2 },

  section: { marginBottom: 16, borderWidth: 1, borderColor: COR_BORDA, borderRadius: 8, padding: 14, backgroundColor: "#ffffff" },
  sectionHeadRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  sectionNum: { width: 18, height: 18, borderRadius: 4, backgroundColor: COR_PRIMARIA, color: "#fff", fontSize: 9, fontWeight: 700, textAlign: "center", paddingTop: 3 },
  sectionEyebrow: { fontSize: 7.5, letterSpacing: 1, textTransform: "uppercase", color: COR_MUTED, fontWeight: 700 },
  sectionTitle: { fontSize: 12.5, fontWeight: 700, color: COR_TEXTO },

  paragraph: { fontSize: 9.5, color: COR_TEXTO, lineHeight: 1.5 },
  mutedParagraph: { fontSize: 9, color: COR_MUTED, lineHeight: 1.5 },

  eixoRow: { marginBottom: 10 },
  eixoTopRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 3 },
  eixoNome: { fontSize: 9.5, fontWeight: 700, color: COR_TEXTO },
  eixoPct: { fontSize: 9, color: COR_MUTED },
  barraFundo: { height: 6, borderRadius: 3, backgroundColor: "#eef1f6", overflow: "hidden" },
  barraPreenchida: { height: 6, borderRadius: 3, backgroundColor: COR_ACCENT },

  alertaBox: { borderRadius: 6, padding: 10, marginBottom: 8, borderWidth: 1 },
  alertaBadge: { fontSize: 7, fontWeight: 700, textTransform: "uppercase", paddingVertical: 2, paddingHorizontal: 6, borderRadius: 999, marginBottom: 4, alignSelf: "flex-start" },
  alertaTitulo: { fontSize: 9.5, fontWeight: 700, color: COR_TEXTO, marginBottom: 3 },
  alertaDetalhe: { fontSize: 8.5, color: COR_MUTED, lineHeight: 1.45 },

  porteCard: { width: "48%", borderWidth: 1, borderColor: COR_BORDA, borderRadius: 6, padding: 9, marginBottom: 8 },
  porteBadge: { fontSize: 7, fontWeight: 700, textTransform: "uppercase", marginBottom: 4 },
  porteTitulo: { fontSize: 9, fontWeight: 700, color: COR_TEXTO, marginBottom: 3 },
  porteDetalhe: { fontSize: 8, color: COR_MUTED, lineHeight: 1.4 },
  cardsGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },

  planoBloco: { marginBottom: 10, paddingLeft: 8, borderLeftWidth: 2, borderLeftColor: COR_ACCENT },
  planoHorizonte: { fontSize: 9.5, fontWeight: 700, color: COR_TEXTO, marginBottom: 4 },
  planoItem: { fontSize: 8.5, color: COR_MUTED, marginBottom: 2, lineHeight: 1.4 },

  respostaBloco: { marginBottom: 8 },
  respostaPergunta: { fontSize: 9, fontWeight: 700, color: COR_TEXTO, marginBottom: 2 },
  respostaValor: { fontSize: 8.5, color: COR_MUTED },

  ctaBox: { backgroundColor: COR_PRIMARIA, borderRadius: 8, padding: 16, marginBottom: 16 },
  ctaKicker: { fontSize: 8, color: "#cfe0f5", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 },
  ctaTitulo: { fontSize: 13, fontWeight: 700, color: "#ffffff", marginBottom: 6 },
  ctaTexto: { fontSize: 9, color: "#e3edfb", lineHeight: 1.5 },
});

function Cabecalho({ empresa }: { empresa: string }) {
  return (
    <View style={styles.header} fixed>
      <View style={styles.headerBrand}>
        <View style={styles.headerLogoBox}>
          <Text style={styles.headerLogoText}>O</Text>
        </View>
        <Text style={styles.headerBrandText}>Operandis</Text>
      </View>
      <Text style={styles.headerSubtitle}>Diagnóstico de SST · {empresa}</Text>
    </View>
  );
}

function Rodape() {
  return (
    <View style={styles.footer} fixed>
      <Text style={styles.footerLink}>www.operandis.com.br</Text>
      <Text
        style={styles.footerText}
        render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`}
      />
    </View>
  );
}

function SectionHead({ numero, eyebrow, titulo }: { numero: string; eyebrow: string; titulo: string }) {
  return (
    <View style={styles.sectionHeadRow}>
      <Text style={styles.sectionNum}>{numero}</Text>
      <View>
        <Text style={styles.sectionEyebrow}>{eyebrow}</Text>
        <Text style={styles.sectionTitle}>{titulo}</Text>
      </View>
    </View>
  );
}

export function RelatorioPdfDocument({ dados }: { dados: DadosRelatorio }) {
  const nomeEmpresa = dados.empresa.fantasia || dados.empresa.razaoSocial;
  const corFaixa = corDaFaixa(dados.faixaRotulo);
  const corRisco = corDoRisco(dados.nivelRisco);

  return (
    <Document title={`Diagnóstico Operandis - ${nomeEmpresa}`}>
      {/* Capa */}
      <Page size="A4" style={styles.page} wrap>
        <Cabecalho empresa={nomeEmpresa} />
        <Rodape />

        <View style={styles.coverTitleBox}>
          <Text style={styles.coverKicker}>Relatório de Diagnóstico</Text>
          <Text style={styles.coverTitle}>Maturidade e Risco em Medicina do Trabalho</Text>
          <Text style={styles.coverSubtitle}>
            Uma leitura técnica e independente da exposição legal, do passivo em potencial e do caminho para
            blindar a empresa. Por Operandis Consultoria em Segurança e Saúde do Trabalho.
          </Text>
        </View>

        <View style={styles.chipsRow}>
          <View style={styles.chip}>
            <Text style={[styles.chipValue, { color: corFaixa }]}>{dados.indice}</Text>
            <Text style={styles.chipLabel}>de 100 · Índice de maturidade</Text>
          </View>
          <View style={styles.chip}>
            <Text style={[styles.chipValue, { color: corRisco }]}>{dados.nivelRisco}</Text>
            <Text style={styles.chipLabel}>Nível de risco atual</Text>
          </View>
          <View style={styles.chip}>
            <Text style={styles.chipValue}>{dados.faixaRotulo}</Text>
            <Text style={styles.chipLabel}>Estágio da gestão</Text>
          </View>
        </View>

        <View style={styles.companyBox}>
          <Text style={styles.companyName}>{nomeEmpresa}</Text>
          <Text style={styles.companyLine}>
            {[
              dados.empresa.cnpj ? `CNPJ ${dados.empresa.cnpj}` : null,
              dados.empresa.cidade ? `${dados.empresa.cidade}/${dados.empresa.estado}` : null,
              dados.empresa.funcionarios ? `${dados.empresa.funcionarios} colaboradores` : null,
            ]
              .filter(Boolean)
              .join("  ·  ")}
          </Text>
          {dados.empresa.responsavel && <Text style={styles.companyLine}>Responsável: {dados.empresa.responsavel}</Text>}
          <Text style={styles.companyLine}>Diagnóstico realizado em {formatarDataHora(dados.fim ?? dados.inicio)}</Text>
        </View>

        {/* 01 Resultado geral */}
        <View style={styles.section} wrap={false}>
          <SectionHead numero="01" eyebrow="Resultado geral" titulo="Índice de Maturidade em Medicina do Trabalho" />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={[styles.chip, { flex: 1 }]}>
              <Text style={[styles.chipValue, { color: corFaixa }]}>{dados.faixaRotulo}</Text>
              <Text style={styles.chipLabel}>Classificação</Text>
            </View>
            <View style={[styles.chip, { flex: 1 }]}>
              <Text style={[styles.chipValue, { color: corRisco }]}>{dados.nivelRisco}</Text>
              <Text style={styles.chipLabel}>Nível de risco</Text>
            </View>
            <View style={[styles.chip, { flex: 1 }]}>
              <Text style={styles.chipValue}>
                {dados.favTotal}/{dados.totalAvaliado}
              </Text>
              <Text style={styles.chipLabel}>Sinais favoráveis</Text>
            </View>
          </View>
          <Text style={[styles.mutedParagraph, { marginTop: 10 }]}>
            O índice traduz, em uma única nota, o quanto a empresa está protegida hoje. Quanto mais baixo, maior a
            chance de uma autuação ou ação trabalhista encontrar a empresa despreparada.
          </Text>
        </View>

        {/* 02 Resumo executivo */}
        <View style={styles.section} wrap={false}>
          <SectionHead numero="02" eyebrow="Leitura da consultoria" titulo="Resumo Executivo" />
          <Text style={styles.paragraph}>{dados.resumoExecutivo}</Text>
        </View>
      </Page>

      {/* Página 2 - eixos, alertas, porte */}
      <Page size="A4" style={styles.page}>
        <Cabecalho empresa={nomeEmpresa} />
        <Rodape />

        {dados.eixos.length > 0 && (
          <View style={styles.section} wrap={false}>
            <SectionHead numero="03" eyebrow="Onde você está forte e frágil" titulo="Desempenho por Eixo" />
            {dados.eixos.map((e) => (
              <View key={e.nome} style={styles.eixoRow}>
                <View style={styles.eixoTopRow}>
                  <Text style={styles.eixoNome}>{e.nome}</Text>
                  <Text style={styles.eixoPct}>
                    {e.pct}% ({e.fav}/{e.total})
                  </Text>
                </View>
                <View style={styles.barraFundo}>
                  <View style={[styles.barraPreenchida, { width: `${e.pct}%` }]} />
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={styles.section}>
          <SectionHead numero="04" eyebrow="O que não pode esperar" titulo="Alertas e Riscos Prioritários" />
          {dados.alertas.length === 0 ? (
            <Text style={styles.mutedParagraph}>Nenhum risco relevante identificado neste ciclo. Manter a rotina de conformidade.</Text>
          ) : (
            dados.alertas.map((a, i) => {
              const alta = a.severidade === "alta";
              return (
                <View
                  key={i}
                  wrap={false}
                  style={[
                    styles.alertaBox,
                    { borderColor: alta ? "#fecdd3" : "#fde68a", backgroundColor: alta ? "#fff1f2" : "#fffbeb" },
                  ]}
                >
                  <Text style={[styles.alertaBadge, { backgroundColor: alta ? "#fecdd3" : "#fde68a", color: alta ? "#9f1239" : "#92400e" }]}>
                    {alta ? "Crítico" : "Atenção"}
                  </Text>
                  <Text style={styles.alertaTitulo}>{a.titulo}</Text>
                  <Text style={styles.alertaDetalhe}>{a.detalhe}</Text>
                </View>
              );
            })
          )}
        </View>

        <View style={styles.section}>
          <SectionHead numero="05" eyebrow="O que o seu porte exige" titulo={`Prioridades para ${dados.porte.porte}`} />
          <Text style={[styles.mutedParagraph, { marginBottom: 8 }]}>
            {dados.empresa.funcionarios ?? 0} colaboradores · faixa de {dados.porte.faixa}.
          </Text>
          <View style={styles.cardsGrid}>
            {dados.porte.itens.map((item, i) => (
              <View key={i} style={styles.porteCard} wrap={false}>
                <Text style={[styles.porteBadge, { color: item.tag === "Obrigatório" ? COR_PRIMARIA : "#b45309" }]}>{item.tag}</Text>
                <Text style={styles.porteTitulo}>{item.titulo}</Text>
                <Text style={styles.porteDetalhe}>{item.detalhe}</Text>
              </View>
            ))}
          </View>
        </View>
      </Page>

      {/* Página 3 - plano de ação, recomendações, CTA */}
      <Page size="A4" style={styles.page}>
        <Cabecalho empresa={nomeEmpresa} />
        <Rodape />

        <View style={styles.section}>
          <SectionHead numero="06" eyebrow="O caminho, em ordem" titulo="Plano de Ação Recomendado" />
          {[
            { horizonte: "Próximos 30 dias", itens: dados.acoes30 },
            { horizonte: "Próximos 60 dias", itens: dados.acoes60 },
            { horizonte: "Próximos 90 dias", itens: dados.acoes90 },
          ].map((bloco) => (
            <View key={bloco.horizonte} style={styles.planoBloco} wrap={false}>
              <Text style={styles.planoHorizonte}>{bloco.horizonte}</Text>
              {bloco.itens.map((item, i) => (
                <Text key={i} style={styles.planoItem}>
                  • {item}
                </Text>
              ))}
            </View>
          ))}
        </View>

        <View style={styles.ctaBox} wrap={false}>
          <Text style={styles.ctaKicker}>Próximo passo</Text>
          <Text style={styles.ctaTitulo}>A Operandis assume esse plano com você</Text>
          <Text style={styles.ctaTexto}>
            Cada dia de documentação vencida, liderança sem treinamento ou adicional mal enquadrado é um passivo
            silencioso que só aparece na autuação ou na perícia, quando já é caro demais. A Operandis executa com
            consultoria, treinamentos e palestras sob medida para o seu porte.
          </Text>
        </View>

        {dados.recomendacoes.length > 0 && (
          <View style={styles.section}>
            <SectionHead numero="07" eyebrow="Escopo sugerido" titulo="Como a Operandis pode ajudar" />
            {dados.recomendacoes.map((r, i) => (
              <Text key={i} style={[styles.paragraph, { marginBottom: 4 }]}>
                • {r}
              </Text>
            ))}
          </View>
        )}
      </Page>

      {/* Anexo - respostas por categoria */}
      {dados.categorias.map((categoria) => (
        <Page key={categoria.id} size="A4" style={styles.page}>
          <Cabecalho empresa={nomeEmpresa} />
          <Rodape />
          <View style={styles.section}>
            <SectionHead numero="—" eyebrow="Anexo · Respostas do diagnóstico" titulo={categoria.nome} />
            {categoria.perguntas.map((p) => (
              <View key={p.id} style={styles.respostaBloco} wrap={false}>
                <Text style={styles.respostaPergunta}>{p.titulo}</Text>
                <Text style={styles.respostaValor}>{p.valorFormatado ?? "Sem resposta"}</Text>
              </View>
            ))}
          </View>
        </Page>
      ))}
    </Document>
  );
}

export async function gerarPdfRelatorio(dados: DadosRelatorio): Promise<Buffer> {
  return renderToBuffer(<RelatorioPdfDocument dados={dados} />);
}
