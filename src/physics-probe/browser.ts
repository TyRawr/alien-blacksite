const output = document.querySelector("output")!;
const table = document.querySelector("tbody")!;
const button = document.querySelector("button")!;
const details = document.querySelector("pre")!;

async function run() {
  button.disabled = true;
  table.replaceChildren();
  details.textContent = "";
  output.value = "Running…";
  try {
    const loadStart = performance.now();
    const { ready, runProbe, checks } = await import("./probe");
    await ready;
    const started = performance.now();
    const trials = await Promise.all(([30, 60, 120] as const).map(runProbe));
    const duration = performance.now() - started;
    const results = trials.map(checks);
    const failures = results.flatMap(Object.values).filter(pass => !pass).length;
    for (const key of Object.keys(results[0]) as Array<keyof typeof results[number]>) {
      const row = table.insertRow();
      row.insertCell().textContent = key;
      for (const result of results) {
        const cell = row.insertCell();
        cell.className = result[key] ? "pass" : "fail";
        cell.textContent = result[key] ? "PASS" : "FAIL";
      }
    }
    output.value = `${failures ? failures + " failed" : "All checks passed"} · 60 Hz · ${duration.toFixed(1)} ms for three trials`;
    details.textContent = JSON.stringify({ moduleReadyMs: started - loadStart, trials }, null, 2);
  } catch (error) {
    output.value = `Probe failed: ${String(error)}`;
  } finally {
    button.disabled = false;
  }
}

button.addEventListener("click", run);
void run();
