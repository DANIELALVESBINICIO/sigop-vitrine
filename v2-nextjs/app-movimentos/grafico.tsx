"use client";

import { Bar, BarChart, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import type { Saldo } from "./tabela";

// Uma série só: uma cor e nenhuma legenda. A tabela é a versão em texto.
const config = { saldo: { label: "Saldo", color: "var(--chart-1)" } } satisfies ChartConfig;

export function GraficoSaldos({ dados }: { dados: Saldo[] }) {
  const maiores = [...dados].sort((a, b) => b.saldo - a.saldo).slice(0, 8);

  return (
    <figure>
      <figcaption className="mb-2 text-sm text-muted-foreground">
        {dados.length > 8 ? "Os 8 maiores saldos" : "Saldo por item"}
      </figcaption>
      <ChartContainer
        config={config}
        className="aspect-auto w-full"
        style={{ height: maiores.length * 36 + 32 }}
      >
        <BarChart data={maiores} layout="vertical" accessibilityLayer>
          <XAxis type="number" tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="item" width={96} tickLine={false} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar
            dataKey="saldo"
            fill="var(--color-saldo)"
            radius={[0, 4, 4, 0]}
            barSize={18}
            isAnimationActive={false}
          />
        </BarChart>
      </ChartContainer>
    </figure>
  );
}
