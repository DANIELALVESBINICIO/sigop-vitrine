"use client";

import { useActionState } from "react";
import { useConexao } from "@/components/conexao";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lancarMovimento } from "./actions";

const tipos = [
  { valor: "entrada", rotulo: "Entrada" },
  { valor: "saida", rotulo: "Saída" },
];

export function Formulario() {
  const [estado, enviar, enviando] = useActionState(lancarMovimento, { ok: false, mensagem: "" });
  const online = useConexao();

  return (
    <form action={enviar} className="space-y-4">
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="mb-2 text-sm font-medium">Tipo</legend>
        {tipos.map(({ valor, rotulo }) => (
          <label
            key={valor}
            className="flex h-12 items-center justify-center gap-2 rounded-lg border text-base has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground"
          >
            <input
              type="radio"
              name="tipo"
              value={valor}
              required
              defaultChecked={estado.campos?.tipo === valor}
            />
            {rotulo}
          </label>
        ))}
      </fieldset>
      <div className="space-y-2">
        <Label htmlFor="item">Item</Label>
        <Input
          id="item"
          name="item"
          required
          maxLength={100}
          defaultValue={estado.campos?.item}
          className="h-12"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="quantidade">Quantidade</Label>
        <Input
          id="quantidade"
          name="quantidade"
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          required
          defaultValue={estado.campos?.quantidade}
          className="h-12"
        />
      </div>
      <Button type="submit" disabled={enviando || !online} className="h-12 w-full text-base">
        {enviando ? "Lançando..." : "Lançar"}
      </Button>
      <p role="status" className={estado.ok ? "text-sm" : "text-sm text-destructive"}>
        {estado.mensagem}
      </p>
    </form>
  );
}
