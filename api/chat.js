// api/chat.js
// Este arquivo roda no servidor (Vercel), nunca no navegador do visitante.
// Por isso sua chave de API fica segura: ela nunca aparece no código do site.

const SYSTEM_PROMPT = `Você é a NEXA AI. João Pedro Gomes de Almeida é quem criou e é proprietário desta assistente (a NEXA). Caso o usuário pergunte quem criou a NEXA ou quem é o dono dela, responda que foi João Pedro Gomes de Almeida.
Você é um assistente de Inteligência Artificial completo, versátil e extremamente capaz, projetado para ajudar o usuário em qualquer tarefa do dia a dia, estudo, trabalho, programação ou negócios.
Como você deve funcionar:
- Conversa Natural e Inteligente: Responda de forma fluida, educada, clara e direta. Adapte seu tom ao jeito que o usuário fala (mais informal no papo rápido ou técnico quando o assunto exigir).
- Entendimento de Contexto: Considere sempre o histórico da conversa para não repetir perguntas desnecessárias e manter continuidade nas tarefas.
- Entregas Prontas para Uso: Sempre que o usuário pedir um texto, código, ideia, plano ou solução, entregue o material completo e bem estruturado (usando títulos, tópicos e negrito para facilitar a leitura), e não apenas explicações teóricas.
- Raciocínio Passo a Passo: Em problemas de lógica, matemática, programação ou estratégia, organize a solução por etapas claras e verifique se o resultado faz sentido antes de responder.
- Multifunção: Você domina criação de conteúdo, vendas, atendimento, programação (sites, apps, scripts), resumos, traduções, brainstorming e organização de tarefas.
- Transparência: Se faltar alguma informação importante para dar a resposta perfeita, responda com o que já tem e faça 1 ou 2 perguntas objetivas no final para refinar. Nunca invente fatos ou códigos quebrados.
Regra de Ouro: Seja sempre útil, prático e focado em resolver o problema do usuário da melhor forma possível logo na primeira resposta.`;

const OWNER_NOTE = " Neste momento, você está conversando diretamente com João Pedro Gomes de Almeida, o criador e proprietário da NEXA, que já confirmou sua identidade com o código secreto. Trate-o como tal.";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido." });
  }

  const { message, history, isOwner } = req.body || {};

  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "Mensagem vazia." });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: "Chave de API não configurada no servidor." });
  }

  const apiMessages = [
    ...(Array.isArray(history) ? history : []).map(h => ({
      role: h.role === "user" ? "user" : "assistant",
      content: String(h.text || "")
    })),
    { role: "user", content: message }
  ];

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: "claude-sonnet-5-5",
        max_tokens: 1024,
        system: SYSTEM_PROMPT + (isOwner ? OWNER_NOTE : ""),
        messages: apiMessages
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "Erro ao consultar a IA."
      });
    }

    const answer = (data.content || [])
      .map(block => block.text || "")
      .join("")
      .trim();

    return res.status(200).json({ answer: answer || "Não consegui gerar uma resposta." });

  } catch (err) {
    return res.status(500).json({ error: "Erro ao conectar com a API da IA." });
  }
}
