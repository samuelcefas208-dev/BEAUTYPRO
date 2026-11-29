# Circuito criar conta — fecho C3 (3 etapas)

## Cadeia real (não termina no passo 6)

```
Wizard (1–6) → Auth signUp
  → pending org (localStorage, sem password)
  → modal plano
  → login
  → sessão sem profile → onboarding (empresa + localização + NIF)
  → Edge provision-empresa({ empresa, nif_bi, localizacao })
  → app
```

## C3.1 Visual 50/50
- Classe `bp-signup-shell--split` (remove `--full`)
- ≥860px: coluna visual + formulário
- CTA: `hidden` + CSS `display:none !important`

## C3.2 Localização até provisionamento
- Campo `onboarding-localizacao`
- `bpProvisionEmpresa(empresa, nifBi, localizacao)` body JSON com `localizacao`
- Prefill a partir de `bp_pending_org` + `user_metadata`

## C3.3 Continuidade pós-email
- Após signUp: grava `bp_pending_org_v1` antes de limpar rascunho
- Após provision OK: limpa pending
- Password nunca em storage

## Edge (Supabase) — obrigatório no servidor
Actualizar `provision-empresa` para ler `localizacao` do body e persistir
(ex.: `saloes` ou `salao_config`). Sem isso o cliente envia e o servidor ignora.

## Transaccionalidade Edge
Continua responsabilidade do servidor (salão + profile + config).
Cliente não inventa compensação extra.
