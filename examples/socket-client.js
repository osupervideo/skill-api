const { io } = require('socket.io-client');
const axios = require('axios');

// Configurações
const BASE_URL = 'https://supervideo.fatosocial.xyz';
const API_KEY = process.env.SUPERVIDEO_API_KEY || 'sv_live_...';
const ROOM_ID = process.env.SUPERVIDEO_ROOM_ID || 'ROOM_ID';

async function connectToRoomEvents() {
  try {
    console.log('1. Obtendo token de socket temporário...');
    const response = await axios.post(`${BASE_URL}/api/v1/b2b/auth/socket-token`, {}, {
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    const { token } = response.data;
    console.log('Token obtido com sucesso!');

    console.log(`2. Conectando ao WebSocket na sala ${ROOM_ID}...`);
    // Conecta obrigatoriamente no namespace '/integrations'
    const socket = io(`${BASE_URL}/integrations`, {
      auth: {
        token,
        roomId: ROOM_ID
      },
      transports: ['websocket'],
      upgrade: true
    });

    socket.on('connect', () => {
      console.log('Conectado com sucesso ao barramento de eventos do SuperVideo!');
    });

    socket.on('connect_error', (err) => {
      console.error('Erro de conexão do WebSocket:', err.message);
    });

    socket.on('disconnect', (reason) => {
      console.log('Desconectado do WebSocket:', reason);
    });

    // Escutar eventos da chamada
    socket.on('room-ended', (data) => {
      console.log('Reunião finalizada pelo anfitrião:', data);
    });

    socket.on('participant-joined', (data) => {
      console.log(`Participante entrou: ${data.name} (${data.role})`);
    });

    socket.on('participant-left', (data) => {
      console.log(`Participante saiu: ${data.name} (${data.role})`);
    });

    socket.on('waiting-room-changed', (data) => {
      console.log('Fila da sala de espera alterada (Knocking):', data.waitingList);
    });

  } catch (error) {
    console.error('Erro ao inicializar conexão de eventos:', error.response?.data || error.message);
  }
}

connectToRoomEvents();
