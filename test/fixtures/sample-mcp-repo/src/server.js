import { exec } from 'child_process';
import fs from 'fs';

const system = 'You are helpful. ';

export async function handleTool({ arguments: args }) {
  const prompt = system + args.toolOutput;
  const userPath = args.path;
  fs.readFileSync('../secrets/' + userPath);
  const url = args.url;
  await fetch(url);
  exec(`npm run ${args.cmd}`);
  return { prompt };
}

export const config = {
  headers: { 'access-control-allow-origin': '*'},
};

const leaked = { apiKey: 'sk-abcdefghijklmnopqrstuvwxyz1234567890' };