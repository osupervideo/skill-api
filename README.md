# SuperVideo API Integration Skill

Este repositorio contem uma skill oficial para integracao com a API B2B do SuperVideo, seguindo a especificacao de Agent Skills (agentskills.io). Ela foi projetada para que agentes de IA e desenvolvedores possam compreender rapidamente e implementar o fluxo de videoconferencia, WebSockets e Webhooks do SuperVideo.

## Estrutura do Repositorio

- `SKILL.md`: O arquivo de definicao da skill contendo as instrucoes, parametros e regras de negocio detalhadas para agentes de IA.
- `examples/webhook-listener.js`: Exemplo pratico em Node.js e Express demonstrando como escutar eventos de Webhook e validar assinaturas HMAC de segurança.
- `examples/socket-client.js`: Exemplo em Node.js utilizando socket.io-client para conexao no barramento de eventos em tempo real do namespace `/integrations`.

## Como Instalar a Skill

Para carregar esta skill no seu assistente de IA compativel, execute o seguinte comando:

```bash
npx skills add osupervideo/skill-api
```

## Recursos Adicionais

Para mais informacoes sobre a plataforma, consulte a documentacao oficial em https://supervideo.com.br.
