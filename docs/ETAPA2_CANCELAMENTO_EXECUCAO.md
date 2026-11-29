# ETAPA 2 — Execução de cancelamento de venda

## O que mudou
- Política pura em `src/domain/pure/cancelamento-policy.mjs` (+ `.js` browser).
- Orquestração em `src/modules/caixa/cancelamento-service.js`.
- `cancelarVenda` grava status `cancelado` **e** movimento `estorno_venda` (rasto).
- UI: `modal-cancelar-venda` (motivo + chave se >15 min); sem `window.prompt`.

## Testes
```bash
npx vitest run tests/cancelamento-policy.test.js
```

## Dependências Etapa 1
Aplicar `docs/ETAPA1_CANCELAMENTO_SCHEMA.sql` para capacidades e chaves no servidor.
Edge `verify-cancel-key` opcional; sem ela, owner e caminho legacy seguem a política documentada.
