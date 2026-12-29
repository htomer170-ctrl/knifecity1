// Relay server: every message goes to every player. Set REDIS_URL so players on different Vercel instances see each other.
import http from 'node:http';
import { WebSocketServer } from 'ws';
import Redis from 'ioredis';

const server = http.createServer((req, res) => res.end('Knife City relay is running'));
const wss = new WebSocketServer({ server, maxPayload: 2048 });
const url = process.env.REDIS_URL || process.env.KV_URL;
const pub = url && new Redis(url), sub = url && new Redis(url);
const fan = text => { for (const c of wss.clients) if (c.readyState === 1 && c.bufferedAmount < 65536) c.send(text); };
if (sub) { sub.subscribe('knife-city'); sub.on('message', (_, text) => fan(text)); }
for (const r of [pub, sub]) r?.on('error', e => console.error('redis', e.message));

wss.on('connection', ws => {
  ws.on('error', () => {});
  ws.on('message', data => {
    const text = data.toString();
    try { if (typeof JSON.parse(text).id !== 'string') return; } catch { return; }
    if (pub) pub.publish('knife-city', text).catch(() => fan(text)); else fan(text);
  });
});
export default server;
