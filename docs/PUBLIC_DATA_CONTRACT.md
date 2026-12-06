# Contrato de dados públicos — BeautyPro

## Princípio

Uma única fonte de verdade: **`public.saloes`** (mais `profissionais` / `servicos` para oferta).

A área **Presença pública** não é uma base paralela. É a interface de gestão dos mesmos campos que `listSaloesPublicos` / Explorar consomem.

## Mapa

| Campo UI | Coluna DB | Público (anon) | Gestão (auth) |
|----------|-----------|----------------|---------------|
| Nome público | `nome` | leitura se `publicado_publico` | leitura/escrita (RLS dono) |
| Descrição | `resumo` | idem | idem |
| Zona / cidade / morada | `zona`, `cidade`, `morada` | idem | idem |
| Horário | `horario` | idem | idem |
| Telefone / WhatsApp | `telefone`, `whatsapp` | idem | idem |
| Foto | `foto_url` | idem | idem |
| Visível no Explorar | `publicado_publico` | filtro de listagem | o dono controla |

Serviços e profissionais: tabelas relacionadas filtradas por `salao_id` + activo; não são «outra identidade».

## Fluxo

```
Presença pública (UI)
  → loadVitrineGestao / saveVitrineGestao
  → public.saloes (supabaseClient + sessão)
  → invalidateCatalogCache()
  → listSaloesPublicos → Explorar / perfil público
```

## Segurança

- Esconder campos na UI **não** é segurança.
- RLS: anon só SELECT com `publicado_publico = true`.
- UPDATE só com sessão do perfil ligado ao `salao_id`.
- Nunca expor financeiro, acessos, NIF interno via este contrato.

## Cache

- Catálogo em memória: 60s (`publico-data.js`).
- Após `saveVitrineGestao`: `invalidateCatalogCache()` imediato.
- Service Worker: bump `?v=` nos scripts; hard refresh após deploy.

## Ficheiros

- `src/modules/publico/publico-contract.js` — contrato
- `src/modules/publico/publico-data.js` — load/save + listSaloesPublicos
- `src/ui/menu-accordion.js` — formulário vitrine
- `docs/PUBLIC_CATALOG_RLS.sql` — colunas + políticas
