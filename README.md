# SIGOP · vitrine

Vitrine do **SIGOP** (Sistema Integrado de Gestão Operacional e Processos), um sistema que construí para dar rastreabilidade a andaimes industriais.

> **Tudo aqui é fictício.** Empresas, obras, pessoas, IDs e quantidades são inventados ("Empresa X", "Obra A", `AND-A-001`). Não há planilhas, exports, chaves nem endereços de projetos reais. O código de regras e o esquema SQL são os que uso; os dados não.

## O problema real

Em obras industriais, o andaime é montado, usado, desmontado e **montado de novo com o mesmo identificador**. Sem registro estruturado:

- ninguém sabe em que momento aquele andaime foi montado, por quem, em que local, por quanto tempo;
- ao reaproveitar um ID, a informação da vez anterior é sobrescrita ou se perde;
- fotos ficam soltas no celular, sem ligação com o andaime nem com a montagem;
- o material (quantidade enviada, recebida, aceita) é conferido em planilhas, sem histórico confiável.

Resultado: **andaimes sem rastreabilidade**, retrabalho, discussão sobre quem montou o quê e dificuldade de provar o que aconteceu.

## O que o sistema faz

| Ideia | Como funciona | Onde ver |
|---|---|---|
| **Ciclos** | Cada vez que um ID é reutilizado abre-se o ciclo seguinte (1, 2, 3…). O ciclo anterior ainda ativo é encerrado automaticamente. | [`src/regras-ciclo.js`](src/regras-ciclo.js), [testes](tests/regras-ciclo.test.mjs) |
| **Histórico que nunca se apaga** | Só inclusão: nada é editado nem apagado. Mudança = evento novo; o estado atual é calculado dos eventos. Na v2 isso é imposto **no banco** (trigger bloqueia UPDATE/DELETE; correção é novo registro com motivo). | [`banco/001_…sql`](banco/001_movimentos_historico_imutavel.sql) |
| **Fotos vinculadas** | Fotos ligadas ao ID **e** ao ciclo, até 3 por envio, nome gerado pelo sistema: `AND-A-001_CICLO_02_20260208_040000_01.jpg`. | aba *Fotos* do painel |
| **Painéis** | Visão por obra e setor, tempo mediano de montagem, datas inconsistentes marcadas (não "consertadas"), histórico por andaime. | [`painel/`](painel/index.html), [`hub/`](hub/index.html) |
| **Permissão no banco** | Quem lança × quem só consulta, com RLS; esconder botão na tela não conta como segurança. | [`banco/002_…sql`](banco/002_papeis_e_permissoes.sql) |

Regras de negócio que guiam o desenho: saldo é sempre **calculado** dos movimentos (nunca digitado); **enviado ≠ aceito**; a regra mora no banco e no servidor, não só na tela.

### Prints (dados fictícios)

| | |
|---|---|
| ![Painel](docs/prints/painel.png) | ![Histórico](docs/prints/historico.png) |
| Painel: indicadores, filtros e lista por ciclo | Histórico de um andaime: eventos que nunca se apagam |
| ![Cadastro](docs/prints/cadastro.png) | ![Fotos](docs/prints/fotos.png) |
| Cadastro: ciclo calculado pelo sistema | Fotos ligadas ao ID e ao ciclo |

![Hub](docs/prints/hub.png)

## Stack

- **Versão 1:** Microsoft 365 (formulários e fluxos automatizados gravando em listas).
- **Versão 2:** **Supabase** (Postgres com RLS, triggers e testes pgTAP) e **Next.js** (React, TypeScript, Zod, Server Actions), com testes automatizados e CI.

## O que há neste repositório

```
src/regras-ciclo.js     regras de ciclo (funções puras, sem dependências)
tests/                  testes das regras (node:test)
painel/                 painel de rastreabilidade, abre direto no navegador
hub/                    página de entrada dos painéis
banco/                  esquema SQL da v2 (histórico imutável, papéis) + testes pgTAP
v2-nextjs/              trechos da v2: validação, lançamento de movimentos, tabela e gráfico
docs/prints/            capturas de tela com dados fictícios
```

`v2-nextjs/` são **trechos** para leitura (não roda sozinho: faltam os arquivos de configuração e de conexão).

## Como rodar

```bash
npm test                 # testes das regras de ciclo (Node 20+)
# painel: abra painel/index.html no navegador (sem servidor, sem instalação)
```

## Meu papel

Sou o **desenvolvedor único** do SIGOP: levantei o processo, desenhei o modelo de dados e as regras, construí a v1 em Microsoft 365 e estou construindo a v2 em Supabase e Next.js. Venho da **área técnica**, não da programação, e foi essa vivência que definiu o que o sistema precisa garantir.

## Contato

**Daniel Alves Binicio** · [LinkedIn](https://www.linkedin.com/in/daniel-alves-binicio-40303b1b1/) · da4093469@gmail.com
