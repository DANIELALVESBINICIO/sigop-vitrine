import { describe, expect, it } from "vitest";
import { esquemaMovimento, mensagemDoBanco } from "./movimentos";

const ok = { item: "parafuso", tipo: "entrada", quantidade: "10" };

describe("esquemaMovimento", () => {
  it("aceita um lançamento válido e converte a quantidade", () => {
    expect(esquemaMovimento.parse(ok)).toEqual({ item: "parafuso", tipo: "entrada", quantidade: 10 });
  });

  it("tira espaços do item", () => {
    expect(esquemaMovimento.parse({ ...ok, item: "  porca  " }).item).toBe("porca");
  });

  it.each([
    ["item vazio", { ...ok, item: "   " }, "Informe o item"],
    ["item enorme", { ...ok, item: "x".repeat(101) }, "Item muito longo"],
    ["tipo ausente", { ...ok, tipo: "" }, "Escolha entrada ou saída"],
    ["quantidade zero", { ...ok, quantidade: "0" }, "maior que zero"],
    ["quantidade negativa", { ...ok, quantidade: "-3" }, "maior que zero"],
    ["quantidade em texto", { ...ok, quantidade: "abc" }, "Quantidade inválida"],
  ])("recusa %s", (_nome, entrada, mensagem) => {
    const r = esquemaMovimento.safeParse(entrada);
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toContain(mensagem);
  });
});

describe("mensagemDoBanco", () => {
  it("traduz a regra do saldo", () => {
    expect(mensagemDoBanco("saldo insuficiente")).toBe("Saldo insuficiente para essa saída.");
  });

  it("traduz a falta de permissão", () => {
    expect(mensagemDoBanco('new row violates row-level security policy for table "movimentos"')).toContain(
      "permissão",
    );
  });

  it("não vaza detalhe desconhecido do banco", () => {
    expect(mensagemDoBanco('duplicate key value violates "pk_secreta"')).toBe("Não foi possível lançar.");
  });
});
