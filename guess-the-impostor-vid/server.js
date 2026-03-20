const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http, {
  cors: {
    origin: "http://localhost:3000", // Pozwalamy na połączenie ze stroną
    methods: ["GET", "POST"]
  }
});

const PORT = 3001;

http.listen(PORT, () => {
    console.log(`Serwer Socket.io działa na http://localhost:${PORT}`);
});

app.use(express.static('public'));

const rooms = {};



// Funkcja pomocnicza - zdefiniowana POZA io.on, żeby nie tworzyć jej wielokrotnie
function handleLeave(socket) {
    const room = socket.room;
    const user = socket.username;

    if (room && rooms[room]) {
        console.log(`${user} opuścił pokój ${room}`);
        
        // Usuwamy gracza z tablicy
        rooms[room] = rooms[room].filter(u => u !== user);
        
        // Jeśli pokój jest pusty, usuwamy go z pamięci
        if (rooms[room].length === 0) {
            delete rooms[room];
        } else {
            // Jeśli ktoś został, wysyłamy im nową listę
            io.to(room).emit('update-player-list', rooms[room]);
        }
        
        socket.leave(room);
        socket.room = null; // Czyścimy dane na socketcie
    }
}

io.on('connection', (socket) => {
    console.log('Połączono: ' + socket.id);

socket.on('join-room', (data) => {
    const { username, room } = data;
    
    // 1. Jeśli pokój nie istnieje, stwórz go jako OBIEKT z tablicą players
    if (!rooms[room]) {
        rooms[room] = {
            players: []
        };
    }

    // 2. Dodaj gracza (jako obiekt, żeby potem mieć isHost)
    const newUser = {
        id: socket.id,
        username: username,
        isHost: rooms[room].players.length === 0 // Pierwszy gracz zostaje hostem
    };

    rooms[room].players.push(newUser);
    
    socket.join(room);
    socket.username = username;
    socket.room = room;

    console.log(`Wysyłam do pokoju ${room} listę:`, rooms[room].players);

    // 3. Emituj tablicę
    io.to(room).emit('update-player-list', rooms[room].players);
});

    // Obsługa przycisku "Opuść"
    socket.on('leave-room', () => {
        handleLeave(socket);
    });

    // Obsługa zamknięcia karty/braku internetu (tylko RAZ)
    socket.on('disconnect', () => {
        handleLeave(socket);
        console.log('Gracz całkowicie rozłączony');
    });
});
socket.on('start-game', () => {
    const room = socket.room;
    if (!rooms[room]) return;

    const players = rooms[room].players;
    if (players.length < 3) return; // Minimalna liczba graczy

    // 1. Losujemy zestaw filmów
    const randomSet = MOVIE_SETS[Math.floor(Math.random() * MOVIE_SETS.length)];
    
    // 2. Losujemy, kto jest Impostorem (index od 0 do players.length - 1)
    const impostorIndex = Math.floor(Math.random() * players.length);

    // 3. Wysyłamy do KAŻDEGO gracza indywidualnie informację
    players.forEach((player, index) => {
        const isImpostor = index === impostorIndex;
        const videoToWatch = isImpostor ? randomSet.impostor : randomSet.normal;

        io.to(player.id).emit('game-started', {
            videoUrl: videoToWatch,
            role: isImpostor ? 'IMPOSTOR' : 'PLAYER',
            impostorMode: "KNOWS_NOTHING" // Tu możesz sterować trybem (czy wie, czy nie)
        });
    });
});
