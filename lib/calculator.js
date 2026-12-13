'use strict';

const BUDGET_LIMIT = 15000; 
const EXPENSIVE_LIMIT = 50000; 

function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function categorize(totalCost) {
  if (totalCost < BUDGET_LIMIT) return 'budget';
  if (totalCost <= EXPENSIVE_LIMIT) return 'standard';
  return 'expensive';
}

function calculateTrip(input) {
  const { distance, consumption, fuelPrice, passengers, tollCosts = 0 } = input;

  const fuelNeeded = (distance / 100) * consumption; 
  const totalCost = fuelNeeded * fuelPrice + tollCosts; 
  const costPerPassenger = totalCost / passengers; 
  const roundTripCost = totalCost * 2; 

  return {
    fuelNeeded: round2(fuelNeeded),
    totalCost: round2(totalCost),
    costPerPassenger: round2(costPerPassenger),
    roundTripCost: round2(roundTripCost),
    category: categorize(totalCost),
  };
}

module.exports = { calculateTrip, categorize, round2, BUDGET_LIMIT, EXPENSIVE_LIMIT };
