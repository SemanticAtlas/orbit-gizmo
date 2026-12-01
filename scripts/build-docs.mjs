import { readFile, writeFile } from 'node:fs/promises';

const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');
const api = await readFile(new URL('../docs/API.md', import.meta.url), 'utf8');
await writeFile(new URL('../llms.txt', import.meta.url), '# Orbit Gizmo\n\n> Framework-independent 3D orbit navigation widget.\n\n- [README](README.md)\n- [API and integration](docs/API.md)\n');
await writeFile(new URL('../llms-full.txt', import.meta.url), `${readme.trim()}\n\n---\n\n${api.trim()}\n`);
