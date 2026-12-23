import { z } from 'zod';

const roomId = z.uuid();

export const quizCreateSchema = z.strictObject({
  quizId: z.string().regex(/^[0-9a-fA-F]{24}$/),
  visibility: z.enum(['public', 'private'])
});
export const qRoomSchema = z.strictObject({ roomId });
export const qJoinSchema = z.strictObject({
  roomId,
  playerKey: z.uuid(),
  playerName: z.string().trim().min(1).max(20)
});
export const qRespondSchema = z.strictObject({ roomId, playerId: z.uuid(), accept: z.boolean() });
export const qReadySchema = z.strictObject({ roomId, ready: z.boolean() });
export const qSettingsSchema = z.strictObject({
  roomId,
  overallMin: z.union([z.literal(10), z.literal(20), z.literal(30)]),
  questionSec: z.number().int().min(5).max(120)
});
export const qAnswerSchema = z.strictObject({
  roomId,
  qIndex: z.number().int().min(0).max(200),
  answer: z.union([
    z.number().int().min(0).max(9),
    z.string().max(300),
    z.array(z.number().int().min(0).max(9)).max(12)
  ])
});