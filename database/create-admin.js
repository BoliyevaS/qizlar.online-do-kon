'use strict';

// `npm run admin:create` — admin foydalanuvchini yaratadi (yoki parolini yangilaydi).
//
// Xavfsizlik qoidalari:
//  * Email va parol faqat terminaldan interaktiv so'raladi; parol yozilayotganda
//    ekranda ko'rinmaydi.
//  * Parol buyruq argumenti sifatida QABUL QILINMAYDI (shell tarixida qolmasligi uchun).
//  * Parol hech qachon ekranga yoki logga chiqarilmaydi; bazaga faqat bcrypt xeshi yoziladi.

const readline = require('node:readline');
const bcrypt = require('bcryptjs');
const { Client } = require('pg');
const { getPgConfig } = require('./connection');

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const MIN_PASSWORD = 8;

if (process.argv.length > 2) {
  console.error('Bu skript argument qabul qilmaydi. Email va parol terminalda so\'raladi.');
  process.exit(1);
}

// --- Terminal bo'lmagan holat (masalan, avtomatik sinov): qatorlar stdin dan o'qiladi ---
let pipedLines = null;
async function readPipedLines() {
  if (pipedLines) return pipedLines;
  pipedLines = [];
  const rl = readline.createInterface({ input: process.stdin });
  for await (const line of rl) pipedLines.push(line);
  return pipedLines;
}

async function askVisible(question) {
  if (!process.stdin.isTTY) {
    const lines = await readPipedLines();
    return (lines.shift() ?? '').trim();
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await new Promise((resolve) => rl.question(question, resolve));
  rl.close();
  return answer.trim();
}

async function askHidden(question) {
  if (!process.stdin.isTTY) {
    const lines = await readPipedLines();
    return lines.shift() ?? '';
  }
  process.stdout.write(question);
  const stdin = process.stdin;
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding('utf8');

  return new Promise((resolve) => {
    let value = '';
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.removeListener('data', onData);
          process.stdout.write('\n');
          resolve(value);
          return;
        }
        if (ch === '\u0003') {
          // Ctrl+C
          stdin.setRawMode(false);
          process.stdout.write('\nBekor qilindi.\n');
          process.exit(130);
        }
        if (ch === '\u007f' || ch === '\b') {
          value = value.slice(0, -1);
        } else if (ch >= ' ') {
          value += ch;
        }
      }
    };
    stdin.on('data', onData);
  });
}

async function main() {
  console.log('Admin yaratish (parol ekranda ko\'rinmaydi)\n');

  const email = (await askVisible('Admin email: ')).toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 160) {
    throw new Error('Email noto\'g\'ri formatda.');
  }

  const password = await askHidden(`Parol (kamida ${MIN_PASSWORD} belgi): `);
  if (password.length < MIN_PASSWORD) {
    throw new Error(`Parol kamida ${MIN_PASSWORD} belgidan iborat bo'lishi kerak.`);
  }
  if (password.length > 72) {
    throw new Error('Parol 72 belgidan oshmasligi kerak (bcrypt cheklovi).');
  }
  const confirm = await askHidden('Parolni takrorlang: ');
  if (confirm !== password) {
    throw new Error('Parollar mos kelmadi.');
  }

  const hash = await bcrypt.hash(password, 12);

  const client = new Client(getPgConfig());
  await client.connect();
  try {
    const { rows } = await client.query(
      `INSERT INTO users (email, password_hash, role)
       VALUES ($1, $2, 'admin')
       ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
       RETURNING id, (xmax = 0) AS created`,
      [email, hash]
    );
    const action = rows[0].created ? 'yaratildi' : 'paroli yangilandi';
    console.log(`Admin ${action}: ${email}`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('Xato:', err.message);
  process.exit(1);
});
