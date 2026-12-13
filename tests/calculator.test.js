'use strict';


const test = require('node:test');
const assert = require('node:assert');
const { calculateTrip, categorize } = require('../lib/calculator');

test('typical trip: 300 km, 7.5 L/100km, 280 KZT/L, 3 passengers, 2000 tolls', () => {
  
  assert.deepStrictEqual(
    calculateTrip({ distance: 300, consumption: 7.5, fuelPrice: 280, passengers: 3, tollCosts: 2000 }),
    {
      fuelNeeded: 22.5,
      totalCost: 8300,
      costPerPassenger: 2766.67,
      roundTripCost: 16600,
      category: 'budget',
    }
  );
});

test('final values are rounded to 2 decimals', () => {
 
  const result = calculateTrip({ distance: 250, consumption: 8, fuelPrice: 280, passengers: 3, tollCosts: 1500 });
  assert.strictEqual(result.totalCost, 7100);
  assert.strictEqual(result.costPerPassenger, 2366.67);
  assert.strictEqual(result.roundTripCost, 14200);
});

test('intermediate values are NOT rounded (only the final outputs are)', () => {
 
  const result = calculateTrip({ distance: 100, consumption: 1, fuelPrice: 100, passengers: 2, tollCosts: 0.006 });
  assert.strictEqual(result.totalCost, 100.01);
  assert.strictEqual(result.costPerPassenger, 50);
  assert.strictEqual(result.roundTripCost, 200.01);
});

test('boundary: tollCosts = 0', () => {
  const result = calculateTrip({ distance: 100, consumption: 10, fuelPrice: 300, passengers: 2, tollCosts: 0 });
  assert.strictEqual(result.fuelNeeded, 10);
  assert.strictEqual(result.totalCost, 3000);
  assert.strictEqual(result.costPerPassenger, 1500);
  assert.strictEqual(result.roundTripCost, 6000);
});

test('tollCosts is optional and defaults to 0', () => {
  const withZero = calculateTrip({ distance: 100, consumption: 10, fuelPrice: 300, passengers: 2, tollCosts: 0 });
  const omitted = calculateTrip({ distance: 100, consumption: 10, fuelPrice: 300, passengers: 2 });
  assert.deepStrictEqual(omitted, withZero);
});

test('boundary: passengers = 1 means the passenger pays the whole cost', () => {
  // 200 km, 6 L/100km, 250 KZT/L: fuelNeeded = 12 L, totalCost = 3000
  const result = calculateTrip({ distance: 200, consumption: 6, fuelPrice: 250, passengers: 1, tollCosts: 0 });
  assert.strictEqual(result.totalCost, 3000);
  assert.strictEqual(result.costPerPassenger, result.totalCost);
});

test('category boundary: exactly 15000 is "standard", 14999 is "budget"', () => {
  const at = calculateTrip({ distance: 200, consumption: 10, fuelPrice: 700, passengers: 1, tollCosts: 1000 });
  const below = calculateTrip({ distance: 200, consumption: 10, fuelPrice: 700, passengers: 1, tollCosts: 999 });
  assert.strictEqual(at.totalCost, 15000);
  assert.strictEqual(at.category, 'standard');
  assert.strictEqual(below.totalCost, 14999);
  assert.strictEqual(below.category, 'budget');
});

test('category boundary: exactly 50000 is "standard", 50001 is "expensive"', () => {
  const at = calculateTrip({ distance: 500, consumption: 10, fuelPrice: 900, passengers: 1, tollCosts: 5000 });
  const above = calculateTrip({ distance: 500, consumption: 10, fuelPrice: 900, passengers: 1, tollCosts: 5001 });
  assert.strictEqual(at.totalCost, 50000);
  assert.strictEqual(at.category, 'standard');
  assert.strictEqual(above.totalCost, 50001);
  assert.strictEqual(above.category, 'expensive');
});

test('all three categories are produced', () => {
  assert.strictEqual(categorize(3000), 'budget');
  assert.strictEqual(categorize(30000), 'standard');
  assert.strictEqual(categorize(80000), 'expensive');
});

test('calculateTrip is pure: it does not change its input', () => {
  const input = Object.freeze({ distance: 300, consumption: 7.5, fuelPrice: 280, passengers: 3, tollCosts: 2000 });
  const first = calculateTrip(input);
  const second = calculateTrip(input);
  assert.deepStrictEqual(first, second); 
  assert.deepStrictEqual({ ...input }, { distance: 300, consumption: 7.5, fuelPrice: 280, passengers: 3, tollCosts: 2000 });
});
