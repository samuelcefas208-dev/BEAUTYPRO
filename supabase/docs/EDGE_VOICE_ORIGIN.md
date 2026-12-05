# Benza — origem por voz (`input_origin`)

## O que o frontend envia (já implementado)

No `POST` para a Edge da Benza (`IA_EDGE_URL`), o body JSON inclui:

```json
{
  "pergunta": "...",
  "contexto": { },
  "historico": [ ],
  "plano": "trial",
  "habilidade": "consultor",
  "origem": "voice",
  "input_origin": "voice",
  "instrucoes": "... (já inclui bloco ENTRADA POR VOZ quando origem=voice)"
}
```

Valores de `origem` / `input_origin`:

- `"text"` — teclado (default)
- `"voice"` — sessão hold-to-talk (`ia-voice.js`)

O frontend **já** acrescenta às `instrucoes` o bloco de tolerância fonética quando `origem=voice`.  
A bolha do chat **não** mostra esta etiqueta.

## O que fazer na Edge (opcional, reforço servidor)

Se a Edge reconstruir o system prompt e **ignorar** `instrucoes` do cliente, aplique no servidor:

```ts
const origin = (body.input_origin || body.origem || 'text') === 'voice' ? 'voice' : 'text';

if (origin === 'voice') {
  systemParts.push(
    'ENTRADA POR VOZ: texto transcrito automaticamente; pode ter erros fonéticos. ' +
    'Interpreta a intenção no contexto do salão. ' +
    'Não digas que o texto está mal escrito. ' +
    'Não inventes números — usa só contexto/dados.'
  );
}
```

## Segurança

- Não confiar em `origem` para autorização (continua Auth + salao_id).
- Não gravar áudio; só texto já transcrito no cliente.
- Não alterar RLS por causa desta flag.

## SQL

Nenhuma migration obrigatória.  
Opcional futuro: coluna de auditoria `ia_uso_diario` ou log de pedidos com `origem` — fora deste MVP.
