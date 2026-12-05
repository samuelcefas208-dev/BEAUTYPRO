# Auditoria entrega vs pedido

## Lacunas graves encontradas e corrigidas
1. Passo 7 podia ser anulado por bpShowAuthPanel restaurar rascunho 1–6 → __bpSignupLockStep
2. __bpSignupBusy nunca era posto a true → agora sim
3. Localização não revalidada no submit → agora obrigatória
4. bpPlanModalShow ainda existia como overlay → delega para passo 7 + CSS esconde modal

## O que NÃO está completo (honestidade)
- i18n de TODA a plataforma: só auth + abas principais [data-i18n]. Textos em JS de módulos de negócio ainda em PT.
- Unicidade de nome de salão a nível global na BD: não implementada (só email Auth + 1 profile por user).
- Edge provision-empresa tem de aceitar localizacao no servidor (cliente já envia).

## Critério de sucesso criar conta
signUp OK → wizard passo "Verifique o seu email" (não modal flutuante) → login após link.
