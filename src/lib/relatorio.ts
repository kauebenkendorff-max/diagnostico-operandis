import { createAdminClient } from "@/lib/supabase/admin";

// ============================================================
// Fonte única de dados/cálculo do relatório de diagnóstico.
// Usada tanto pela página HTML (admin/relatorios/[diagnosticoId]) quanto
// pela geração de PDF (download e anexo de e-mail) — mesmos dados, mesmo
// cálculo, sem duplicar lógica.
// ============================================================

export type RespostaValor = { option_id: string | null; texto: string | null; nota: number | null };
type PerguntaFlat = { id: string; titulo: string; tipo: string };
type Polaridade = "positiva" | "risco";
type RegraEixo = { eixo: string; polaridade: Polaridade };

export type Alerta = { severidade: "alta" | "media"; titulo: string; detalhe: string };
export type PrioridadePorte = { tag: "Obrigatório" | "Recomendado"; titulo: string; detalhe: string; oferta: string };
export type Eixo = { nome: string; pct: number; fav: number; total: number };
export type PanoramaItem = { valor: string; titulo: string; detalhe: string };

export type PerguntaRespondida = {
  id: string;
  titulo: string;
  tipo: string;
  valorFormatado: string | null;
};

export type CategoriaRespondida = {
  id: string;
  nome: string;
  perguntas: PerguntaRespondida[];
};

export type DadosRelatorio = {
  diagnosticoId: string;
  status: string;
  inicio: string | null;
  fim: string | null;
  empresa: {
    razaoSocial: string;
    fantasia: string | null;
    cnpj: string | null;
    cidade: string | null;
    estado: string | null;
    segmento: string | null;
    responsavel: string | null;
    email: string | null;
    funcionarios: number | null;
  };
  indice: number;
  faixaRotulo: string;
  nivelRisco: "Alto" | "Médio" | "Baixo";
  favTotal: number;
  totalAvaliado: number;
  eixos: Eixo[];
  alertas: Alerta[];
  resumoExecutivo: string;
  acoes30: string[];
  acoes60: string[];
  acoes90: string[];
  recomendacoes: string[];
  porte: { porte: string; faixa: string; itens: PrioridadePorte[] };
  panorama: PanoramaItem[];
  categorias: CategoriaRespondida[];
};

const EIXOS_ORDEM = [
  "Conformidade e Documentação",
  "Segurança Jurídica e Enquadramento",
  "Prevenção e Cultura de Segurança",
  "Exposição a Passivo Trabalhista",
];

function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();
}

function classificarPergunta(titulo: string): RegraEixo | null {
  const t = normalizar(titulo);

  if (t.includes("assistencia tecnica") && t.includes("pericia"))
    return { eixo: "Exposição a Passivo Trabalhista", polaridade: "positiva" };
  if (t.includes("ja teve processo trabalhista"))
    return { eixo: "Exposição a Passivo Trabalhista", polaridade: "risco" };

  if (t.includes("documentacao"))
    return { eixo: "Conformidade e Documentação", polaridade: "positiva" };
  if (t.includes("notificacao") || t.includes("autuacao") || t.includes("multa"))
    return { eixo: "Conformidade e Documentação", polaridade: "risco" };

  if (t.includes("seguro quanto aos impactos"))
    return { eixo: "Segurança Jurídica e Enquadramento", polaridade: "positiva" };
  if (t.includes("insalubridade e periculosidade"))
    return { eixo: "Segurança Jurídica e Enquadramento", polaridade: "positiva" };
  if (t.includes("insalubridade e atividade especial"))
    return { eixo: "Segurança Jurídica e Enquadramento", polaridade: "positiva" };

  if (t.includes("prevencao de acidentes"))
    return { eixo: "Prevenção e Cultura de Segurança", polaridade: "positiva" };
  if (t.includes("integracao de novos colaboradores"))
    return { eixo: "Prevenção e Cultura de Segurança", polaridade: "positiva" };
  if (t.includes("reduziram acidentes"))
    return { eixo: "Prevenção e Cultura de Segurança", polaridade: "positiva" };
  if (t.includes("lideranca esta treinada"))
    return { eixo: "Prevenção e Cultura de Segurança", polaridade: "positiva" };

  return null;
}

