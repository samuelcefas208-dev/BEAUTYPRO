# ETAPA 1 — Contrato de governação: cancelamento de vendas
## BeautyPro · Fechado para implementação · Não é a Etapa 2 (execução na Caixa)

### Objectivo desta etapa
Definir **quem pode o quê**, **com que prova**, **em que tempo**, e **onde o dono gere isso** — sem ainda alterar o botão de cancelar venda na Caixa.

### Leis (não negociáveis neste contrato)

1. Proprietário (`is_owner` / `saloes.owner_user_id`) é soberania máxima.
2. Poderes sensíveis só por **concessão individual** do proprietário — nunca “porque é gerente”.
3. **Opção B:** acima de 15 minutos (relógio **servidor**), se o solicitante não é o proprietário, exige **aprovação** de pessoa com capacidade `aprovar_cancelamento` concedida pelo proprietário.
4. Capacidades distintas (não um único boolean):
   - `solicitar_cancelamento`
   - `aprovar_cancelamento`
   - `executar_cancelamento`
   - `administrar_cancelamento` (conceder/suspender/revogar — reservado ao proprietário na v1)
   - `consultar_historico_sensivel`
5. Validação sensível no **servidor** (Edge + RLS). UI não é fechadura.
6. Chave de cancelamento: **individual**, hash no servidor, mostrada **uma vez** na concessão; **revogar/rodar** com reauth do dono; **não** reexibir chave antiga com a senha principal.
7. Chave ≠ password de login ≠ PIN de gaveta.
8. Venda **não se apaga**; cancelamento efectivo (Etapa 2) gera **reversão** ligada à venda.
9. Offline: **não executar** cancelamento sensível só com permissões em cache; mensagem de estado fixa (padrão auth), não toast.
10. Feedback deste circuito: erro de campo / banner de estado (padrão criar conta / acessos). Sem toast de validação.
11. Auditoria: operações **e** tentativas bloqueadas.
12. Suspensão global de cancelamentos: só proprietário; efeito imediato no servidor.

### Janela de tempo (servidor)

| Momento | Política |
|---------|----------|
| Idade da venda ≤ 15 min | Política normal: requer `solicitar` + `executar` conforme concessão; proprietário pode executar na v1 sem chave de colaborador |
| Idade da venda > 15 min | Além do acima: se não é proprietário → **aprovação** por quem tem `aprovar_cancelamento` + validação de **chave** do aprovador no servidor |
| Cancelamentos suspensos no salão | Nenhuma execução; pedidos rejeitados com estado claro |

### Onde vive na produto (v1)

- **Acessos** (ecrã completo, já existente): entrada **Cancelamentos**.
- Lá o proprietário: vê estado (activo/suspenso), vê quem tem quais capacidades, concede/revoga (Etapa 1 = contrato + schema + ecrã de estado; botões de concessão ligam ao schema quando o Edge estiver publicado).
- **Não** vive num modal genérico por cima da Caixa.

### Fora de âmbito da Etapa 1

- Fluxo completo “Cancelar” na lista de movimentos da Caixa.
- Movimentos de reversão multi-pagamento.
- Feed de notificações ao dono.
- Contacto WhatsApp/tel no detalhe.

### Critério de fecho da Etapa 1

- [x] Contrato único sem contradição com Opção B e chaves individuais.
- [x] Schema SQL versionado (tabelas/colunas de autorização e auditoria de governação).
- [x] Entrada visível em Acessos com estado e regras legíveis.
- [ ] Edge de concessão/revogação publicado no projecto Supabase (operação do dono do projecto).
- [ ] Etapa 2 só depois do schema aplicado e deste contrato estável.
