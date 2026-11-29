# Deploy Edge — Acessos

Project ref: `xbudnftutemakjbgxayf`

| Função lógica | URL real no deploy |
|---------------|--------------------|
| ia-query | `/functions/v1/ia-query` |
| invite-membro (código: INVITE_MEMBRO_EDGE_URL) | `/functions/v1/super-worker` |
| provision-empresa | `/functions/v1/provision-empresa` |
| set-membro-bloqueio | `/functions/v1/set-membro-bloqueio` |

O cliente deve apontar o convite para **super-worker** (nome publicado no dashboard). Redeploy com o nome `invite-membro` só se quiser alinhar o slug ao nome lógico.