function faixaDoIndice(indice: number): string {
  if (indice >= 80) return "Consolidado";
  if (indice >= 60) return "Em evolução";
  if (indice >= 40) return "Em atenção";
  return "Crítico";
}

function formatarResposta(
  tipo: string,
  resposta: RespostaValor | undefined,
  opcoesPorId: Map<string, string>
): string | null {
  if (!resposta) return null;
  if (tipo === "escolha_unica" && resposta.option_id) {
    return opcoesPorId.get(resposta.option_id) ?? resposta.option_id;
  }
  if (tipo === "multipla_escolha" && resposta.texto) {
    return resposta.texto
      .split(",")
      .filter(Boolean)
      .map((id) => opcoesPorId.get(id) ?? id)
      .join(", ");
  }
  if ((tipo === "escala" || tipo === "slider") && resposta.nota !== null) {
    return tipo === "slider" ? `${resposta.nota} / 10` : `${resposta.nota} / 5`;
  }
  if (resposta.texto) return resposta.texto;
  return null;
}

// Prioridades obrigatórias e recomendadas conforme o número de colaboradores.
// Base legal de referência: NR-1 (integração e riscos psicossociais), NR-5 (CIPA)
// e NR-4 (SESMT). O dimensionamento exato de CIPA e SESMT também depende do grau
// de risco (CNAE) da atividade.
function prioridadesPorPorte(funcionarios: number | null): { porte: string; faixa: string; itens: PrioridadePorte[] } {
  const n = funcionarios ?? 0;

  const integracao: PrioridadePorte = {
    tag: "Obrigatório",
    titulo: "Integração e treinamento admissional",
    detalhe:
      "Todo colaborador admitido precisa de integração de segurança e ordem de serviço antes de iniciar as atividades. É o item mais cobrado em fiscalização e o mais fácil de comprovar.",
    oferta: "Treinamento de integração Operandis",
  };
  const palestraNr1: PrioridadePorte = {
    tag: "Recomendado",
    titulo: "Palestra de sensibilização NR-1",
    detalhe:
      "A NR-1 passou a exigir a gestão de riscos psicossociais e saúde mental. Uma palestra alinha a equipe, engaja a liderança e reduz afastamentos.",
    oferta: "Palestra NR-1 e saúde mental",
  };
  const designadoCipa: PrioridadePorte = {
    tag: "Recomendado",
    titulo: "Responsável capacitado pela CIPA",
    detalhe:
      "Empresas com até 19 colaboradores não formam comissão de CIPA, mas devem designar e capacitar um responsável pela pauta de prevenção.",
    oferta: "Capacitação de designado CIPA",
  };
  const dds: PrioridadePorte = {
    tag: "Recomendado",
    titulo: "Rotina de prevenção (DDS)",
    detalhe:
      "Diálogos periódicos de segurança criam cultura de prevenção com baixo custo e sustentam a defesa da empresa em caso de acidente.",
    oferta: "Programa de cultura de segurança",
  };
  const lideranca: PrioridadePorte = {
    tag: "Recomendado",
    titulo: "Treinamento de liderança",
    detalhe:
      "Líderes despreparados são o elo mais frágil da prevenção. Capacitar a liderança reduz acidentes e fortalece a defesa técnica.",
    oferta: "Capacitação de lideranças",
  };
  const cipa: PrioridadePorte = {
    tag: "Obrigatório",
    titulo: "CIPA e treinamento de cipeiros (NR-5)",
    detalhe:
      "A partir de 20 colaboradores, conforme o CNAE, a constituição da CIPA e o treinamento dos membros eleitos passam a ser obrigatórios.",
    oferta: "Treinamento de CIPA",
  };
  const sipat: PrioridadePorte = {
    tag: "Obrigatório",
    titulo: "SIPAT anual",
    detalhe:
      "A Semana Interna de Prevenção de Acidentes é obrigatória onde há CIPA e é uma das ações de maior impacto na cultura de segurança.",
    oferta: "Organização de SIPAT",
  };
  const psicossocial: PrioridadePorte = {
    tag: "Recomendado",
    titulo: "Gestão de riscos psicossociais (NR-1)",
    detalhe:
      "Com o time maior, o mapeamento e o plano de ação para saúde mental deixam de ser opcionais e passam a ser fiscalizáveis.",
    oferta: "Consultoria NR-1",
  };
  const trilha: PrioridadePorte = {
    tag: "Recomendado",
    titulo: "Trilha de treinamentos por função",
    detalhe:
      "Cada função exige NRs específicas. Uma trilha estruturada evita lacunas de treinamento que viram passivo em perícia.",
    oferta: "Trilha de treinamentos de NR",
  };
  const sesmt: PrioridadePorte = {
    tag: "Obrigatório",
    titulo: "Avaliar necessidade de SESMT (NR-4)",
    detalhe:
      "A partir de 50 colaboradores, dependendo do grau de risco, pode ser exigido Serviço Especializado em Segurança e Medicina do Trabalho.",
    oferta: "Estruturação de SESMT",
  };
  const indicadores: PrioridadePorte = {
    tag: "Recomendado",
    titulo: "Indicadores de SST e auditoria interna",
    detalhe:
      "Nesse porte, gerir a segurança por indicadores e auditar a conformidade periodicamente protege a empresa e reduz custo previdenciário.",
    oferta: "Gestão de indicadores e auditoria",
  };

  if (n <= 9) return { porte: "Microempresa", faixa: "até 9 colaboradores", itens: [integracao, designadoCipa, palestraNr1, dds] };
  if (n <= 19) return { porte: "Empresa de pequeno porte", faixa: "10 a 19 colaboradores", itens: [integracao, designadoCipa, sipat, lideranca, palestraNr1] };
  if (n <= 49) return { porte: "Empresa de médio porte", faixa: "20 a 49 colaboradores", itens: [cipa, sipat, integracao, psicossocial, trilha, lideranca] };
  if (n <= 99) return { porte: "Empresa de médio-grande porte", faixa: "50 a 99 colaboradores", itens: [cipa, sesmt, sipat, psicossocial, trilha, indicadores] };
  return { porte: "Empresa de grande porte", faixa: "100 ou mais colaboradores", itens: [sesmt, cipa, sipat, indicadores, psicossocial, lideranca] };
}

