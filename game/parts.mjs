// Engine Works game data. This file is pure data: add, remove, or edit parts
// here and every screen updates automatically. Keep each part's numbers within
// the slot's declared ranges so validation and the simulator stay happy.
export const SLOTS = [
  { key: 'block', label: 'Engine block', hint: 'Arrangement, displacement, and cylinder count.' },
  { key: 'pistons', label: 'Pistons', hint: 'Compression ratio and rev ceiling.' },
  { key: 'camshaft', label: 'Camshaft', hint: 'Valve timing: where in the rev range power lives.' },
  { key: 'head', label: 'Cylinder head', hint: 'How much air the engine can breathe.' },
  { key: 'induction', label: 'Induction', hint: 'Naturally aspirated, turbo, or supercharger; boost pressure is adjustable.' },
  { key: 'exhaust', label: 'Exhaust', hint: 'Getting air out: flow against back pressure.' },
  { key: 'fuel', label: 'Fuel', hint: 'Octane fights knock; E85 runs cool but drinks more.' },
  { key: 'drivetrain', label: 'Drivetrain', hint: 'Which wheels get the power. More driven wheels grip harder but add weight and drink fuel.' },
  { key: 'transmission', label: 'Transmission', hint: 'Final drive ratio: low numbers cruise calm and reach higher speed, high numbers launch hard and burn more fuel.' },
  { key: 'boltPattern', label: 'Bolt pattern', hint: 'Wheel stud pattern: bigger patterns handle more torque but weigh more.' },
  { key: 'materials', label: 'Materials', hint: 'Metal vs plastic castings for the block and head: every 1% plastic costs 0.15% reliability and saves 0.20% price.' },
];

export const ARRANGEMENTS = [
  { id: 'inline', name: 'Inline', weightPerCylinder: 22, costPerCylinder: 230, strength: 0.95, cooling: 1.0, redline: 1.1 },
  { id: 'vr', name: 'VR (narrow-angle V)', weightPerCylinder: 23, costPerCylinder: 280, strength: 1.05, cooling: 0.95, redline: 1.02 },
  { id: 'flat', name: 'Flat (boxer)', weightPerCylinder: 28, costPerCylinder: 330, strength: 1.0, cooling: 1.1, redline: 1.05 },
  { id: 'v', name: 'V', weightPerCylinder: 24, costPerCylinder: 300, strength: 1.15, cooling: 0.9, redline: 0.95 },
  { id: 'w', name: 'W (quad bank)', weightPerCylinder: 26, costPerCylinder: 380, strength: 1.2, cooling: 0.85, redline: 0.9 },
  { id: 'x', name: 'X (dual-V)', weightPerCylinder: 27, costPerCylinder: 430, strength: 1.25, cooling: 0.8, redline: 0.85 },
  { id: 'radial', name: 'Radial (air-cooled)', weightPerCylinder: 30, costPerCylinder: 360, strength: 1.1, cooling: 1.25, redline: 0.8 },
];

export const DISPLACEMENTS = [
  { id: 'tiny', name: 'Tiny bore (0.3 L/cyl)', litersPerCylinder: 0.3 },
  { id: 'small', name: 'Small bore (0.4 L/cyl)', litersPerCylinder: 0.4 },
  { id: 'standard', name: 'Standard bore (0.55 L/cyl)', litersPerCylinder: 0.55 },
  { id: 'big', name: 'Big bore (0.7 L/cyl)', litersPerCylinder: 0.7 },
  { id: 'stroker', name: 'Stroker (0.85 L/cyl)', litersPerCylinder: 0.85 },
  { id: 'monster', name: 'Monster bore (1.0 L/cyl)', litersPerCylinder: 1.0 },
];

export const BLOCK_LIMITS = { min: 3, max: 16 };

export const TRANSMISSION_LIMITS = { minFinalDrive: 2.2, maxFinalDrive: 5.6, defaultFinalDrive: 3.9 };

export const MATERIAL_LIMITS = { plasticShareMax: 50 };

