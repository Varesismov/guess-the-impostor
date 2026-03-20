'use client';

import { useState, useEffect, SetStateAction } from 'react';
import { io, Socket } from 'socket.io-client';

// Łączymy się z Twoim serwerem Node.js (server.js)
const socket = io('http://localhost:3001');

export default function Home() {
  // --- STAN GRY ---
  const [username, setUsername] = useState('');
  const [room, setRoom] = useState('');
  const [isJoined, setIsJoined] = useState(false);
  const [players, setPlayers] = useState<any[]>([]);
  const [gameData, setGameData] = useState<{videoUrl: string, role: string} | null>(null);

  // --- OBSŁUGA SOCKETÓW ---
 useEffect(() => {
  socket.on('update-player-list', (data) => {
    console.log("Dane z serwera:", data);
    
    // TYLKO jeśli data nie jest null i jest tablicą, aktualizuj stan
    if (data && Array.isArray(data)) {
      setPlayers(data);
    }

    socket.on('game-started', (data) => {
    console.log("GRA RUSZYŁA!", data);
    setGameData(data); // To przełączy widok
  });
  });

  return () => {
    socket.off('update-player-list');
  };
}, []);

  

  // --- FUNKCJE ---
  const joinRoom = () => {
    if (username && room) {
      socket.emit('join-room', { username, room });
      setIsJoined(true);
    }
  };

  const leaveRoom = () => {
    socket.emit('leave-room');
    setIsJoined(false);
    setPlayers([]);
  };
  const handleStartGame = () => {
  socket.emit('start-game');
};


  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-900 text-white p-4">
      <h1 className="text-4xl font-bold mb-8 text-red-500">Guess the Impostor 🕵️‍♂️</h1>

      {!isJoined ? (
        // --- WIDOK 1: WEJŚCIE DO GRY ---
        <div className="bg-slate-800 p-8 rounded-xl shadow-2xl flex flex-col gap-4 w-full max-w-md">
          <input
            type="text"
            placeholder="Twój Nick"
            className="p-3 rounded bg-slate-700 border border-slate-600 focus:outline-none focus:border-red-500"
            onChange={(e) => setUsername(e.target.value)}
          />
          <input
            type="text"
            placeholder="Kod Pokoju"
            className="p-3 rounded bg-slate-700 border border-slate-600 focus:outline-none focus:border-red-500"
            onChange={(e) => setRoom(e.target.value)}
          />
          <button
            onClick={joinRoom}
            className="bg-red-600 hover:bg-red-700 p-3 rounded font-bold transition shadow-lg"
          >
            Dołącz do lobby
          </button>
        </div>
      ) : gameData? (
        // --- WIDOK 3: EKRAN GRY ---
        <div className="bg-slate-800 p-10 rounded-xl shadow-2xl w-full max-w-2xl text-center">
          <h2 className="text-3xl font-bold text-red-500 mb-6 animate-pulse">
            OGLĄDAJ UWAŻNIE!
          </h2>
          <div className="bg-black aspect-video rounded-lg flex items-center justify-center border-4 border-slate-700 mb-6">
            {/* Tutaj w przyszłości: <video src={gameData.videoUrl} autoPlay /> */}
            <p className="text-2xl font-mono text-green-500">
              [ Odtwarzanie: {gameData.videoUrl} ]
            </p>
          </div>
          <div className="p-4 bg-slate-700 rounded-lg">
            <p className="text-slate-300">Twoja rola:</p>
            <p className={`text-2xl font-black ${gameData.role === 'IMPOSTOR' ? 'text-red-500' : 'text-blue-400'}`}>
              {gameData.role}
            </p>
          </div>
        </div> 
      ) : (
        // --- WIDOK 2: LOBBY ---
        <div className="bg-slate-800 p-8 rounded-xl shadow-2xl w-full max-w-md text-center">
          <h2 className="text-2xl mb-4 font-semibold text-blue-400">Pokój: {room}</h2>
          
          <div className="mb-6">
            <h3 className="text-sm uppercase text-slate-400 mb-2 tracking-widest">Gracze:</h3>
            <ul className="space-y-2 text-left">
  {Array.isArray(players) && players.map((p, index) => (
    <li key={index} className="bg-slate-700 p-2 rounded border border-slate-600 flex justify-between">
      <span>{typeof p === 'object' ? p.username : p}</span>
      {/* Pamiętaj o bezpiecznym dostępie do p.isHost */}
      {p && typeof p === 'object' && p.isHost && (
        <span className="text-yellow-500 text-xs">Lider</span>
      )}
    </li>
  ))}
</ul>
            {/* <ul className="space-y-2">
              {players.map((p, index) => (
                <li key={index} className="bg-slate-700 p-2 rounded border border-slate-600">
                  {p} {p === username && <span className="text-xs text-slate-400">(Ty)</span>}
                </li>
              ))}
            </ul> */}
          </div>

          <div className="flex flex-col gap-3">
             {/* Przycisk startu (na razie dla wszystkich, później dodamy blokadę hosta) */}
            <button className="bg-green-600 hover:bg-green-700 p-3 rounded font-bold">
              START GRY
            </button>
            
            <button
              onClick={leaveRoom}
              className="text-slate-400 hover:text-white text-sm underline"
            >
              Wyjdź z pokoju
            </button>
          </div>
        </div>
      )}
    </main>
  );
}