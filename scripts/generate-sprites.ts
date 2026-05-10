/**
 * Sprite generator for "폭우의 대처".
 *
 * Usage:
 *   npm run gen:sprites              # generate all missing sprites
 *   npm run gen:sprites:dry          # print planned work, don't call API
 *   npm run gen:sprites -- --only=bag_open
 *   npm run gen:sprites -- --force   # regenerate even if file exists
 *
 * Output: public/sprites/<name>.png  (Phaser publicDir → served at /sprites/<name>.png)
 */

import { mkdir, writeFile, access } from 'node:fs/promises';
import { constants as fsc } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { config as loadDotenv } from 'dotenv';
import OpenAI from 'openai';

import { SPRITES, buildFullPrompt, type SpritePrompt } from './sprite-prompts.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(__dirname, '..');
const outDir = join(projectRoot, 'assets', 'sprites');

loadDotenv({ path: join(projectRoot, '.env') });

interface CliArgs {
  dryRun: boolean;
  force: boolean;
  only?: string;
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = { dryRun: false, force: false };
  for (const a of argv.slice(2)) {
    if (a === '--dry-run') args.dryRun = true;
    else if (a === '--force') args.force = true;
    else if (a.startsWith('--only=')) args.only = a.slice('--only='.length);
  }
  return args;
}

async function fileExists(p: string): Promise<boolean> {
  try {
    await access(p, fsc.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function generateOne(client: OpenAI, model: string, sprite: SpritePrompt, dryRun: boolean): Promise<'ok' | 'skip' | 'fail'> {
  const target = join(outDir, `${sprite.name}.png`);
  const prompt = buildFullPrompt(sprite);
  const size = sprite.size ?? '1024x1024';

  if (dryRun) {
    console.log(`\n[DRY] ${sprite.name}.png  (${size})`);
    console.log('       ' + prompt.split('\n').join('\n       '));
    return 'ok';
  }

  console.log(`→ ${sprite.name}.png  (${size})`);
  try {
    // gpt-image-2 (released 2026-04-21) is the default. Same images.generate
    // signature as gpt-image-1; passing extra params (quality, background) via
    // a typed-as-any object so the SDK doesn't reject unknown keys on older types.
    const params = {
      model,
      prompt,
      size,
      n: 1,
      quality: 'high',
      background: 'transparent',
      output_format: 'png',
    } as unknown as Parameters<typeof client.images.generate>[0];
    const res = await client.images.generate(params);
    const b64 = res.data?.[0]?.b64_json;
    if (!b64) {
      console.error(`  ✗ no image data returned`);
      return 'fail';
    }
    await writeFile(target, Buffer.from(b64, 'base64'));
    console.log(`  ✓ saved`);
    return 'ok';
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`  ✗ ${msg}`);
    return 'fail';
  }
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv);
  await mkdir(outDir, { recursive: true });

  let work = SPRITES;
  if (args.only) {
    work = SPRITES.filter((s) => s.name === args.only);
    if (work.length === 0) {
      console.error(`No sprite found with name "${args.only}". Known names:`);
      for (const s of SPRITES) console.error(`  - ${s.name}`);
      process.exit(1);
    }
  }

  // Skip already-generated files unless --force
  if (!args.force) {
    const filtered: SpritePrompt[] = [];
    for (const s of work) {
      const target = join(outDir, `${s.name}.png`);
      if (await fileExists(target)) {
        console.log(`· skip ${s.name}.png (already exists)`);
        continue;
      }
      filtered.push(s);
    }
    work = filtered;
  }

  if (work.length === 0) {
    console.log('\nNothing to do. All requested sprites already exist. Use --force to regenerate.');
    return;
  }

  console.log(`\nPlan: ${work.length} sprite${work.length === 1 ? '' : 's'} to ${args.dryRun ? 'preview' : 'generate'}.`);

  const apiKey = process.env.OPENAI_API_KEY;
  if (!args.dryRun && !apiKey) {
    console.error('\n✗ OPENAI_API_KEY not set. Copy .env.example to .env and add your key.');
    console.error('  See README → "스프라이트 생성".');
    process.exit(1);
  }

  const model = process.env.OPENAI_IMAGE_MODEL ?? 'gpt-image-2';
  const client = !args.dryRun
    ? new OpenAI({ apiKey })
    : (null as unknown as OpenAI);

  let okCount = 0;
  let failCount = 0;
  for (const sprite of work) {
    const r = await generateOne(client, model, sprite, args.dryRun);
    if (r === 'ok') okCount++;
    else if (r === 'fail') failCount++;
    // Tiny delay to be polite to the API
    if (!args.dryRun) await new Promise((r) => setTimeout(r, 500));
  }

  console.log(`\nDone. ${okCount} succeeded, ${failCount} failed.`);
  if (failCount > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
