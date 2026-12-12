import { z } from "zod";

export const esquemaMovimento = z.object({
  item: z.string().trim().min(1, "Informe o item").max(100, "Item muito longo"),
  tipo: z.enum(["entrada", "saida"], { error: "Escolha entrada ou saída" }),
  quantidade: z.coerce
    .number({ error: "Quantidade inválida" })
    .positive("A quantidade deve ser maior que zero"),
});

// Traduz a recusa do banco. A regra mora lá; aqui só se explica.
export function mensagemDoBanco(mensagem: string) {
  if (mensagem === "saldo insuficiente") return "Saldo insuficiente para essa saída.";
  if (mensagem.includes("row-level security")) return "Você não tem permissão para lançar.";
  return "Não foi possível lançar.";
}