// Pesquisa nacional (fontes: TST, CNJ, Observatorio SST MPT/OIT, 2024)
const PANORAMA: PanoramaItem[] = [
  { valor: "2,1 mi", titulo: "novas ações trabalhistas em 2024", detalhe: "Alta de 14,1% sobre 2023 e o maior volume desde a reforma de 2017. Fonte: TST." },
  { valor: "R$ 50 bi", titulo: "pagos em condenações e acordos em 2024", detalhe: "Insalubridade e verbas rescisórias estão entre as causas mais frequentes. Fonte: CNJ." },
  { valor: "20,6%", titulo: "das novas ações são da indústria", detalhe: "A indústria é o 2º setor mais processado do país, à frente do comércio. Fonte: CNJ." },
  { valor: "742 mil", titulo: "acidentes de trabalho notificados em 2024", detalhe: "Uma morte a cada 3,5 horas no trabalho formal. Fonte: Observatório SST (MPT/OIT)." },
  { valor: "R$ 173 bi", titulo: "em benefícios acidentários do INSS desde 2012", detalhe: "Custo previdenciário direto de acidentes e doenças ocupacionais. Fonte: Observatório SST." },
  { valor: "+134%", titulo: "afastamentos por saúde mental (2022 a 2024)", detalhe: "A NR-1 passou a exigir a avaliação de riscos psicossociais. Fonte: OIT." },
];

