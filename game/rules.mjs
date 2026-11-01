// Engine Works simulation. Every gameplay number lives in RULES so the game
// can be rebalanced without touching logic. simulate() is deterministic: the
// browser and the Worker both import this module, so a build shows the same
// numbers everywhere and the server can re-check what the client previews.
import {
  ARRANGEMENTS, BLOCK_LIMITS, BOLT_PATTERNS, CATALOG, DISPLACEMENTS,
  DRIVETRAINS, MATERIAL_LIMITS, METALS, PLASTICS, SLOTS, TRANSMISSION_LIMITS,
} from './parts.mjs';

// The block spec is a composite: { arrangement, displacement, cylinders }.
// The induction spec carries its boost pressure in PSI, the unit players tune in.
// Transmission is { finalDrive }; materials is { metal, plastic, plasticShare }.
const PSI_PER_BAR = 14.5;

export const RULES = {
  torquePerLiter: 88,
  referenceCompression: 10,
  powerPerCompressionPoint: 0.03,
  boostTorquePerBar: 0.55,
  boostCompressionFactor: 0.15,
  octaneBase: 72,
  octanePerCompression: 1.5,
  knockPenaltyPerOctane: 0.03,
  maxKnockPenalty: 0.35,
  maxAirflow: 1.6,
  heatPerBar: 10,
  camDrivabilityPenalty: 40,
  economyBase: 4.5,
  economyPerLiter: 3.4,
  economyBoostPerBar: 0.5,
  thirstyThreshold: 25,
  minRpm: 2500,
  maxRpmCeiling: 13500,
  kwToHp: 1.341,
  referenceFinalDrive: 3.5,
  gearingScorePerStep: 0.05,
  gearingEconomyPerRatio: 0.012,
  longGearing: 2.6,
  shortGearing: 5.2,
  launchIndex: 11.5,
  topSpeedIndex: 16,
  plasticReliabilityPerPercent: 0.15,
  plasticDiscountPerPercent: 0.002,
  vehicleBaseWeight: 800,
};

const round = (value, digits = 0) => Number(value.toFixed(digits));
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function validateSpec(spec) {
  const issues = [];
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) return ['Build must be an object with one part per slot.'];
  for (const { key, label } of SLOTS) {
    if (key === 'block') {
      const block = spec.block;
      if (!block || typeof block !== 'object' || Array.isArray(block)) { issues.push('Pick an engine block.'); continue; }
      if (!ARRANGEMENTS.some((entry) => entry.id === block.arrangement)) issues.push('Pick an engine arrangement.');
      if (!DISPLACEMENTS.some((entry) => entry.id === block.displacement)) issues.push('Pick an engine displacement.');
      if (!Number.isInteger(block.cylinders) || block.cylinders < BLOCK_LIMITS.min || block.cylinders > BLOCK_LIMITS.max) {
        issues.push(`Cylinder count must be a whole number from ${BLOCK_LIMITS.min} to ${BLOCK_LIMITS.max}.`);
      }
      continue;
    }
    if (key === 'transmission') {
      const transmission = spec.transmission;
      if (!transmission || typeof transmission !== 'object') { issues.push('Set the transmission gearing.'); continue; }
      const finalDrive = Number(transmission.finalDrive);
      if (!Number.isFinite(finalDrive) || finalDrive < TRANSMISSION_LIMITS.minFinalDrive || finalDrive > TRANSMISSION_LIMITS.maxFinalDrive) {
        issues.push(`Final drive must be ${TRANSMISSION_LIMITS.minFinalDrive} to ${TRANSMISSION_LIMITS.maxFinalDrive}.`);
      }
      continue;
    }
    if (key === 'materials') {
      const materials = spec.materials;
      if (!materials || typeof materials !== 'object') { issues.push('Pick engine materials.'); continue; }
      if (!METALS.some((entry) => entry.id === materials.metal)) issues.push('Pick a metal for the castings.');
      if (!PLASTICS.some((entry) => entry.id === materials.plastic)) issues.push('Pick a plastic composite.');
      const share = Number(materials.plasticShare);
      if (!Number.isFinite(share) || share < 0 || share > MATERIAL_LIMITS.plasticShareMax || !Number.isInteger(share)) {
        issues.push(`Plastic share must be a whole number from 0 to ${MATERIAL_LIMITS.plasticShareMax}%.`);
      }
      continue;
    }
    const id = key === 'induction' ? spec.induction?.id : spec[key];
    const part = CATALOG[key]?.find((entry) => entry.id === id);
    if (!part) { issues.push(`Pick a ${label.toLowerCase()} part.`); continue; }
    if (key === 'induction' && part.boostPsiMax) {
      const psi = Number(spec.induction?.psi);
      if (!Number.isFinite(psi) || psi < 0 || psi > part.boostPsiMax) {
        issues.push(`${part.name} boost must be 0 to ${part.boostPsiMax} psi.`);
      }
    }
  }
  for (const key of Object.keys(spec)) {
    if (!SLOTS.some((slot) => slot.key === key)) issues.push(`Unknown slot "${key}".`);
  }
  return issues;
}

