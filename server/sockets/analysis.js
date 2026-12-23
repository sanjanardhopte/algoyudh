import Submission from '../models/Submission.js';
import { individualAnalysis, leaderboardAnalysis } from '../services/analysis.js';
import { analysisSchema } from '../validators.js';
import { context } from './context.js';

export function registerAnalysis(socket) {
  socket.on('analysis', async (payload, ack) => {
    const reply = typeof ack === 'function' ? ack : () => {};
    try {
      const ctx = context(socket, payload, analysisSchema);
      if (!ctx) return reply({ error: 'not allowed' });
      const { room, player, data } = ctx;
      if (room.phase !== 'finished' && room.phase !== 'ended') {
        return reply({ error: 'analysis unlocks after the round ends' });
      }

      const subs = await Submission.find({ roomId: room.id, round: room.round })
        .sort({ createdAt: 1 })
        .lean();
      reply(
        data.kind === 'individual'
          ? individualAnalysis(room, player, subs)
          : leaderboardAnalysis(room, subs)
      );
    } catch (err) {
      console.error('analysis error:', err);
      reply({ error: 'could not load analysis' });
    }
  });
}