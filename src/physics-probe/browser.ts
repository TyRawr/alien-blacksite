const output = document.querySelector("output")!;
const table = document.querySelector<HTMLTableSectionElement>("#replay")!;
const facility = document.querySelector<HTMLTableSectionElement>("#facility")!;
const button = document.querySelector("button")!;
const details = document.querySelector("pre")!;

function addRow(section: HTMLTableSectionElement, name: string, values: boolean[]) {
  const row = section.insertRow();
  row.insertCell().textContent = name;
  for (const pass of values) {
    const cell = row.insertCell();
    cell.className = pass ? "pass" : "fail";
    cell.textContent = pass ? "PASS" : "FAIL";
  }
}

async function run() {
  button.disabled = true;
  table.replaceChildren();
  facility.replaceChildren();
  details.textContent = "";
  output.value = "Running…";
  try {
    const loadStart = performance.now();
    const [{ ready, runProbe, checks }, { checkFacility }] = await Promise.all([
      import("./probe"), import("./facility"),
    ]);
    await ready;
    const moduleReadyMs = performance.now() - loadStart;
    const rooms = checkFacility();
    const started = performance.now();
    const trials = await Promise.all(([30, 60, 120] as const).map(runProbe));
    const duration = performance.now() - started;
    const results = trials.map(checks);
    const failures = [rooms, ...results].flatMap(Object.values).filter(pass => !pass).length;
    for (const [name, pass] of Object.entries(rooms)) addRow(facility, name, [pass]);
    for (const key of Object.keys(results[0]) as Array<keyof typeof results[number]>) {
      addRow(table, key, results.map(result => result[key]));
    }
    output.value = `${failures ? failures + " failed" : "All checks passed"} · 60 Hz · ${duration.toFixed(1)} ms for three trials`;
    details.textContent = JSON.stringify({ moduleReadyMs, rooms, trials }, null, 2);
  } catch (error) {
    output.value = `Probe failed: ${String(error)}`;
  } finally {
    button.disabled = false;
  }
}

button.addEventListener("click", run);
void run();
