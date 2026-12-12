import Link from "next/link";
import { Suspense } from "react";
import { sair } from "@/app/entrar/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { criarClienteServidor } from "@/lib/supabase/server";
import { Formulario } from "./formulario";
import { GraficoSaldos } from "./grafico";
import { TabelaSaldos } from "./tabela";

async function Saldos() {
  const supabase = await criarClienteServidor();
  const { data: login } = await supabase.auth.getClaims();
  if (!login) {
    return (
      <div className="space-y-2">
        <p>Entre para ver os saldos.</p>
        <Link href="/entrar" className={buttonVariants({ className: "h-12 w-full text-base" })}>
          Entrar
        </Link>
      </div>
    );
  }

  const { data: papeis } = await supabase.from("papeis_usuarios").select("papel");
  if (!papeis?.length) {
    return <p role="status">Seu usuário ainda não tem permissão. Peça a quem administra o sistema.</p>;
  }

  const { data, error } = await supabase.from("saldos").select("item, saldo").order("item");
  const dados = (data ?? []).map((l) => ({ item: l.item ?? "", saldo: Number(l.saldo ?? 0) }));

  return (
    <div className="space-y-4">
      {error ? (
        <p role="alert" className="text-destructive">
          Não foi possível carregar os saldos.
        </p>
      ) : dados.length === 0 ? (
        <p className="text-muted-foreground">Nenhum movimento ainda.</p>
      ) : (
        <>
          <TabelaSaldos dados={dados} />
          <GraficoSaldos dados={dados} />
        </>
      )}
      <form action={sair}>
        <Button type="submit" variant="outline" className="h-12 w-full">
          Sair
        </Button>
      </form>
    </div>
  );
}

export default function Pagina() {
  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-semibold">Movimentos</h1>
      <Card>
        <CardContent>
          <Formulario />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Saldos</CardTitle>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<p className="text-muted-foreground">Carregando...</p>}>
            <Saldos />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}
