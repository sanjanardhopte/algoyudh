import { z } from 'zod';

const roomId = z.uuid();

export const createRoomSchema = z.strictObject({ visibility: z.enum(['public', 'private']).optional() });
export const roomOnlySchema = z.strictObject({ roomId });

export const joinRoomSchema = z.strictObject({
  roomId,
  playerKey: z.uuid(),
  playerName: z.string().trim().min(1).max(20)
});

export const readySchema = z.strictObject({ roomId, ready: z.boolean() });
export const respondSchema = z.strictObject({ roomId, playerId: z.uuid(), accept: z.boolean() });
export const voteSchema = z.strictObject({ roomId, approve: z.boolean() });
export const analysisSchema = z.strictObject({
  roomId,
  kind: z.enum(['individual', 'leaderboard'])
});

export const submitCodeSchema = z.strictObject({
  roomId,
  language: z.enum(['python', 'cpp', 'java']),
  code: z.string().min(1, 'Code cannot be empty').max(20000, 'Code too large')
});

export const chatSchema = z.strictObject({
  roomId,
  text: z.string().trim().min(1).max(300),
  to: z.uuid().optional()
});

export const reactSchema = z.strictObject({
  roomId,
  messageId: z.uuid(),
  emoji: z.enum(['👍', '😂', '🔥', '👏', '❤️'])
});