export function simulate(spec) {
  const issues = validateSpec(spec);
  if (issues.length) throw new Error(issues[0]);
  const rules = RULES;
  const pick = (key) => CATALOG[key].find((entry) => entry.id === (key === 'induction' ? spec.induction.id : spec[key]));
  const arrangement = ARRANGEMENTS.find((entry) => entry.id === spec.block.arrangement);
  const bore = DISPLACEMENTS.find((entry) => entry.id === spec.block.displacement);
  const cylinders = spec.block.cylinders;
  const pistons = pick('pistons');
  const camshaft = pick('camshaft');
  const head = pick('head');
  const induction = pick('induction');
  const exhaust = pick('exhaust');
  const fuel = pick('fuel');
  const drivetrain = pick('drivetrain');
  const boltPattern = pick('boltPattern');
  const metal = METALS.find((entry) => entry.id === spec.materials.metal);
  const plastic = PLASTICS.find((entry) => entry.id === spec.materials.plastic);
  const plasticShare = clamp(Number(spec.materials.plasticShare), 0, MATERIAL_LIMITS.plasticShareMax);
  const finalDrive = Number(spec.transmission.finalDrive);

  const displacement = round(cylinders * bore.litersPerCylinder, 2);
  const maxRpm = Math.min(rules.maxRpmCeiling, Math.max(rules.minRpm, Math.round(pistons.maxRpm * arrangement.redline)));
  const peakRpm = Math.min(maxRpm, Math.max(rules.minRpm, Math.round(maxRpm * camshaft.peak)));
  const airflow = Math.min(rules.maxAirflow, head.flow * camshaft.flow * induction.flow * exhaust.flow);
  const boost = induction.boostPsiMax ? Math.min(spec.induction.psi, induction.boostPsiMax) / PSI_PER_BAR : 0;
  const compressionFactor = 1 + (pistons.compression - rules.referenceCompression) * rules.powerPerCompressionPoint;
  const boostFactor = 1 + boost * rules.boostTorquePerBar * induction.efficiency;
  const effectiveCompression = pistons.compression * (1 + boost * rules.boostCompressionFactor);
  const requiredOctane = round(rules.octaneBase + effectiveCompression * rules.octanePerCompression, 1);
  const octaneShort = Math.max(0, requiredOctane - fuel.octane);
  const knockPenalty = 1 - Math.min(rules.maxKnockPenalty, octaneShort * rules.knockPenaltyPerOctane);

  const torque = displacement * rules.torquePerLiter * airflow * compressionFactor * boostFactor * knockPenalty;
  const power = torque * peakRpm / 9549 * rules.kwToHp;

  // Materials: the block and head castings blend the chosen metal and plastic.
  const blend = plasticShare / 100;
  const weightFactor = metal.weightFactor + (plastic.weightFactor - metal.weightFactor) * blend;
  const costFactor = metal.costFactor + (plastic.costFactor - metal.costFactor) * blend;
  const structureWeight = arrangement.weightPerCylinder * cylinders + head.weight;
  const structureCost = arrangement.costPerCylinder * cylinders + head.cost;
  const weight = round(structureWeight * weightFactor + pistons.weight * cylinders + induction.weight
    + exhaust.weight + drivetrain.weight + boltPattern.weight, 1);
  const cost = Math.round((structureCost * costFactor + pistons.cost * cylinders + induction.cost
    + exhaust.cost + boltPattern.cost) * (1 - rules.plasticDiscountPerPercent * plasticShare));

  const gearingFactor = 1 + (finalDrive - rules.referenceFinalDrive) * rules.gearingScorePerStep;
  const grip = round(drivetrain.grip * boltPattern.grip * gearingFactor, 3);

  const economy = round((rules.economyBase + displacement * rules.economyPerLiter)
    * (1 + boost * rules.economyBoostPerBar) * fuel.consumption * drivetrain.economy
    * (1 + (finalDrive - rules.referenceFinalDrive) * rules.gearingEconomyPerRatio), 1);
  const heatStress = boost * rules.heatPerBar / (arrangement.cooling * fuel.cooling);
  const reliability = Math.max(5, Math.round(100 - octaneShort * 2.5 - heatStress
    - (1 - camshaft.drivability) * rules.camDrivabilityPenalty - plasticShare * rules.plasticReliabilityPerPercent));

  const zeroToHundred = round(clamp(
    (weight + rules.vehicleBaseWeight) / 1000 * rules.launchIndex / (power / 100) / Math.pow(finalDrive / rules.referenceFinalDrive, 0.6),
    1.5, 30));
  const topSpeed = Math.round(rules.topSpeedIndex * Math.sqrt(Math.max(power, 1)) / Math.pow(finalDrive / rules.referenceFinalDrive, 0.35));

  const warnings = [];
  if (octaneShort > 0) warnings.push(`Knock risk: this build needs about ${requiredOctane} octane but runs ${fuel.octane}. Power and reliability suffer.`);
  if (camshaft.drivability < 0.9) warnings.push('Aggressive cam: rough idle and weak low-end. Great up top, grumpy below.');
  if (economy > rules.thirstyThreshold) warnings.push(`Thirsty build: about ${economy} L/100km.`);
  if (plasticShare > 0) warnings.push(`Plastic parts (${plasticShare}%): reliability −${round(plasticShare * rules.plasticReliabilityPerPercent, 1)}%, price −${round(plasticShare * rules.plasticDiscountPerPercent * 100, 1)}%.`);
  if (finalDrive <= rules.longGearing) warnings.push('Long gearing: calm and efficient at speed, but launches feel sleepy.');
  if (finalDrive >= rules.shortGearing) warnings.push('Short gearing: hard launches, buzzy revs, extra fuel at speed.');
  if (torque > boltPattern.torqueRating) warnings.push(`Wheel risk: ${boltPattern.name} hubs are rated for about ${boltPattern.torqueRating} Nm and this engine makes ${round(torque, 0)} Nm.`);

  const stats = {
    displacement, power: round(power, 1), torque: round(torque, 1), peakRpm, maxRpm,
    compression: pistons.compression, effectiveCompression: round(effectiveCompression, 2),
    requiredOctane, airflow: round(airflow, 2), boost, boostPsi: round(boost * PSI_PER_BAR, 1),
    weight, cost, economy, reliability, grip, drivetrain: drivetrain.name, boltPattern: boltPattern.name,
    finalDrive, zeroToHundred, topSpeed, plasticShare,
  };
  stats.score = score(stats);
  return { stats, warnings };
}

export function score(stats) {
  const hpPerTon = stats.power / stats.weight * 1000;
  return Math.max(0, Math.round(hpPerTon * stats.reliability / 100 * stats.grip));
}
