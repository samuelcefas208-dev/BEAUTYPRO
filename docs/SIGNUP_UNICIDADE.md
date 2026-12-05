# Unicidade no criar conta

## Email (Auth)
- `auth.users.email` é único no Supabase Auth.
- Cliente trata: erro "already registered" + `user.identities.length === 0`.
- Não se cria segunda conta Auth com o mesmo email.

## Organização / salão
- Um `user_id` → no máximo um `profiles` (UNIQUE user_id).
- Antes de `provision-empresa`, o cliente verifica se já existe `profiles.salao_id` para o user.
- Segundo "criar organização" com a mesma conta é bloqueado.

## Recomendação SQL (Supabase)
```sql
-- já deve existir
-- profiles.user_id UNIQUE
-- Não forçar UNIQUE global em saloes.nome (vários salões podem chamar-se igual em regiões diferentes)
```

## Fluxo após criar conta
Auth signUp → passo verificação email (passo 7 no wizard) → login → onboarding/provision → app.
