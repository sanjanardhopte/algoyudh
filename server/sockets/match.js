import Submission from '../models/Submission.js';
import { RUN_COOLDOWN_MS, SUBMIT_COOLDOWN_MS } from '../config.js';
import { addSystem, emitTo, pushState } from '../services/messaging.js';
import { beginCountdown, checkFinalize, pickProblem } from '../services/match.js';
import { active } from '../state/rooms.js';
import { runAgainstTestCases } from '../runner.js';
import { roomOnlySchema } from '../validators.js';
import { context, prepareRun } from './context.js';

export function registerMatch(socket) {
  socket.on('new-round', async (payload) => {
    try {
      const ctx = context(socket, payload, roomOnlySchema);
      if (!ctx) return;
      const { room, player } = ctx;
      if (room.phase !== 'finished' || player.id !== room.hostId || room.endVote) return;

      if (active(room).filter((p) => p.online).length < 2) {
        return socket.emit('room-error', { message: 'you need at least 2 players for another round' });
      }

      const problem = await pickProblem(room);
      if (!problem) return socket.emit('room-error', { message: 'no problems available' });
      if (room.phase !== 'finished' || room.endVote) return;

      beginCountdown(room, problem);
    } catch (err) {
      console.error('new-round error:', err);
      socket.emit('room-error', { message: 'could not start a new round' });
    }
  });

  socket.on('give-up', (payload) => {
    const ctx = context(socket, payload, roomOnlySchema);
    if (!ctx) return;
    const { room, player } = ctx;
    if (room.phase !== 'live' || player.status !== 'coding' || player.busy) return;

    player.status = 'gaveup';
    addSystem(room, `${player.name} gave up`, 'info');
    pushState(room);
    checkFinalize(room);
  });

  socket.on('run-code', async (payload) => {
    const ctx = prepareRun(socket, payload, 'lastRun', RUN_COOLDOWN_MS);
    if (!ctx) return;
    const { room, player, data } = ctx;

    try {
      const samples = room.problem.testCases.filter((t) => !t.isHidden);
      const outcome = await runAgainstTestCases({
        language: data.language,
        code: data.code,
        testCases: samples
      });
      emitTo(player, 'submission-result', { ...outcome, practice: true });
    } catch (err) {
      console.error('run-code error:', err);
      emitTo(player, 'room-error', { message: 'run failed' });
    } finally {
      player.busy = false;
    }
  });

  socket.on('submit-code', async (payload) => {
    const ctx = prepareRun(socket, payload, 'lastSubmit', SUBMIT_COOLDOWN_MS);
    if (!ctx) return;
    const { room, player, data } = ctx;
    const testCases = room.problem.testCases;
    const round = room.round;
    const submittedAtMs = Date.now() - room.startAt;

    player.status = 'running';
    pushState(room);

    try {
      const outcome = await runAgainstTestCases({
        language: data.language,
        code: data.code,
        testCases
      });
      const passedCount = outcome.results.filter((r) => r.passed).length;

      await Submission.create({
        roomId: room.id,
        round,
        playerId: player.id,
        playerName: player.name,
        language: data.language,
        code: data.code,
        passedAll: outcome.passedAll,
        passedCount,
        totalCount: testCases.length,
        totalTimeMs: outcome.totalTimeMs,
        testTimesMs: outcome.results.map((r) => r.timeMs),
        maxMemoryKb: outcome.maxMemoryKb ?? 0,
        elapsedMs: submittedAtMs
      });

      if (room.phase === 'live' && room.round === round && player.status === 'running') {
        player.attempts += 1;
        player.passed = passedCount;
        player.total = testCases.length;
        if (outcome.passedAll) {
          player.status = 'solved';
          player.solvedAtMs = submittedAtMs;
        } else {
          player.status = 'coding';
        }
      }

      emitTo(player, 'submission-result', outcome);
      pushState(room);
      checkFinalize(room);
    } catch (err) {
      console.error('submit-code error:', err);
      if (player.status === 'running') player.status = 'coding';
      emitTo(player, 'room-error', { message: 'submission failed' });
      pushState(room);
    } finally {
      player.busy = false;
    }
  });
}