export const DRIVETRAINS = [
  { id: 'fwd', name: 'FWD (front-wheel drive)', weight: 35, grip: 0.92, economy: 1.0 },
  { id: 'fwd-lsd', name: 'FWD with limited-slip diff', weight: 38, grip: 0.95, economy: 1.0 },
  { id: 'rwd', name: 'RWD (rear-wheel drive)', weight: 45, grip: 1.0, economy: 1.0 },
  { id: 'rwd-locked', name: 'RWD with locking diff', weight: 48, grip: 1.03, economy: 1.01 },
  { id: 'awd-front', name: 'AWD, front bias 60/40', weight: 90, grip: 1.04, economy: 1.05 },
  { id: 'awd-5050', name: 'AWD, balanced 50/50', weight: 90, grip: 1.06, economy: 1.05 },
  { id: 'awd-rear', name: 'AWD, rear bias 40/60', weight: 90, grip: 1.05, economy: 1.05 },
  { id: 'awd-demand', name: 'On-demand AWD (Haldex-style)', weight: 78, grip: 1.03, economy: 1.03 },
  { id: 'awd-vector', name: 'Torque-vectoring AWD', weight: 105, grip: 1.12, economy: 1.09 },
  { id: 'quattro', name: 'Quattro (permanent, rear-biased AWD)', weight: 95, grip: 1.08, economy: 1.06 },
  { id: 'symmetrical', name: 'Symmetrical AWD (low, light 50/50)', weight: 88, grip: 1.08, economy: 1.05 },
  { id: '4wd', name: '4WD, part-time (off-road)', weight: 120, grip: 1.02, economy: 1.1 },
];

export const BOLT_PATTERNS = [
  { id: '4x100', name: '4x100', weight: 6, cost: 350, grip: 0.98, torqueRating: 350 },
  { id: '4x108', name: '4x108', weight: 7, cost: 380, grip: 0.99, torqueRating: 420 },
  { id: '5x100', name: '5x100', weight: 9, cost: 450, grip: 1.0, torqueRating: 600 },
  { id: '5x114.3', name: '5x114.3', weight: 10, cost: 500, grip: 1.01, torqueRating: 750 },
  { id: '5x120', name: '5x120', weight: 11, cost: 560, grip: 1.02, torqueRating: 900 },
  { id: '6x139.7', name: '6x139.7', weight: 14, cost: 700, grip: 1.03, torqueRating: 1400 },
];

// Metals are the baseline castings; plastics trade strength for weight and price.
export const METALS = [
  { id: 'cast-iron', name: 'Gray cast iron', weightFactor: 1.5, costFactor: 0.7 },
  { id: 'ductile-iron', name: 'Ductile (nodular) iron', weightFactor: 1.45, costFactor: 0.85 },
  { id: 'cgi', name: 'Compacted graphite iron', weightFactor: 1.35, costFactor: 1.0 },
  { id: 'iron-lined', name: 'Aluminum with iron liners', weightFactor: 1.05, costFactor: 0.9 },
  { id: 'aluminum', name: 'Aluminum alloy', weightFactor: 1.0, costFactor: 1.0 },
  { id: 'alusil', name: 'Alusil (linerless aluminum-silicon)', weightFactor: 0.95, costFactor: 1.5 },
  { id: 'mmc', name: 'Metal-matrix composite aluminum', weightFactor: 0.75, costFactor: 2.6 },
  { id: 'magnesium', name: 'Magnesium alloy', weightFactor: 0.8, costFactor: 1.8 },
  { id: 'albemet', name: 'Beryllium-aluminum (AlBeMet)', weightFactor: 0.6, costFactor: 3.8 },
  { id: 'titanium', name: 'Titanium', weightFactor: 0.65, costFactor: 3.2 },
];

