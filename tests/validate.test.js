'use strict';



const test = require('node:test');
const assert = require('node:assert');
const { validateTripInput, validateLimit } = require('../lib/validate');

const valid = { distance: '300', consumption: '7.5', fuelPrice: '280', passengers: '3', tollCosts: '2000' };

test('valid input is converted to numbers', () => {
  const { ok, values, errors } = validateTripInput(valid);
  assert.strictEqual(ok, true);
  assert.deepStrictEqual(errors, {});
  assert.deepStrictEqual(values, { distance: 300, consumption: 7.5, fuelPrice: 280, passengers: 3, tollCosts: 2000 });
});

test('empty string is "required", not silently 0', () => {
  const { ok, errors } = validateTripInput({ ...valid, distance: '', fuelPrice: '   ' });
  assert.strictEqual(ok, false);
  assert.strictEqual(errors.distance, 'Distance is required.');
  assert.strictEqual(errors.fuelPrice, 'Fuel price is required.');
});

test('missing tollCosts (empty or absent) defaults to 0', () => {
  const absent = { ...valid };
  delete absent.tollCosts;
  assert.strictEqual(validateTripInput(absent).values.tollCosts, 0);
  assert.strictEqual(validateTripInput({ ...valid, tollCosts: '' }).values.tollCosts, 0);
});

test('all field errors are returned at once', () => {
  const { ok, errors } = validateTripInput({ distance: '0', consumption: 'abc', fuelPrice: '-5', passengers: '2.5', tollCosts: '-1' });
  assert.strictEqual(ok, false);
  assert.deepStrictEqual(Object.keys(errors), ['distance', 'consumption', 'fuelPrice', 'passengers', 'tollCosts']);
});

test('range rules: passengers >= 1 integer, tollCosts >= 0, others > 0', () => {
  assert.ok(validateTripInput({ ...valid, passengers: '0' }).errors.passengers);
  assert.ok(validateTripInput({ ...valid, passengers: '1.5' }).errors.passengers);
  assert.ok(validateTripInput({ ...valid, tollCosts: '-0.01' }).errors.tollCosts);
  assert.strictEqual(validateTripInput({ ...valid, tollCosts: '0' }).ok, true);
  assert.strictEqual(validateTripInput({ ...valid, passengers: '1' }).ok, true);
});

test('strings that Number() would accept but are not plain numbers are rejected', () => {
  assert.ok(validateTripInput({ ...valid, distance: '0x10' }).errors.distance);
  assert.ok(validateTripInput({ ...valid, distance: 'Infinity' }).errors.distance);
  assert.ok(validateTripInput({ ...valid, distance: '12abc' }).errors.distance);
});

test('limit: default 20, range 1-100, invalid values rejected', () => {
  assert.deepStrictEqual(validateLimit(undefined), { ok: true, value: 20 });
  assert.deepStrictEqual(validateLimit('1'), { ok: true, value: 1 });
  assert.deepStrictEqual(validateLimit('100'), { ok: true, value: 100 });
  for (const bad of ['0', '101', '-3', 'abc', '5.5', '']) {
    assert.strictEqual(validateLimit(bad).ok, false, `limit "${bad}" should be invalid`);
  }
});