export async function buscarDadosRelatorio(diagnosticoId: string): Promise<DadosRelatorio | null> {
  const supabase = createAdminClient();

  const { data: diagnostico } = await supabase
    .from("diagnostics")
    .select(
      "id, status, inicio, fim, score, company:companies(id, razao_social, fantasia, cnpj, cidade, estado, segmento, responsavel, email, telefone, funcionarios)"
    )
    .eq("id", diagnosticoId)
    .single();

  if (!diagnostico) return null;

  const empresaRaw = Array.isArray(diagnostico.company) ? diagnostico.company[0] : diagnostico.company;
  if (!empresaRaw) return null;

  const { data: categorias } = await supabase
    .from("categories")
    .select("id, nome, ordem, questions(id, titulo, tipo, ordem, options(id, texto))")
    .order("ordem", { ascending: true });

  const { data: respostas } = await supabase
    .from("answers")
    .select("question_id, option_id, texto, nota")
    .eq("diagnostic_id", diagnosticoId);

  const respostasPorPergunta = new Map<string, RespostaValor>((respostas ?? []).map((r) => [r.question_id, r]));

  const perguntasFlat: PerguntaFlat[] = [];
  for (const categoria of categorias ?? []) {
    for (const q of categoria.questions ?? []) {
      perguntasFlat.push({ id: q.id, titulo: q.titulo, tipo: q.tipo });
    }
  }

  const acharResposta = (palavraChave: string): string => {
    const pergunta = perguntasFlat.find((p) => normalizar(p.titulo).includes(palavraChave));
    if (!pergunta) return "";
    return (respostasPorPergunta.get(pergunta.id)?.texto ?? "").trim();
  };

  // ---- Indice e eixos ----
  const eixosMapa = new Map<string, { fav: number; desf: number }>();
  let favTotal = 0;
  let desfTotal = 0;

  for (const p of perguntasFlat) {
    if (p.tipo !== "sim_nao") continue;
    const regra = classificarPergunta(p.titulo);
    if (!regra) continue;
    const valor = (respostasPorPergunta.get(p.id)?.texto ?? "").trim();
    if (valor !== "Sim" && valor !== "Não") continue;

    const favoravel =
      (regra.polaridade === "positiva" && valor === "Sim") || (regra.polaridade === "risco" && valor === "Não");

    const atual = eixosMapa.get(regra.eixo) ?? { fav: 0, desf: 0 };
    if (favoravel) {
      atual.fav += 1;
      favTotal += 1;
    } else {
      atual.desf += 1;
      desfTotal += 1;
    }
    eixosMapa.set(regra.eixo, atual);
  }

  const totalAvaliado = favTotal + desfTotal;
  const indice = totalAvaliado > 0 ? Math.round((favTotal / totalAvaliado) * 100) : 0;
  const faixaRotulo = faixaDoIndice(indice);

  const eixos: Eixo[] = EIXOS_ORDEM.filter((nome) => eixosMapa.has(nome)).map((nome) => {
    const dadosEixo = eixosMapa.get(nome)!;
    const total = dadosEixo.fav + dadosEixo.desf;
    const pct = total > 0 ? Math.round((dadosEixo.fav / total) * 100) : 0;
    return { nome, pct, fav: dadosEixo.fav, total };
  });

  // ---- Alertas prioritarios ----
  const alertas: Alerta[] = [];

  if (acharResposta("notificacao") === "Sim") {
    alertas.push({
      severidade: "alta",
      titulo: "Empresa já sofreu notificação, autuação ou multa em SST",
      detalhe:
        "Há histórico de fiscalização com autuação. Isso indica passivo aberto e risco de reincidência sem um plano de regularização documentado.",
    });
  }
  const processo = acharResposta("ja teve processo trabalhista");
  const assistencia = acharResposta("durante a pericia");
  if (processo === "Sim" && assistencia !== "Sim") {
    alertas.push({
      severidade: "alta",
      titulo: "Passivo trabalhista sem assistência técnica na perícia",
      detalhe:
        "A empresa já respondeu a processo trabalhista e declarou não ter tido assistência técnica pericial. Perícias sem laudo de contraprova costumam elevar o valor das condenações.",
    });
  } else if (processo === "Sim") {
    alertas.push({
      severidade: "media",
      titulo: "Histórico de processo trabalhista",
      detalhe: "Existe histórico de ação trabalhista. Mesmo com assistência técnica, vale mapear a causa raiz para evitar recorrência.",
    });
  }
  if (acharResposta("documentacao") === "Não") {
    alertas.push({
      severidade: "alta",
      titulo: "Documentação de Medicina do Trabalho não está comprovadamente em dia",
      detalhe:
        "A documentação de Medicina do Trabalho é a primeira linha de defesa em uma autuação ou ação trabalhista. Documentação vencida ou incompleta é o achado mais comum em fiscalizações.",
    });
  }
  if (acharResposta("seguro quanto aos impactos") === "Não") {
    alertas.push({
      severidade: "media",
      titulo: "Insegurança quanto aos impactos legais da Medicina do Trabalho",
      detalhe:
        "O responsável declarou não se sentir seguro sobre as implicações legais. Isso sinaliza necessidade de orientação técnica próxima e recorrente.",
    });
  }
  if (acharResposta("paga insalubridade") === "Sim" && acharResposta("insalubridade e periculosidade") === "Não") {
    alertas.push({
      severidade: "media",
      titulo: "Paga adicionais sem domínio técnico do enquadramento",
      detalhe:
        "A empresa paga insalubridade ou periculosidade, mas declarou não conhecer a diferença entre os enquadramentos. Pagamento indevido gera custo desnecessário; pagamento a menor gera passivo.",
    });
  }
  if (acharResposta("vulneravel") === "Não") {
    alertas.push({
      severidade: "media",
      titulo: "Possível vulnerabilidade não avaliada em adicionais",
      detalhe:
        "A empresa não paga adicionais e declarou não ter certeza de que está protegida. Sem laudo técnico, a ausência de pagamento pode virar passivo em perícia.",
    });
  }
  if (acharResposta("lideranca esta treinada") === "Não") {
    alertas.push({
      severidade: "media",
      titulo: "Liderança não treinada em Medicina do Trabalho",
      detalhe: "Líderes despreparados são o elo mais frágil da prevenção. Treinar a liderança reduz acidentes e fortalece a defesa em eventual ação.",
    });
  }

  const alertasAltos = alertas.filter((a) => a.severidade === "alta").length;
  const nivelRisco: "Alto" | "Médio" | "Baixo" =
    alertasAltos > 0 || indice < 40 ? "Alto" : indice < 60 || alertas.length > 0 ? "Médio" : "Baixo";

  // ---- Resumo executivo automatico ----
  const eixosFortes = eixos.filter((e) => e.pct >= 70).map((e) => e.nome);
  const eixosFracos = eixos.filter((e) => e.pct < 50).map((e) => e.nome);
  const nomeEmpresa = empresaRaw.fantasia || empresaRaw.razao_social || "A empresa";

  const partesResumo: string[] = [];
  partesResumo.push(
    `${nomeEmpresa} alcançou um Índice de Maturidade em Medicina do Trabalho de ${indice} de 100, classificado como ${faixaRotulo.toLowerCase()}.`
  );
  if (eixosFortes.length > 0) partesResumo.push(`Apresenta bom desempenho em ${eixosFortes.join(", ")}.`);
  if (eixosFracos.length > 0)
    partesResumo.push(`Os principais pontos de atenção estão em ${eixosFracos.join(", ")}, que exigem ação estruturada.`);
  if (alertasAltos > 0) {
    partesResumo.push(`Foram identificados ${alertasAltos} alerta(s) de severidade alta, com potencial de gerar passivo relevante se não tratados.`);
  } else if (alertas.length > 0) {
    partesResumo.push(`Não há alertas críticos, mas existem ${alertas.length} ponto(s) de atenção a acompanhar.`);
  } else {
    partesResumo.push("Não foram identificados alertas relevantes neste ciclo, o que indica uma gestão madura de Medicina do Trabalho.");
  }
  const resumoExecutivo = partesResumo.join(" ");

  // ---- Plano de acao ----
  const acoes30: string[] = [];
  const acoes60: string[] = [];
  const acoes90: string[] = [];

  if (acharResposta("documentacao") === "Não") {
    acoes30.push("Levantar toda a documentação de Medicina do Trabalho vigente e listar o que está vencido ou ausente.");
    acoes60.push("Regularizar a documentação pendente e definir um calendário de renovação.");
  }
  if (alertasAltos > 0 || processo === "Sim") {
    acoes30.push("Levantar o histórico de autuações e ações trabalhistas e mapear a causa raiz de cada uma.");
    acoes90.push("Estruturar defesa técnica com laudos periciais para blindar a empresa em futuras ações.");
  }
  if (acharResposta("lideranca esta treinada") === "Não") {
    acoes60.push("Realizar treinamento de liderança em Medicina do Trabalho e responsabilidades legais.");
  }
  if (acharResposta("prevencao de acidentes") === "Não") {
    acoes90.push("Implantar programa contínuo de prevenção de acidentes e doenças ocupacionais.");
  }
  if (acoes30.length === 0) acoes30.push("Consolidar o inventário de riscos e validar os controles já existentes.");
  if (acoes60.length === 0) acoes60.push("Estruturar a gestão de riscos psicossociais exigida pela NR-1 (saúde mental).");
  if (acoes90.length === 0) acoes90.push("Definir indicadores de SST e uma rotina de revisão trimestral com a liderança.");

  // ---- Recomendacoes Operandis ----
  const recomendacoes: string[] = [];
  if (acharResposta("documentacao") === "Não") recomendacoes.push("Auditoria da documentação de Medicina do Trabalho com plano de regularização.");
  if (processo === "Sim" || alertasAltos > 0) recomendacoes.push("Assessoria técnica pericial e apoio em defesa de ações trabalhistas.");
  if (acharResposta("insalubridade e periculosidade") === "Não" || acharResposta("insalubridade e atividade especial") === "Não")
    recomendacoes.push("Revisão de enquadramento de insalubridade e periculosidade por laudo técnico.");
  if (acharResposta("lideranca esta treinada") === "Não") recomendacoes.push("Capacitação de lideranças e trilha de treinamentos de NR.");
  recomendacoes.push("Gestão de riscos psicossociais e saúde mental conforme a NR-1.");

  const porte = prioridadesPorPorte(empresaRaw.funcionarios ?? null);

  // ---- Anexo: respostas por categoria ----
  const categoriasRespondidas: CategoriaRespondida[] = [];
  for (const categoria of categorias ?? []) {
    const perguntasOrdenadas = [...(categoria.questions ?? [])].sort((a, b) => a.ordem - b.ordem);
    if (perguntasOrdenadas.length === 0) continue;
    categoriasRespondidas.push({
      id: categoria.id,
      nome: categoria.nome,
      perguntas: perguntasOrdenadas.map((pergunta) => {
        const opcoesPorId = new Map((pergunta.options ?? []).map((o: { id: string; texto: string }) => [o.id, o.texto]));
        const resposta = respostasPorPergunta.get(pergunta.id);
        return {
          id: pergunta.id,
          titulo: pergunta.titulo,
          tipo: pergunta.tipo,
          valorFormatado: formatarResposta(pergunta.tipo, resposta, opcoesPorId),
        };
      }),
    });
  }

  return {
    diagnosticoId,
    status: diagnostico.status,
    inicio: diagnostico.inicio,
    fim: diagnostico.fim,
    empresa: {
      razaoSocial: empresaRaw.razao_social,
      fantasia: empresaRaw.fantasia,
      cnpj: empresaRaw.cnpj,
      cidade: empresaRaw.cidade,
      estado: empresaRaw.estado,
      segmento: empresaRaw.segmento,
      responsavel: empresaRaw.responsavel,
      email: empresaRaw.email,
      funcionarios: empresaRaw.funcionarios,
    },
    indice,
    faixaRotulo,
    nivelRisco,
    favTotal,
    totalAvaliado,
    eixos,
    alertas,
    resumoExecutivo,
    acoes30,
    acoes60,
    acoes90,
    recomendacoes,
    porte,
    panorama: PANORAMA,
    categorias: categoriasRespondidas,
  };
}
