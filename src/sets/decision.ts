import { compareVersions } from './semver';

export type InstallDecision =
  /** No set with this id is installed. */
  | 'new'
  /** The installed set has the same content hash: nothing to do. */
  | 'identical'
  /** A higher version than the installed one. */
  | 'upgrade'
  /** A lower version: replaces only after explicit confirmation. */
  | 'downgrade'
  /** The installed version number with different content: replaces only after confirmation. */
  | 'different-content';

/** Decides how an imported set relates to the installed set with the same id, if any. */
export function decideInstall(
  installed: { version: string; contentHash: string } | null,
  incoming: { version: string; contentHash: string },
): InstallDecision {
  if (!installed) return 'new';
  if (installed.contentHash === incoming.contentHash) return 'identical';
  const order = compareVersions(incoming.version, installed.version);
  if (order > 0) return 'upgrade';
  if (order < 0) return 'downgrade';
  return 'different-content';
}

/** Whether installing needs a warning and explicit confirmation beyond the summary. */
export function needsReplaceConfirmation(decision: InstallDecision): boolean {
  return decision === 'downgrade' || decision === 'different-content';
}
