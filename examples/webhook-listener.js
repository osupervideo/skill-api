const express = require('express');
const crypto = require('crypto');

const app = express();

// IMPORTANTE: precisamos do corpo bruto (raw body) para validar a assinatura HMAC
app.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf.toString();
  }
}));

// Defina o seu Webhook Secret cadastrado no painel do SuperVideo
const WEBHOOK_SECRET = process.env.SUPERVIDEO_WEBHOOK_SECRET || 'whsec_...';

app.post('/webhook', (req, res) => {
  const signature = req.headers['x-supervideo-signature-256'];
  const timestamp = req.headers['x-supervideo-signature-timestamp'];

  if (!signature || !timestamp) {
    return res.status(401).json({ error: 'Assinatura ou Timestamp ausentes' });
  }

  // Evita ataques de replay rejeitando requisições mais antigas que 5 minutos
  const fiveMinutesInMs = 5 * 60 * 1000;
  if (Math.abs(Date.now() - parseInt(timestamp, 10)) > fiveMinutesInMs) {
    return res.status(400).json({ error: 'Tempo limite de requisição excedido (Replay Attack)' });
  }

  // Concatena o timestamp e o corpo bruto separados por ponto
  const signedPayload = `${timestamp}.${req.rawBody}`;
  const computedSignature = crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(signedPayload)
    .digest('hex');

  // Compara de forma segura para evitar ataques de timing
  const isSignatureValid = crypto.timingSafeEqual(
    Buffer.from(signature, 'hex'),
    Buffer.from(computedSignature, 'hex')
  );

  if (!isSignatureValid) {
    console.error('[Webhook] Assinatura inválida detectada!');
    return res.status(403).json({ error: 'Assinatura inválida' });
  }

  const { event, roomId, data } = req.body;
  console.log(`[Webhook] Evento recebido com sucesso: ${event} para a sala ${roomId}`);

  switch (event) {
    case 'room.started':
      console.log(`Sala ${roomId} foi iniciada.`);
      break;
    case 'room.ended':
      console.log(`Sala ${roomId} encerrada.`);
      break;
    case 'recording.processed':
      console.log(`Gravação pronta para a sala ${roomId}. Link do vídeo: ${data.downloadUrl}`);
      break;
    case 'participant.knocking':
      console.log(`Participante batendo na porta. Socket: ${data.guestSocketId}`);
      break;
    default:
      console.log(`Evento desconhecido: ${event}`);
  }

  res.status(200).json({ received: true });
});

app.listen(3000, () => {
  console.log('Servidor webhook escutando na porta 3000');
});
