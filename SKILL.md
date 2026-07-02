---
name: supervideo-api-integration
description: Especialista na API B2B do SuperVideo. Guia completo para criação de salas, controle de fila de espera, WebSockets e validação de Webhooks.
---

# SuperVideo API Integration Skill

Este guia contém instruções especializadas sobre como interagir, integrar e depurar a API B2B pública do SuperVideo. Use-o para desenvolver integrações robustas (ex: em plugins de WordPress, n8n, CRM próprio ou backends personalizados).

---

## 1. Autenticação e Configuração

Todas as chamadas para a API B2B pública (`/api/v1/`) requerem uma chave de API (`API_KEY`) ativa.

> [!IMPORTANT]
> **Formato Recomendado de Cabeçalho**:
> Embora o cabeçalho `X-API-Key` seja aceito, recomenda-se fortemente o uso do formato padrão Bearer Token no cabeçalho `Authorization`:
> ```http
> Authorization: Bearer sv_live_XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
> ```

- **URL Base**: Deve ser configurada de forma dinâmica. O domínio padrão de homologação/produção é:
  `https://supervideo.fatosocial.xyz` (ou o domínio customizado do tenant).
- **Atenção nas Rotas**: Todos os endpoints de integração começam obrigatoriamente com `/api/v1/`. Chamar sem o prefixo `/v1/` (ex: `/api/rooms`) fará o roteador cair nas rotas administrativas do painel web, retornando erro de `"Token não fornecido"`.

---

## 2. Salas de Vídeo (`/api/v1/rooms`)

### Criar uma Sala
Para criar uma videoconferência sob demanda, envie uma requisição `POST /api/v1/rooms`:
```json
{
  "title": "Teleconsulta - Dr. Alexandre",
  "soloMode": false,
  "autoRecord": true,
  "recordingMode": "video",
  "externalReferenceId": "pedido-12345",
  "webhookUrl": "https://meuapp.com/api/webhook",
  "webrtcMode": "p2p"
}
```

#### Parâmetros Suportados:
- `title` (string, obrigatório): Nome ou título da reunião.
- `soloMode` (boolean, opcional): Se `true`, a sala é individual (só para gravação). Default: `false`.
- `autoRecord` (boolean, opcional): Inicia a gravação automaticamente ao começar a chamada. Default: `true`.
- `recordingMode` (string, opcional): `"video"` ou `"audio"`. Default: `"video"`.
- `webrtcMode` (string, opcional): 
  - `"p2p"`: Conexão direta entre pares (Peer-to-Peer). Ideal para até 2-3 pessoas.
  - `"sfu"`: Super Sala via LiveKit SFU (otimizada para múltiplos participantes e conexões instáveis).
- `externalReferenceId` (string, opcional): ID de correlação do seu banco de dados.
- `webhookUrl` (string, opcional): URL específica para receber os eventos desta sala.

> [!TIP]
> **Idempotência**: 
> Envie o cabeçalho `Idempotency-Key: <CHAVE_UNICA>` nas requisições de criação de sala para evitar duplicações em caso de oscilações de rede.

### Resposta de Criação (201 Created)
Retorna o objeto `room` contendo os links cruciais:
- `embedUrl`: Link limpo (`/embed/:roomId`) para ser renderizado dentro de um `<iframe>` no seu site próprio ou plugin.
- `guestLink`: Link público unificado da sala (`/room/:roomId`) para envio aos participantes.

---

## 3. Controle da Sala de Espera (Knocking)

Quando um participante entra na sala, se ele for um visitante (`guest`), ele fica retido na "Sala de Espera" até ser admitido.

### Fluxo de Moderação via API:
1. O visitante tenta entrar e bate na porta.
2. O SuperVideo dispara o evento de Webhook `participant.knocking` contendo o `guestSocketId`.
3. O seu servidor toma a decisão e executa o endpoint de admissão ou recusa:

#### Admitir Entrada:
`POST /api/v1/rooms/:roomId/admit`
```json
{
  "guestSocketId": "temp_socket_id"
}
```

#### Recusar Entrada:
`POST /api/v1/rooms/:roomId/deny`
```json
{
  "guestSocketId": "temp_socket_id"
}
```

---

## 4. Integração WebSockets (`/integrations`)

Se você quer receber eventos em tempo real no seu frontend (como chats ao vivo, fila de espera ou status da chamada), use a conexão via Socket.IO.

### Passo 1: Gerar um Token de Socket Temporário
Chame via backend com sua API Key:
`POST /api/v1/b2b/auth/socket-token`

### Passo 2: Conectar ao Socket do SuperVideo
No seu frontend, conecte-se no namespace `/integrations` utilizando o token gerado:
```javascript
import { io } from 'socket.io-client';

const socket = io('https://supervideo.fatosocial.xyz/integrations', {
  auth: {
    token: 'TOKEN_JWT_TEMPORARIO',
    roomId: 'ID_DA_SALA'
  },
  transports: ['websocket']
});
```

### Eventos Emitidos pelo Servidor:
- `room-ended`: A chamada foi encerrada.
- `participant-joined`: Um novo participante entrou.
- `participant-left`: Um participante saiu.
- `waiting-room-changed`: Lista da sala de espera foi atualizada (knocking).
- `recording-available`: O vídeo da gravação foi processado e está pronto.

---

## 5. Webhooks e Segurança

Os eventos de webhook são enviados via `POST` com a assinatura de segurança HMAC SHA256.

### Cabeçalhos de Segurança:
- `X-SuperVideo-Signature-256`: A assinatura criptográfica do corpo.
- `X-SuperVideo-Signature-Timestamp`: O timestamp `t` da geração do evento.

### Validação da Assinatura (Exemplo Node.js)
```javascript
const crypto = require('crypto');

function verifyWebhook(signature, timestamp, rawBody, secret) {
  const signedPayload = `${timestamp}.${rawBody}`;
  const computedSignature = crypto
    .createHmac('sha256', secret)
    .update(signedPayload)
    .digest('hex');
    
  return crypto.timingSafeEqual(
    Buffer.from(signature, 'hex'),
    Buffer.from(computedSignature, 'hex')
  );
}
```

---
