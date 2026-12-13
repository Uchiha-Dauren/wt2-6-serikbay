'use strict';


const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

class StorageError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'StorageError';
  }
}


let queue = Promise.resolve(); // the tail of the chain

function enqueue(task) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}


async function ensureFile() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.writeFile(HISTORY_FILE, '[]', { flag: 'wx' });
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
  }
}

async function loadHistory() {
  await ensureFile();
  const text = await fs.readFile(HISTORY_FILE, 'utf8');

  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    throw new StorageError('data/history.json contains invalid JSON', { cause: err });
  }
  if (!Array.isArray(data)) {
    throw new StorageError('data/history.json must contain a JSON array');
  }
  return data;
}

async function saveHistory(entries) {
  await fs.writeFile(HISTORY_FILE, JSON.stringify(entries, null, 2) + '\n', 'utf8');
}

function addEntry(input, result) {
  return enqueue(async () => {
    const entries = await loadHistory();
    const entry = {
      id: crypto.randomUUID(),
      input,
      result,
      createdAt: new Date().toISOString(),
    };
    entries.push(entry);
    await saveHistory(entries);
    return entry;
  });
}

function getHistory(limit = 20) {
  return enqueue(async () => {
    const entries = await loadHistory();
    return entries.slice(-limit).reverse();
  });
}

function clearHistory() {
  return enqueue(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await saveHistory([]);
  });
}

module.exports = { addEntry, getHistory, clearHistory, StorageError, HISTORY_FILE };