export const PLASTICS = [
  { id: 'abs', name: 'ABS composite', weightFactor: 0.55, costFactor: 0.5 },
  { id: 'grp', name: 'Fiberglass (GRP)', weightFactor: 0.52, costFactor: 0.65 },
  { id: 'nylon', name: 'Glass-filled nylon', weightFactor: 0.5, costFactor: 0.75 },
  { id: 'phenolic', name: 'Phenolic composite', weightFactor: 0.45, costFactor: 0.6 },
  { id: 'kevlar', name: 'Kevlar-reinforced composite', weightFactor: 0.42, costFactor: 1.0 },
  { id: 'carbon', name: 'Carbon-fiber composite', weightFactor: 0.4, costFactor: 1.5 },
];

export const PISTONS = [
  { id: 'cast-std', name: 'Cast standard', compression: 9.5, maxRpm: 6500, weight: 0.5, cost: 120, perCylinder: true },
  { id: 'cast-lo', name: 'Cast low compression (budget boost)', compression: 8.0, maxRpm: 6300, weight: 0.45, cost: 160, perCylinder: true },
  { id: 'cast-hi', name: 'Cast high compression', compression: 11.0, maxRpm: 6500, weight: 0.5, cost: 200, perCylinder: true },
  { id: 'hypereutectic', name: 'Hypereutectic', compression: 10.5, maxRpm: 7000, weight: 0.5, cost: 190, perCylinder: true },
  { id: 'forged-hi', name: 'Forged high compression', compression: 12.5, maxRpm: 8200, weight: 0.55, cost: 420, perCylinder: true },
  { id: 'forged-lo', name: 'Forged low compression (boost spec)', compression: 8.5, maxRpm: 8600, weight: 0.6, cost: 520, perCylinder: true },
  { id: 'race', name: 'Race pistons (13.5:1)', compression: 13.5, maxRpm: 12500, weight: 0.5, cost: 1100, perCylinder: true },
];

export const CAMSHAFTS = [
  { id: 'stock', name: 'Stock cam', flow: 1.0, peak: 0.78, drivability: 1.0, weight: 6, cost: 150 },
  { id: 'mild', name: 'Mild economy cam', flow: 0.95, peak: 0.72, drivability: 1.0, weight: 5, cost: 90 },
  { id: 'street', name: 'Street performance cam', flow: 1.08, peak: 0.86, drivability: 0.97, weight: 6, cost: 320 },
  { id: 'hot', name: 'Hot street cam', flow: 1.15, peak: 0.95, drivability: 0.85, weight: 6, cost: 480 },
  { id: 'race', name: 'Race cam', flow: 1.25, peak: 1.0, drivability: 0.6, weight: 6, cost: 800 },
  { id: 'wild', name: 'Wild race cam', flow: 1.32, peak: 1.0, drivability: 0.45, weight: 7, cost: 1200 },
];

export const HEADS = [
  { id: 'stock-8v', name: 'Stock 8-valve', flow: 0.85, weight: 28, cost: 400 },
  { id: 'crossflow', name: 'Crossflow OHV', flow: 0.95, weight: 30, cost: 550 },
  { id: 'stock-16v', name: 'Stock 16-valve', flow: 1.0, weight: 34, cost: 700 },
  { id: 'dohc-16v', name: 'DOHC 16-valve', flow: 1.1, weight: 36, cost: 1000 },
  { id: 'dohc-24v', name: 'DOHC 24-valve', flow: 1.15, weight: 42, cost: 1600 },
  { id: 'ported', name: 'Ported and polished', flow: 1.18, weight: 34, cost: 1400 },
  { id: 'cnc-ported', name: 'CNC-ported 5-axis', flow: 1.28, weight: 36, cost: 2200 },
  { id: 'race-dohc', name: 'Race DOHC big valves', flow: 1.4, weight: 40, cost: 2600 },
];

