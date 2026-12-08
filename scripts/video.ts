/**
 * Converte os vídeos originais (assets-src/video/originais, fora do git) para web:
 * AV1 (MP4) + H.264 (MP4, fallback) em 720p, faststart, e extrai um pôster (assets-src/images/videos).
 * Precisa do ffmpeg no PATH. Rode só quando um vídeo mudar: `npm run video`.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';

const ROOT = process.cwd();
const SRC = join(ROOT, 'assets-src', 'video', 'originais');
const OUT = join(ROOT, 'assets-src', 'video', 'web');
const POSTERS = join(ROOT, 'assets-src', 'images', 'videos');
mkdirSync(OUT, { recursive: true });
mkdirSync(POSTERS, { recursive: true });

const run = (args: string[]): void => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg falhou: ' + args.join(' '));
};

const scale = 'scale=-2:720:flags=lanczos,fps=30';
const force = process.argv.includes('--force');

for (const file of readdirSync(SRC).filter((f) => f.endsWith('.mp4'))) {
  const slug = basename(file, '.mp4');
  const input = join(SRC, file);
  const av1 = join(OUT, `${slug}.av1.mp4`);
  const h264 = join(OUT, `${slug}.h264.mp4`);
  const poster = join(POSTERS, `${slug}.jpg`);
  if (force || !existsSync(av1)) {
    run(['-i', input, '-vf', scale, '-c:v', 'libsvtav1', '-preset', '6', '-crf', '40', '-g', '120', '-pix_fmt', 'yuv420p', '-svtav1-params', 'tune=0', '-c:a', 'aac', '-b:a', '96k', '-ac', '2', '-movflags', '+faststart', av1]);
  }
  if (force || !existsSync(h264)) {
    run(['-i', input, '-vf', scale, '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-ac', '2', '-movflags', '+faststart', h264]);
  }
  if (force || !existsSync(poster)) {
    run(['-ss', '1.5', '-i', input, '-frames:v', '1', '-vf', 'scale=-2:1080', '-q:v', '3', poster]);
  }
  const kb = (p: string): string => (statSync(p).size / 1024).toFixed(0) + ' kB';
  console.log(`${slug}: original ${kb(input)} → AV1 ${kb(av1)} · H.264 ${kb(h264)}`);
}
