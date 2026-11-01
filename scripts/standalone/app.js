(function () {
  var engine = window.EngineWorks;
  var message = document.querySelector('#message');
  var slots = engine.SLOTS;
  var catalog = engine.CATALOG;
  var storeKey = 'engine-works-builds';
  var simulateTimer = null;

  function value(id) { return document.querySelector('#' + id).value; }
  function numberValue(id) { return Number(value(id)); }
  function debounce(fn, ms) {
    return function () {
      if (simulateTimer) clearTimeout(simulateTimer);
      simulateTimer = setTimeout(fn, ms);
    };
  }
  var retune = debounce(simulate, 120);

  function spec() {
    var result = {};
    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      if (slot.key === 'block') {
        result[slot.key] = { arrangement: value('block-arrangement'), displacement: value('block-displacement'), cylinders: numberValue('block-cylinders') };
      } else if (slot.key === 'induction') {
        result[slot.key] = { id: value('part-induction'), psi: numberValue('part-induction-psi') };
      } else if (slot.key === 'transmission') {
        result[slot.key] = { finalDrive: numberValue('part-final-drive') };
      } else if (slot.key === 'materials') {
        result[slot.key] = { metal: value('part-metal'), plastic: value('part-plastic'), plasticShare: numberValue('part-plastic-share') };
      } else {
        result[slot.key] = value('part-' + slot.key);
      }
    }
    return result;
  }
  function stat(label, value) {
    var item = document.createElement('li');
    var name = document.createElement('span');
    name.textContent = label;
    var out = document.createElement('strong');
    out.textContent = value;
    item.append(name, out);
    return item;
  }
  function renderReliability(percent) {
    var gauge = document.querySelector('#reliability-gauge');
    gauge.hidden = false;
    gauge.setAttribute('aria-valuenow', percent);
    gauge.classList.remove('warn', 'bad');
    if (percent < 70) gauge.classList.add(percent < 45 ? 'bad' : 'warn');
    document.querySelector('#reliability-value').textContent = percent + '%';
    document.querySelector('#reliability-fill').style.height = Math.max(0, Math.min(100, percent)) + '%';
  }
  function renderStats(result) {
    var stats = result.stats;
    var box = document.querySelector('#stats');
    box.hidden = false;
    var list = document.querySelector('#stat-list');
    list.replaceChildren();
    list.append(
      stat('Power', stats.power + ' hp @ ' + stats.peakRpm + ' rpm'),
      stat('Torque', stats.torque + ' Nm'),
      stat('Rev ceiling', stats.maxRpm + ' rpm'),
      stat('Displacement', stats.displacement + ' L'),
      stat('Effective compression', stats.effectiveCompression + ':1'),
      stat('Airflow', stats.airflow + (stats.boost ? ' (' + stats.boost + ' bar / ' + stats.boostPsi + ' psi boost)' : ' (naturally aspirated)')),
      stat('Fuel needs', stats.requiredOctane + ' octane'),
      stat('Drivetrain', stats.drivetrain),
      stat('0\u2013100 km/h', stats.zeroToHundred + ' s (est.)'),
      stat('Top speed', stats.topSpeed + ' km/h (est.)'),
      stat('Weight', stats.weight + ' kg'),
      stat('Cost', '$' + stats.cost.toLocaleString()),
      stat('Economy', stats.economy + ' L/100km'),
      stat('Reliability', stats.reliability + '%'),
      stat('Score', stats.score)
    );
    var warnings = document.querySelector('#warnings');
    warnings.replaceChildren();
    for (var i = 0; i < result.warnings.length; i++) {
      var item = document.createElement('li');
      item.className = 'warning';
      item.textContent = result.warnings[i];
      warnings.append(item);
    }
    renderReliability(stats.reliability);
  }
  function simulate() {
    message.textContent = '';
    try { renderStats(engine.simulate(spec())); }
    catch (error) { message.textContent = error.message; }
  }
  function readBuilds() {
    try { return JSON.parse(localStorage.getItem(storeKey) || '[]'); }
    catch (error) { return []; }
  }
  function writeBuilds(builds) {
    try { localStorage.setItem(storeKey, JSON.stringify(builds)); }
    catch (error) { message.textContent = 'Saving failed: this browser blocked local storage.'; }
  }
  function loadBuilds() {
    var list = document.querySelector('#builds');
    list.replaceChildren();
    var builds = readBuilds().sort(function (a, b) { return b.score - a.score; });
    for (var i = 0; i < builds.length; i++) {
      var build = builds[i];
      var item = document.createElement('li');
      var text = document.createElement('span');
      text.textContent = build.name + ' \u2014 ' + build.power + ' hp, ' + build.torque + ' Nm, ' + build.weight + ' kg, reliability ' + build.reliability + '%, score ' + build.score;
      var remove = document.createElement('button');
      remove.textContent = 'Delete';
      remove.className = 'secondary';
      remove.onclick = (function (id) {
        return function () {
          writeBuilds(readBuilds().filter(function (row) { return row.id !== id; }));
          loadBuilds();
        };
      })(build.id);
      item.append(text, remove);
      list.append(item);
    }
    if (!list.children.length) {
      var empty = document.createElement('li');
      empty.textContent = 'No saved builds yet. Build one above.';
      list.append(empty);
    }
  }
  function option(part) {
    var option = document.createElement('option');
    option.value = part.id;
    option.textContent = part.name;
    return option;
  }
  function selectControl(id, parts, hint, defaultValue) {
    var select = document.createElement('select');
    select.id = id;
    for (var i = 0; i < parts.length; i++) {
      var part = option(parts[i]);
      part.title = hint;
      select.append(part);
    }
    if (defaultValue) select.value = defaultValue;
    select.onchange = simulate;
    return select;
  }
  function numberControl(id, min, max, step, value) {
    var input = document.createElement('input');
    input.type = 'number';
    input.id = id;
    input.min = min;
    input.max = max;
    input.step = step;
    input.value = value;
    input.oninput = retune;
    return input;
  }
  function sliderControl(id, min, max, value) {
    var input = document.createElement('input');
    input.type = 'range';
    input.className = 'slider';
    input.id = id;
    input.min = min;
    input.max = max;
    input.step = 1;
    input.value = value;
    input.oninput = function () { updateShareLabel(); retune(); };
    return input;
  }
  function field(labelText, control) {
    var label = document.createElement('label');
    label.textContent = labelText + ' ';
    label.append(control);
    return label;
  }
  function updateShareLabel() {
    var share = numberValue('part-plastic-share');
    document.querySelector('#plastic-share-label').textContent = share + '% plastic (per 1%: \u22120.15% reliability, \u22120.20% price)';
  }
  function syncInduction() {
    var part = null;
    for (var i = 0; i < catalog.induction.length; i++) {
      if (catalog.induction[i].id === value('part-induction')) part = catalog.induction[i];
    }
    var psi = document.querySelector('#part-induction-psi');
    if (part && part.boostPsiMax) { psi.disabled = false; psi.max = part.boostPsiMax; psi.value = part.boostPsi; }
    else { psi.disabled = true; psi.value = 0; }
  }
  function buildForm() {
    var form = document.querySelector('#part-form');
    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      if (slot.key === 'block') {
        form.append(field('Arrangement', selectControl('block-arrangement', engine.ARRANGEMENTS, 'Engine layout: inline, VR, flat, V, W, X, or radial.', 'inline')));
        form.append(field('Displacement', selectControl('block-displacement', engine.DISPLACEMENTS, 'How big each cylinder is, up to 1.0 L. Total displacement is cylinders times this size.', 'standard')));
        form.append(field('Cylinders', numberControl('block-cylinders', engine.BLOCK_LIMITS.min, engine.BLOCK_LIMITS.max, 1, 4)));
        continue;
      }
      if (slot.key === 'induction') {
        var label = document.createElement('label');
        label.textContent = slot.label + ' ';
        var select = selectControl('part-induction', catalog.induction, slot.hint);
        var psi = numberControl('part-induction-psi', 0, 1, 1, 0);
        var boost = document.createElement('span');
        boost.textContent = 'Boost (psi) ';
        label.append(select, boost, psi);
        select.onchange = function () { syncInduction(); simulate(); };
        form.append(label);
        continue;
      }
      if (slot.key === 'transmission') {
        var limits = engine.TRANSMISSION_LIMITS;
        form.append(field('Final drive', numberControl('part-final-drive', limits.minFinalDrive, limits.maxFinalDrive, 0.05, limits.defaultFinalDrive)));
        continue;
      }
      if (slot.key === 'materials') {
        form.append(field('Metal castings', selectControl('part-metal', engine.METALS, slot.hint, 'aluminum')));
        form.append(field('Plastic composite', selectControl('part-plastic', engine.PLASTICS, slot.hint)));
        form.append(field('Plastic share', sliderControl('part-plastic-share', 0, engine.MATERIAL_LIMITS.plasticShareMax, 0)));
        var shareLabel = document.createElement('span');
        shareLabel.id = 'plastic-share-label';
        shareLabel.className = 'share-label';
        form.append(shareLabel);
        updateShareLabel();
        continue;
      }
      var partLabel = document.createElement('label');
      partLabel.textContent = slot.label + ' ';
      partLabel.append(selectControl('part-' + slot.key, catalog[slot.key], slot.hint, slot.key === 'drivetrain' ? 'rwd' : undefined));
      form.append(partLabel);
    }
    syncInduction();
  }
  document.querySelector('#save-form').onsubmit = function (event) {
    event.preventDefault();
    var input = event.currentTarget.elements.name;
    var result;
    try { result = engine.simulate(spec()); }
    catch (error) { message.textContent = error.message; return; }
    var stats = result.stats;
    var builds = readBuilds();
    builds.push({
      id: Date.now(),
      name: input.value.trim(),
      spec: spec(),
      power: stats.power,
      torque: stats.torque,
      weight: stats.weight,
      reliability: stats.reliability,
      score: stats.score,
    });
    writeBuilds(builds);
    input.value = '';
    loadBuilds();
    message.textContent = 'Saved. It is stored in this browser only.';
  };
  buildForm();
  simulate();
  loadBuilds();
})();
