import type { Question } from "@/lib/types";

export type RespostaValor = {
  option_id?: string;
  texto?: string;
  nota?: number;
};

// Etapas de apresentação do questionário (aprovadas pelo Kauê), em termos
// de número de exibição da pergunta (1..15) — não de "ordem" no banco.
// As perguntas condicionais aninhadas (ex.: "Especifique:") não contam
// nessa numeração; as condicionais numeradas (perguntas 13 e 14) contam.
export const ETAPAS_QUESTIONARIO: Array<[number, number]> = [
  [1, 3],
  [4, 6],
  [7, 9],
  [10, 11],
  [12, 14],
  [15, 15],
];

// Uma pergunta é "aninhada" (campo condicional auxiliar, sem número
// próprio — ex.: "Especifique:", "Qual programa foi implantado?") quando
// sua condição aponta para uma pergunta-pai que está na MESMA ordem dela.
// Perguntas condicionais que têm ordem própria e distinta da pergunta-pai
// (ex.: perguntas 13 e 14, condicionadas à 12) são perguntas numeradas de
// verdade, só que exibidas condicionalmente.
export function ehPerguntaAninhada(
  pergunta: Question,
  perguntasPorId: Map<string, Question>
): boolean {
  if (!pergunta.condicao) return false;
  const pai = perguntasPorId.get(pergunta.condicao.question_id);
  return !!pai && pai.ordem === pergunta.ordem;
}

// Lista de perguntas "principais": as que recebem numeração 1..N exibida
// ao usuário (exclui os campos condicionais aninhados).
export function perguntasPrincipais(perguntas: Question[]): Question[] {
  const porId = new Map(perguntas.map((p) => [p.id, p]));
  return perguntas
    .filter((p) => !ehPerguntaAninhada(p, porId))
    .sort((a, b) => a.ordem - b.ordem);
}

// Encontra o campo condicional aninhado de uma pergunta principal, se houver.
export function perguntaAninhadaDe(
  pergunta: Question,
  todasPerguntas: Question[]
): Question | undefined {
  return todasPerguntas.find(
    (p) => p.condicao?.question_id === pergunta.id && p.ordem === pergunta.ordem
  );
}

// Avalia se a condição de uma pergunta condicional está satisfeita pela
// resposta atual da pergunta-pai. Trata especificamente múltipla escolha
// (onde a resposta é uma lista de IDs de opção separados por vírgula em
// `texto`): resolve a option cujo `valor`/`texto` corresponde ao valor da
// condição, e verifica se o ID dela está entre os selecionados — nunca
// compara `texto === condicao.valor` diretamente nesse caso.
export function condicaoSatisfeita(
  pergunta: Question,
  respostas: Record<string, RespostaValor>,
  perguntasPorId: Map<string, Question>
): boolean {
  if (!pergunta.condicao) return true;

  const pai = perguntasPorId.get(pergunta.condicao.question_id);
  const respostaPai = respostas[pergunta.condicao.question_id];
  if (!pai || !respostaPai) return false;

  if (pai.tipo === "multipla_escolha") {
    const alvo = pergunta.condicao.valor.toLowerCase();
    const opcaoAlvo = pai.options?.find(
      (o) => (o.valor ?? "").toLowerCase() === alvo || o.texto.toLowerCase() === alvo
    );
    if (!opcaoAlvo) return false;
    const idsSelecionados = (respostaPai.texto ?? "").split(",").filter(Boolean);
    return idsSelecionados.includes(opcaoAlvo.id);
  }

  return respostaPai.texto === pergunta.condicao.valor;
}
