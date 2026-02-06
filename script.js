let processes = [];

function renderError(message) {
  const resultsDiv = document.getElementById('results');
  if (resultsDiv) resultsDiv.innerHTML = `<div class="error">${message}</div>`;
}

function syncQuantumEnabled() {
  const quantum = document.getElementById('quantum');
  const rr = document.querySelector('input[name="algorithm"][value="rr"]');
  if (!quantum) return;
  quantum.disabled = !(rr && rr.checked);
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('input[name="algorithm"]').forEach(radio => {
    radio.addEventListener('change', syncQuantumEnabled);
  });

  const num = document.getElementById('numProcesses');
  if (num && num.value) generateProcessInputs();
  syncQuantumEnabled();
});



function generateProcessInputs() {

  const num = parseInt(document.getElementById('numProcesses').value);

  if (!num || num < 1) {
    renderError('Enter a valid number of processes (minimum 1).');
    return;
  }

  const form = document.getElementById('processForm');

  form.innerHTML = '';



  for (let i = 0; i < num; i++) {

    form.innerHTML += `

      <div>

        <label>P${i+1} Arrival Time: <input type="number" id="arrival${i}" min="0" value="0"></label>

        <label>Burst Time: <input type="number" id="burst${i}" min="1" value="1"></label>

      </div>

    `;

  }

}



function runSimulation() {

  const gantt = document.getElementById('ganttChart');
  const resultsDiv = document.getElementById('results');
  if (resultsDiv) resultsDiv.innerHTML = '';
  if (gantt) gantt.innerHTML = '';

  const numEl = document.getElementById('numProcesses');
  const num = parseInt(numEl ? numEl.value : '0');
  if (!num || num < 1) {
    renderError('Enter a valid number of processes (minimum 1), then click Generate.');
    return;
  }

  if (!document.getElementById('arrival0') || !document.getElementById('burst0')) {
    renderError('Click Generate to create the process fields first.');
    return;
  }

  processes = [];
  for (let i = 0; i < num; i++) {
    const arrivalRaw = document.getElementById(`arrival${i}`).value;
    const burstRaw = document.getElementById(`burst${i}`).value;
    const arrival = parseInt(arrivalRaw);
    const burst = parseInt(burstRaw);

    if (Number.isNaN(arrival) || arrival < 0) {
      renderError(`P${i + 1}: Arrival time must be 0 or greater.`);
      return;
    }

    if (Number.isNaN(burst) || burst < 1) {
      renderError(`P${i + 1}: Burst time must be 1 or greater.`);
      return;
    }

    processes.push({ pid: i + 1, arrival, burst });
  }

  const checked = document.querySelector('input[name="algorithm"]:checked');
  const algorithm = checked ? checked.value : 'fcfs';
  const quantumEl = document.getElementById('quantum');
  let quantum = parseInt(quantumEl ? quantumEl.value : '');
  if (algorithm === 'rr') {
    if (Number.isNaN(quantum) || quantum < 1) {
      renderError('Quantum must be 1 or greater for RR.');
      return;
    }
  } else {
    quantum = 1;
  }

  let schedule;
  if (algorithm === 'fcfs') schedule = fcfs(processes);
  else if (algorithm === 'sjf') schedule = sjf(processes);
  else schedule = roundRobin(processes, quantum);

  drawGantt(schedule);
  showResults(schedule);
}



// FCFS Scheduling Algorithm

function fcfs(processes) {

  const sorted = [...processes].sort((a, b) => a.arrival - b.arrival);

  const schedule = [];

  let currentTime = 0;

  

  sorted.forEach(process => {

    if (currentTime < process.arrival) {

      currentTime = process.arrival;

    }

    schedule.push({

      pid: process.pid,

      start: currentTime,

      burst: process.burst,

      end: currentTime + process.burst

    });

    currentTime += process.burst;

  });

  

  return schedule;

}



// SJF Scheduling Algorithm

