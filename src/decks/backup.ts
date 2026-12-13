import { z } from 'zod';

import type { BackupSection } from '@/backup/sections';
import { parseCardRef, setOrUniverseId } from '@/sets/schema';

import { checkDeckName } from './name';
import { listDecks, replaceAllDecks } from './repository';
import { inferDeckSet, SLOT_IDS, type SlotId } from './slots';

export const DECKS_SECTION = 'decks';

const cardRefSchema = z
  .string()
  .refine((ref) => parseCardRef(ref) !== null, 'not a card reference');

const deckSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().refine((name) => {
    const checked = checkDeckName(name);
    return checked.ok && checked.name === name;
  }, 'invalid deck name'),
  /** Left out by backups made before decks had a set; restored with `inferDeckSet`. */
  setId: setOrUniverseId.nullable().optional(),
  slots: z.object(
    Object.fromEntries(SLOT_IDS.map((id) => [id, cardRefSchema.nullable()])) as Record<
      SlotId,
      z.ZodNullable<typeof cardRefSchema>
    >,
  ),
  createdAt: z.number().int().nonnegative(),
  updatedAt: z.number().int().nonnegative(),
});

export const decksSectionSchema = z.object({
  decks: z
    .array(deckSchema)
    .refine((decks) => new Set(decks.map((d) => d.id)).size === decks.length, 'duplicate deck id'),
});

export type DecksSection = z.infer<typeof decksSectionSchema>;

/**
 * Every deck, by set and card reference. Importing replaces all decks on the device; references
 * to cards that are not installed there show as missing until their set is installed. Decks
 * from backups made before decks had a set get the set most of their cards come from.
 */
export const decksSection: BackupSection<DecksSection> = {
  name: DECKS_SECTION,
  schema: decksSectionSchema,
  async exportData(db) {
    const decks = await listDecks(db);
    return {
      decks: decks.map((deck) => ({
        id: deck.id,
        name: deck.name,
        setId: deck.setId,
        slots: { ...deck.slots },
        createdAt: deck.createdAt,
        updatedAt: deck.updatedAt,
      })),
    };
  },
  async importDb(db, data) {
    await replaceAllDecks(
      db,
      data.decks.map((deck) => ({
        ...deck,
        setId: deck.setId === undefined ? inferDeckSet(deck.slots) : deck.setId,
      })),
    );
  },
};
