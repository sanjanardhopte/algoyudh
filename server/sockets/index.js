import { registerLobby } from './lobby.js';
import { registerPresence } from './presence.js';
import { registerMatch } from './match.js';
import { registerEndgame } from './endgame.js';
import { registerChat } from './chat.js';
import { registerAnalysis } from './analysis.js';
import { registerQuiz } from './quiz.js';
import { registerGlobal } from './global.js';

export function registerSockets(io) {
  io.on('connection', (socket) => {
    registerLobby(socket);
    registerPresence(socket);
    registerMatch(socket);
    registerEndgame(socket);
    registerChat(socket);
    registerAnalysis(socket);
    registerQuiz(socket);
    registerGlobal(socket);
  });
}