function sjf(processes) {

  const schedule = [];

  let currentTime = 0;

  const remaining = [...processes];

  

  while (remaining.length > 0) {

    const available = remaining.filter(p => p.arrival <= currentTime);

    

    if (available.length === 0) {

      const nextArrival = Math.min(...remaining.map(p => p.arrival));

      currentTime = nextArrival;

      continue;

    }

    

    available.sort((a, b) => a.burst - b.burst);

    const process = available[0];

    const index = remaining.indexOf(process);

    remaining.splice(index, 1);

    

    schedule.push({

      pid: process.pid,

      start: currentTime,

      burst: process.burst,

      end: currentTime + process.burst

    });

    currentTime += process.burst;

  }

  

  return schedule;

}



// Round Robin Scheduling Algorithm

function roundRobin(processes, quantum) {

  const schedule = [];

  const queue = [...processes].sort((a, b) => a.arrival - b.arrival);

  const remaining = processes.map(p => ({ ...p, remainingTime: p.burst }));

  let currentTime = 0;

  

  while (remaining.some(p => p.remainingTime > 0)) {

    const available = remaining.filter(p => p.arrival <= currentTime && p.remainingTime > 0);

    

    if (available.length === 0) {

      const nextArrival = Math.min(...remaining.filter(p => p.remainingTime > 0).map(p => p.arrival));

      currentTime = nextArrival;

      continue;

    }

    

    const process = available[0];

    const executeTime = Math.min(quantum, process.remainingTime);

    

    schedule.push({

      pid: process.pid,

      start: currentTime,

      burst: executeTime,

      end: currentTime + executeTime

    });

    

    currentTime += executeTime;

    process.remainingTime -= executeTime;

  }

  

  return schedule;

}



function drawGantt(schedule) {

  const chart = document.getElementById('ganttChart');

  chart.innerHTML = '';

  schedule.forEach(block => {

    const div = document.createElement('div');

    div.className = 'gantt-block';

    div.style.flex = block.burst;

    div.textContent = `P${block.pid}`;

    chart.appendChild(div);

  });

}



function showResults(schedule) {

  const resultsDiv = document.getElementById('results');

  

  // Calculate completion times for each process

  const processCompletion = {};

  schedule.forEach(block => {

    if (!processCompletion[block.pid] || block.end > processCompletion[block.pid]) {

      processCompletion[block.pid] = block.end;

    }

  });

  

  // Calculate metrics

  let totalWaitingTime = 0;

  let totalTurnaroundTime = 0;

  const processDetails = [];

  

  processes.forEach(process => {

    const completionTime = processCompletion[process.pid];

    const turnaroundTime = completionTime - process.arrival;

    const waitingTime = turnaroundTime - process.burst;

    

    totalWaitingTime += waitingTime;

    totalTurnaroundTime += turnaroundTime;

    

    processDetails.push({

      pid: process.pid,

      arrival: process.arrival,

      burst: process.burst,

      completion: completionTime,

      turnaround: turnaroundTime,

      waiting: waitingTime

    });

  });

  

  const avgWaitingTime = (totalWaitingTime / processes.length).toFixed(2);

  const avgTurnaroundTime = (totalTurnaroundTime / processes.length).toFixed(2);

  

  // Display results

  let html = `

    <div class="metrics">

      <h3>AVERAGE METRICS</h3>

      <p><strong>Average Waiting Time:</strong> ${avgWaitingTime} time units</p>

      <p><strong>Average Turnaround Time:</strong> ${avgTurnaroundTime} time units</p>

    </div>

    

    <div class="process-details">

      <h3>PROCESS DETAILS</h3>

      <table>

        <thead>

          <tr>

            <th>Process</th>

            <th>Arrival</th>

            <th>Burst</th>

            <th>Completion</th>

            <th>Turnaround</th>

            <th>Waiting</th>

          </tr>

        </thead>

        <tbody>

  `;

  

  processDetails.forEach(detail => {

    html += `

      <tr>

        <td>P${detail.pid}</td>

        <td>${detail.arrival}</td>

        <td>${detail.burst}</td>

        <td>${detail.completion}</td>

        <td>${detail.turnaround}</td>

        <td>${detail.waiting}</td>

      </tr>

    `;

  });

  

  html += `

        </tbody>

      </table>

    </div>

  `;

  

  resultsDiv.innerHTML = html;

}

