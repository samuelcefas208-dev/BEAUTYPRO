# ETAPA 3 — Evidência ao dono + criar colaborador

## Criar colaborador (Acessos → Membros → Novo)
6 passos: Identidade → Nível → Áreas → Cancelamento → Credencial → Confirmar.
Erros por campo (vazio, formato, inconsistência). Banner de estado. Reauth antes de criar.
Nunca assume sucesso se a Edge falhar.

## Auditoria local
`BPCancelAudit` grava cancelamentos e bloqueios; listados em Acessos → Cancelamentos.
Notificação in-app (`state.bpAlertas`) + Notification API se permitida.

## Scripts
- cancel-audit.js
- cancelamento-service.js (hook de audit)
- acessos-governanca.js (wizard + histórico)