export const INDUCTIONS = [
  { id: 'na', name: 'Naturally aspirated', flow: 1.0, efficiency: 0, weight: 14, cost: 250 },
  { id: 'turbo-small', name: 'Small turbo', boostPsi: 12, boostPsiMax: 15, flow: 1.02, efficiency: 0.72, weight: 22, cost: 1600 },
  { id: 'turbo-twin-scroll', name: 'Twin-scroll turbo', boostPsi: 16, boostPsiMax: 20, flow: 1.05, efficiency: 0.8, weight: 26, cost: 2300 },
  { id: 'turbo-big', name: 'Big turbo', boostPsi: 20, boostPsiMax: 26, flow: 1.0, efficiency: 0.78, weight: 30, cost: 2900 },
  { id: 'turbo-vgt', name: 'Variable-geometry turbo', boostPsi: 18, boostPsiMax: 23, flow: 1.04, efficiency: 0.86, weight: 28, cost: 3400 },
  { id: 'turbo-sequential', name: 'Sequential twin turbos', boostPsi: 23, boostPsiMax: 29, flow: 1.08, efficiency: 0.82, weight: 38, cost: 3800 },
  { id: 'supercharger-roots', name: 'Roots blower', boostPsi: 9, boostPsiMax: 12, flow: 1.04, efficiency: 0.75, weight: 28, cost: 1400 },
  { id: 'supercharger', name: 'Supercharger', boostPsi: 13, boostPsiMax: 17, flow: 1.0, efficiency: 0.85, weight: 26, cost: 2200 },
  { id: 'supercharger-twin-screw', name: 'Twin-screw supercharger', boostPsi: 17, boostPsiMax: 22, flow: 1.02, efficiency: 0.9, weight: 30, cost: 3100 },
  { id: 'supercharger-centrifugal', name: 'Centrifugal supercharger', boostPsi: 15, boostPsiMax: 19, flow: 1.0, efficiency: 0.82, weight: 24, cost: 2400 },
];

export const EXHAUSTS = [
  { id: 'stock', name: 'Stock muffler', flow: 0.92, weight: 20, cost: 180 },
  { id: 'sport', name: 'Sport cat-back', flow: 1.02, weight: 18, cost: 450 },
  { id: 'turbo-back', name: 'Turbo-back sport exhaust', flow: 1.08, weight: 16, cost: 600 },
  { id: 'race', name: 'Race headers, straight pipe', flow: 1.12, weight: 14, cost: 900 },
  { id: 'open', name: 'Open headers', flow: 1.2, weight: 12, cost: 700 },
  { id: 'muffler-delete', name: 'Muffler delete pipe', flow: 1.0, weight: 16, cost: 120 },
  { id: 'side-exit', name: 'Side-exit exhaust', flow: 1.04, weight: 15, cost: 420 },
  { id: 'chambered-dual', name: 'Chambered dual exhaust', flow: 1.06, weight: 22, cost: 520 },
  { id: 'titanium-race', name: 'Titanium race exhaust', flow: 1.15, weight: 10, cost: 1800 },
];

export const FUELS = [
  { id: 'regular', name: 'Pump regular (87)', octane: 87, consumption: 1.0, cooling: 1.0, weight: 0, cost: 0 },
  { id: 'premium', name: 'Pump premium (93)', octane: 93, consumption: 1.0, cooling: 1.0, weight: 0, cost: 0 },
  { id: 'race', name: 'Race fuel (100)', octane: 100, consumption: 1.0, cooling: 1.05, weight: 0, cost: 0 },
  { id: 'e85', name: 'E85', octane: 105, consumption: 1.32, cooling: 1.25, weight: 0, cost: 0 },
  { id: 'e100', name: 'E100', octane: 108, consumption: 1.5, cooling: 1.3, weight: 0, cost: 0 },
  { id: 'methanol', name: 'Methanol (M1)', octane: 110, consumption: 1.9, cooling: 1.45, weight: 0, cost: 0 },
];

export const CATALOG = {
  pistons: PISTONS, camshaft: CAMSHAFTS, head: HEADS, induction: INDUCTIONS,
  exhaust: EXHAUSTS, fuel: FUELS, drivetrain: DRIVETRAINS, boltPattern: BOLT_PATTERNS,
};
