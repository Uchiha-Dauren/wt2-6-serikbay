const fs = require('node:fs/promises');
const path = require('node:path');

const DATA_FILE = path.join(__dirname, '..', 'data', 'trips.json');

let writeQueue = Promise.resolve();

async function ensureFile() {
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, '[]', 'utf8');
  }
}

async function readAll() {
  await ensureFile();
  const raw = await fs.readFile(DATA_FILE, 'utf8');
  return JSON.parse(raw);
}

function writeAll(trips) {
  const payload = JSON.stringify(trips, null, 2);
  writeQueue = writeQueue.then(() => fs.writeFile(DATA_FILE, payload, 'utf8'));
  return writeQueue;
}

async function findAll() {
  return readAll();
}

async function findById(id) {
  const trips = await readAll();
  return trips.find((t) => t.id === id) || null;
}

async function create(trip) {
  const trips = await readAll();
  trips.push(trip);
  await writeAll(trips);
  return trip;
}

async function update(id, updatedTrip) {
  const trips = await readAll();
  const index = trips.findIndex((t) => t.id === id);
  if (index === -1) return null;
  trips[index] = updatedTrip;
  await writeAll(trips);
  return updatedTrip;
}

async function remove(id) {
  const trips = await readAll();
  const index = trips.findIndex((t) => t.id === id);
  if (index === -1) return false;
  trips.splice(index, 1);
  await writeAll(trips);
  return true;
}

module.exports = { findAll, findById, create, update, remove };