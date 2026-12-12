"use client";

import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  rowSortingFeature,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export type Saldo = { item: string; saldo: number };

const features = tableFeatures({
  columnFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { basic: sortFn_basic, text: sortFn_text },
});

const coluna = createColumnHelper<typeof features, Saldo>();
const colunas = coluna.columns([
  coluna.accessor("item", { header: "Item", sortFn: "text", filterFn: "includesString" }),
  coluna.accessor("saldo", { header: "Saldo", sortFn: "basic" }),
]);

export function TabelaSaldos({ dados }: { dados: Saldo[] }) {
  const table = useTable({ features, data: dados, columns: colunas });
  const busca = table.getColumn("item");
  const linhas = table.getRowModel().rows;

  return (
    <div className="space-y-2">
      <Input
        type="search"
        aria-label="Buscar item"
        placeholder="Buscar item"
        className="h-12"
        value={(busca?.getFilterValue() as string) ?? ""}
        onChange={(e) => busca?.setFilterValue(e.target.value)}
      />
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((grupo) => (
            <TableRow key={grupo.id}>
              {grupo.headers.map((h) => {
                const ordem = h.column.getIsSorted();
                return (
                  <TableHead
                    key={h.id}
                    aria-sort={ordem ? (ordem === "asc" ? "ascending" : "descending") : "none"}
                  >
                    <button
                      type="button"
                      className="h-10 font-medium"
                      onClick={h.column.getToggleSortingHandler()}
                    >
                      <table.FlexRender header={h} /> {ordem === "asc" ? "↑" : ordem === "desc" ? "↓" : "↕"}
                    </button>
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {linhas.map((linha) => (
            <TableRow key={linha.id}>
              {linha.getAllCells().map((celula) => (
                <TableCell key={celula.id} className="py-3">
                  <table.FlexRender cell={celula} />
                </TableCell>
              ))}
            </TableRow>
          ))}
          {linhas.length === 0 && (
            <TableRow>
              <TableCell colSpan={2}>Nenhum item com esse nome.</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
