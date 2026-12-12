"use server";

import { refresh } from "next/cache";
import { esquemaMovimento, mensagemDoBanco } from "@/lib/movimentos";
import { registrar } from "@/lib/log";
import { criarClienteServidor } from "@/lib/supabase/server";

type Campos = { item: string; tipo: string; quantidade: string };
export type Estado = { ok: boolean; mensagem: string; campos?: Campos };

// Toda Server Action é um endereço público: validar e conferir o login aqui dentro.
export async function lancarMovimento(_anterior: Estado, formData: FormData): Promise<Estado> {
  // Em caso de erro, devolvemos o que foi digitado para ninguém redigitar.
  const campos: Campos = {
    item: String(formData.get("item") ?? ""),
    tipo: String(formData.get("tipo") ?? ""),
    quantidade: String(formData.get("quantidade") ?? ""),
  };
  const erro = (mensagem: string) => ({ ok: false, mensagem, campos });

  const dados = esquemaMovimento.safeParse(campos);
  if (!dados.success) return erro(dados.error.issues[0].message);

  const supabase = await criarClienteServidor();
  const { data: login } = await supabase.auth.getClaims();
  if (!login) return erro("Entre para lançar.");

  const { item, tipo, quantidade } = dados.data;
  const { error } = await supabase
    .from("movimentos")
    .insert({ item, quantidade: tipo === "saida" ? -quantidade : quantidade });
  if (error) {
    // recusa esperada (regra do banco) não é incidente; o resto é
    if (!["P0001", "42501"].includes(error.code))
      registrar("error", "lancar_movimento_falhou", { codigo: error.code });
    return erro(mensagemDoBanco(error.message));
  }

  refresh();
  return { ok: true, mensagem: "Lançado." };
}
