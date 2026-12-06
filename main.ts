// The Last Light of Gull Rock — make.fun entrypoint.
//
// Running this file copies the finished game and its four staged
// screenshots into the output directory chosen by the platform, then
// asks the vendored dossier builder to describe exactly what landed
// there. The copy happens first and the dossier is built afterwards,
// so the manifest can never describe files that were later changed.
//
// Only the Node.js standard library is used. There is no network
// access, no dependency installation and no build step: the game is
// plain static files and this script is a careful, deterministic
// copying machine.

import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

/**
 * The ceilings the dossier is allowed to describe. These numbers come
 * from the bounty requirements: generous room for a static game,
 * a tight cap on prose, and four screenshots of at most 256 KiB each.
 */
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Directory that contains this file, wherever the repo was cloned. */
const HERE: string = dirname(fileURLToPath(import.meta.url));

/** Where the platform wants the finished entry. */
const OUTPUT_DIR: string = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/**
 * One payload tree to copy: a folder beside this file and the name it
 * should carry inside the output directory.
 */
interface Payload {
  readonly from: string;
  readonly to: string;
  readonly label: string;
}

/** The two trees that make up the whole entry. Nothing else ships. */
const PAYLOADS: readonly Payload[] = [
  { from: join(HERE, 'game'), to: join(OUTPUT_DIR, 'game'), label: 'game' },
  {
    from: join(HERE, 'screenshots'),
    to: join(OUTPUT_DIR, 'screenshots'),
    label: 'screenshots',
  },
];

/**
 * Count files under a directory, recursively. Used only for the
 * human-readable summary printed at the end; the dossier itself is
 * the authoritative inventory.
 */
function countFiles(root: string): number {
  let total = 0;
  const pending: string[] = [root];
  while (pending.length > 0) {
    const current = pending.pop() as string;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) {
        pending.push(full);
      } else if (entry.isFile()) {
        total += 1;
      }
    }
  }
  return total;
}

/**
 * Total size in bytes of every regular file under a directory.
 * Symlinks are not followed, because the entry contains none and a
 * surprise symlink should show up as a problem, not as payload.
 */
function totalBytes(root: string): number {
  let total = 0;
  const pending: string[] = [root];
  while (pending.length > 0) {
    const current = pending.pop() as string;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) {
        pending.push(full);
      } else if (entry.isFile()) {
        total += statSync(full).size;
      }
    }
  }
  return total;
}

/**
 * Fail early, with a message a human can act on, if a payload tree
 * is missing. Copying half an entry and describing it anyway would
 * only produce a dossier for a broken game.
 */
function requirePayload(payload: Payload): void {
  if (!existsSync(payload.from)) {
    throw new Error(
      `missing ${payload.label} directory: ${relative(HERE, payload.from)} ` +
        'should sit beside main.ts in the repository',
    );
  }
  if (!statSync(payload.from).isDirectory()) {
    throw new Error(
      `${payload.label} payload is not a directory: ${payload.from}`,
    );
  }
}

/**
 * Copy one payload tree into the output. The destination is created
 * first so the copy works whether or not the platform pre-created
 * the output directory, and existing files are overwritten so a
 * re-run into the same directory converges on the same bytes.
 */
function copyPayload(payload: Payload): void {
  requirePayload(payload);
  mkdirSync(payload.to, { recursive: true });
  cpSync(payload.from, payload.to, {
    recursive: true,
    force: true,
    dereference: false,
  });
}

/**
 * Print a short, stable summary. The wording is fixed and the numbers
 * come from the copied trees, so two runs over the same repository
 * print the same lines in the same order.
 */
function report(): void {
  let allFiles = 0;
  let allBytes = 0;
  for (const payload of PAYLOADS) {
    const files = countFiles(payload.to);
    const bytes = totalBytes(payload.to);
    allFiles += files;
    allBytes += bytes;
    console.log(`${payload.label}: ${files} file(s), ${bytes} byte(s)`);
  }
  // The screenshots payload must carry exactly the four staged
  // frames the bounty asks for; say so plainly if it does not,
  // because a missing frame is easier to fix before submission
  // than to explain after it.
  const shots = countFiles(join(OUTPUT_DIR, 'screenshots'));
  if (shots !== CAPS.screenshots.max) {
    console.log(
      `warning: expected ${CAPS.screenshots.max} screenshots, found ${shots}`,
    );
  }
  console.log(`total: ${allFiles} file(s), ${allBytes} byte(s)`);
  console.log(`dossier: ${join(OUTPUT_DIR, 'dossier.json')}`);
}

/**
 * The whole job, in order:
 *
 *   1. make sure the output directory exists;
 *   2. copy the game, then the screenshots;
 *   3. build the dossier from what is actually in the output;
 *   4. write dossier.json and stop — nothing is touched after this.
 *
 * A DossierError means the copied entry breaks a stated cap, which
 * is a content problem worth printing plainly and exiting non-zero
 * for. Any other error is unexpected and is rethrown untouched so
 * its stack trace survives.
 */
function main(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  for (const payload of PAYLOADS) {
    copyPayload(payload);
  }
  try {
    const dossier = buildDossier(OUTPUT_DIR, CAPS);
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`dossier rejected: ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
  report();
}

main();
