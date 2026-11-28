// VoltGrid Platform Frontend JavaScript
const API_BASE = "http://localhost:8080";

// Global App State
let state = {
  user: JSON.parse(localStorage.getItem("voltgrid_user")) || {
    userId: 2,
    name: "Kunduru Hari Karthik",
    email: "karthik@voltgrid.com",
    role: "ROLE_CUSTOMER",
    token: null
  },
  currentTab: "stations",
  stations: [],
  userSessions: [],
  userBills: [],
  gridLoads: [],
  isRegisterMode: false
};

// Initialization on DOM Load
document.addEventListener("DOMContentLoaded", () => {
  updateUserUI();
  loadStations();
  loadUserSessions();
  loadUserBills();
  loadGridStatus();

  // Periodic grid refresh every 10 seconds for real-time monitoring
  setInterval(() => {
    if (state.currentTab === "grid-admin") {
      loadGridStatus();
    } else if (state.currentTab === "sessions") {
      loadUserSessions(false);
    }
  }, 10000);
});

// Tab Navigation
function switchTab(tabName) {
  state.currentTab = tabName;

  document.querySelectorAll(".tab-content").forEach(el => el.classList.add("hidden"));
  document.querySelectorAll(".tab-btn").forEach(el => {
    el.classList.remove("active-tab", "text-slate-100");
    el.classList.add("text-slate-400");
  });

  const activeContent = document.getElementById(`tab-${tabName}`);
  if (activeContent) activeContent.classList.remove("hidden");

  const activeBtn = document.querySelector(`[data-tab="${tabName}"]`);
  if (activeBtn) {
    activeBtn.classList.add("active-tab");
    activeBtn.classList.remove("text-slate-400");
  }

  if (tabName === "stations") loadStations();
  if (tabName === "sessions") loadUserSessions();
  if (tabName === "billing") loadUserBills();
  if (tabName === "grid-admin") loadGridStatus();
}

// ==========================================
// 1. STATIONS MODULE
// ==========================================

async function loadStations() {
  const container = document.getElementById("stationsGrid");
  container.innerHTML = `<div class="col-span-2 text-center py-12 text-slate-400 font-mono text-sm">
    <i class="fa-solid fa-spinner fa-spin text-xl text-emerald-400 mb-2 block"></i> Loading EV charging stations...
  </div>`;

  try {
    const res = await fetch(`${API_BASE}/api/stations`);
    if (!res.ok) throw new Error("Failed to load stations");
    state.stations = await res.json();
    renderStations(state.stations);
  } catch (err) {
    container.innerHTML = `<div class="col-span-2 p-6 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm">
      <i class="fa-solid fa-triangle-exclamation mr-2"></i> Error connecting to Station Service via API Gateway (${err.message}). Ensure Gateway is running on Port 8080.
    </div>`;
  }
}

function renderStations(stations) {
  const container = document.getElementById("stationsGrid");
  if (!stations || stations.length === 0) {
    container.innerHTML = `<div class="col-span-2 text-center py-8 text-slate-400">No charging stations found.</div>`;
    return;
  }

  container.innerHTML = stations.map(s => {
    const isFull = s.availableSlots <= 0;
    const badgeColor = s.status === "ACTIVE" ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : "bg-amber-500/20 text-amber-400 border-amber-500/30";

    return `
      <div class="glass-card rounded-2xl p-6 transition duration-200 shadow-xl flex flex-col justify-between">
        <div>
          <div class="flex items-start justify-between gap-2">
            <div>
              <span class="inline-block text-[11px] font-mono px-2 py-0.5 rounded-full border ${badgeColor} font-semibold">
                ${s.status}
              </span>
              <h3 class="text-lg font-bold text-white mt-2">${s.name}</h3>
              <p class="text-xs text-slate-400 flex items-center mt-1">
                <i class="fa-solid fa-location-dot text-rose-400 mr-1.5"></i> ${s.address || s.location}
              </p>
            </div>
            <div class="text-right">
              <div class="text-lg font-black text-emerald-400">₹${s.pricePerKwh.toFixed(2)}</div>
              <div class="text-[10px] text-slate-500 font-mono">per kWh</div>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-2 py-4 my-4 border-y border-slate-800 text-center font-mono">
            <div class="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/80">
              <div class="text-[10px] text-slate-400 uppercase">Charger Type</div>
              <div class="text-xs font-bold text-cyan-400 mt-0.5">${formatChargerType(s.chargerType)}</div>
            </div>
            <div class="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/80">
              <div class="text-[10px] text-slate-400 uppercase">Available Slots</div>
              <div class="text-xs font-bold ${isFull ? 'text-rose-400' : 'text-emerald-400'} mt-0.5">
                ${s.availableSlots} / ${s.totalSlots}
              </div>
            </div>
            <div class="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/80">
              <div class="text-[10px] text-slate-400 uppercase">Grid Limit</div>
              <div class="text-xs font-bold text-amber-400 mt-0.5">${s.maxPowerCapacityKw} kW</div>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-between pt-2">
          <span class="text-xs text-slate-400 font-mono">
            <i class="fa-regular fa-clock mr-1"></i> ${s.operationalHours || '24/7'}
          </span>
          <button onclick="openBookingModal(${s.id})" ${isFull ? 'disabled' : ''}
                  class="px-4 py-2 rounded-lg font-bold text-xs transition ${isFull ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20'}">
            ${isFull ? 'Station Full' : '<i class="fa-solid fa-plug mr-1.5"></i> Book Slot'}
          </button>
        </div>
      </div>
    `;
  }).join("");
}

function filterStations() {
  const query = document.getElementById("stationSearch").value.toLowerCase();
  const filtered = state.stations.filter(s =>
    s.location.toLowerCase().includes(query) ||
    s.name.toLowerCase().includes(query) ||
    (s.address && s.address.toLowerCase().includes(query))
  );
  renderStations(filtered);
}

function formatChargerType(type) {
  if (!type) return "Fast DC";
  if (type.includes("240KW")) return "240 kW Ultra";
  if (type.includes("150KW")) return "150 kW Fast";
  if (type.includes("50KW")) return "50 kW DC";
  if (type.includes("22KW")) return "22 kW AC";
  return type.replace(/_/g, " ");
}

// ==========================================
// 2. CHARGING SESSIONS & TELEMETRY MODULE
// ==========================================

async function loadUserSessions(showLoading = true) {
  if (!state.user || !state.user.userId) return;

  const tbody = document.getElementById("sessionsTableBody");
  if (showLoading) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-8 text-slate-400 font-mono text-sm">
      <i class="fa-solid fa-spinner fa-spin mr-2 text-emerald-400"></i> Loading session records...
    </td></tr>`;
  }

  try {
    const res = await fetch(`${API_BASE}/api/sessions/user/${state.user.userId}`);
    if (!res.ok) throw new Error("Failed to load sessions");
    state.userSessions = await res.json();
    renderSessions(state.userSessions);
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-6 text-rose-400 text-xs">
      Error loading sessions (${err.message})
    </td></tr>`;
  }
}

function renderSessions(sessions) {
  const tbody = document.getElementById("sessionsTableBody");
  const countBadge = document.getElementById("sessionCountBadge");
  const activeHighlight = document.getElementById("activeSessionCard");

  countBadge.textContent = `${sessions.length} sessions`;

  // Look for any active CHARGING session to display telemetry gauge
  const active = sessions.find(s => s.status === "CHARGING" || s.status === "RESERVED");

  if (active) {
    activeHighlight.classList.remove("hidden");
    const isCharging = active.status === "CHARGING";
    const statusColor = isCharging ? "text-emerald-400" : "text-amber-400";
    const cost = (active.energyConsumedKwh * (active.pricePerKwh || 18.0)).toFixed(2);

    activeHighlight.innerHTML = `
      <div class="glass-card rounded-2xl p-6 border-2 border-emerald-500/40 relative overflow-hidden">
        <div class="absolute -right-8 -top-8 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none"></div>

        <div class="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div>
            <div class="flex items-center space-x-2">
              <span class="w-3 h-3 rounded-full ${isCharging ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'}"></span>
              <span class="text-xs font-mono font-bold uppercase tracking-wider ${statusColor}">
                ${isCharging ? '⚡ ACTIVE CHARGING TELEMETRY' : '📌 RESERVATION PENDING START'}
              </span>
              <span class="text-xs font-mono text-slate-500">Session #${active.id}</span>
            </div>
            <h2 class="text-xl font-bold text-white mt-1">${active.stationName || 'VoltGrid Hub'}</h2>
            <p class="text-xs text-slate-400 font-mono mt-0.5">
              Vehicle: <strong class="text-slate-200">${active.vehicleNumber || 'EV-VEHICLE'}</strong> (${active.vehicleType})
            </p>
          </div>

          <!-- Real-time metrics counters -->
          <div class="grid grid-cols-3 gap-4 font-mono w-full lg:w-auto">
            <div class="bg-slate-900/80 p-3 rounded-xl border border-slate-800 text-center">
              <div class="text-[10px] text-slate-400 uppercase">Power Draw</div>
              <div class="text-lg font-black text-cyan-400 mt-1">${active.allocatedPowerKw ? active.allocatedPowerKw.toFixed(1) : '0.0'} <span class="text-xs">kW</span></div>
              <div class="text-[9px] text-slate-500">of ${active.requestedPowerKw} kW req</div>
            </div>

            <div class="bg-slate-900/80 p-3 rounded-xl border border-slate-800 text-center">
              <div class="text-[10px] text-slate-400 uppercase">Energy Meter</div>
              <div class="text-lg font-black text-emerald-400 mt-1">${active.energyConsumedKwh.toFixed(1)} <span class="text-xs">kWh</span></div>
              <div class="text-[9px] text-slate-500">Accumulated</div>
            </div>

            <div class="bg-slate-900/80 p-3 rounded-xl border border-slate-800 text-center">
              <div class="text-[10px] text-slate-400 uppercase">Accrued Cost</div>
              <div class="text-lg font-black text-amber-400 mt-1">₹${cost}</div>
              <div class="text-[9px] text-slate-500">@ ₹${active.pricePerKwh || 18}/kWh</div>
            </div>
          </div>

          <!-- Controls -->
          <div class="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            ${!isCharging ? `
              <button onclick="startCharging(${active.id})" class="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition shadow-lg shadow-emerald-500/25 flex-1 lg:flex-initial">
                <i class="fa-solid fa-play mr-1.5"></i> Start Charging
              </button>
              <button onclick="cancelSession(${active.id})" class="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-400 font-bold text-xs transition">
                Cancel
              </button>
            ` : `
              <button onclick="sendMeterPulse(${active.id}, 5.0)" class="px-3.5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs transition flex-1 lg:flex-initial" title="Simulates charger energy pulses (+5 kWh)">
                <i class="fa-solid fa-bolt-lightning mr-1.5"></i> Simulate +5 kWh
              </button>
              <button onclick="stopCharging(${active.id})" class="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs transition shadow-lg shadow-rose-500/20 flex-1 lg:flex-initial">
                <i class="fa-solid fa-stop mr-1.5"></i> Finish & Invoice
              </button>
            `}
          </div>
        </div>

        ${active.overloadStatus === "LOAD_SHED_REDUCED_POWER" ? `
          <div class="mt-4 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs flex items-center">
            <i class="fa-solid fa-triangle-exclamation mr-2"></i>
            <span><strong>Grid Load Balancing Active:</strong> High peak demand at this station! Power allocated was safely scaled to prevent local grid trip.</span>
          </div>
        ` : ''}
      </div>
    `;
  } else {
    activeHighlight.classList.add("hidden");
  }

  if (sessions.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-8 text-slate-400">You have no charging sessions yet. Book a station slot above!</td></tr>`;
    return;
  }

  tbody.innerHTML = sessions.map(s => {
    let badge = "bg-slate-800 text-slate-400";
    if (s.status === "CHARGING") badge = "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold";
    if (s.status === "RESERVED") badge = "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30";
    if (s.status === "COMPLETED") badge = "bg-slate-700 text-slate-300";
    if (s.status === "CANCELLED" || s.status.includes("REJECTED")) badge = "bg-rose-500/20 text-rose-400 border border-rose-500/30";

    return `
      <tr class="hover:bg-slate-900/50 transition">
        <td class="px-6 py-4 font-mono text-xs">#${s.id}</td>
        <td class="px-6 py-4 font-medium text-white">${s.stationName || 'Station #' + s.stationId}</td>
        <td class="px-6 py-4 text-xs font-mono">${s.vehicleNumber || 'EV-CAR'}</td>
        <td class="px-6 py-4 font-mono text-xs text-cyan-400">${s.allocatedPowerKw ? s.allocatedPowerKw.toFixed(1) : '0.0'} kW</td>
        <td class="px-6 py-4 font-mono text-xs text-emerald-400">${s.energyConsumedKwh.toFixed(1)} kWh</td>
        <td class="px-6 py-4">
          <span class="text-[11px] px-2 py-0.5 rounded font-mono ${badge}">${s.status}</span>
        </td>
        <td class="px-6 py-4 text-xs">
          ${s.status === "RESERVED" ? `
            <button onclick="startCharging(${s.id})" class="text-emerald-400 hover:underline font-bold mr-2">Start</button>
            <button onclick="cancelSession(${s.id})" class="text-slate-500 hover:text-rose-400">Cancel</button>
          ` : s.status === "CHARGING" ? `
            <button onclick="stopCharging(${s.id})" class="text-rose-400 hover:underline font-bold">Stop</button>
          ` : s.status === "COMPLETED" ? `
            <button onclick="viewSessionBill(${s.id})" class="text-cyan-400 hover:underline font-bold">View Bill</button>
          ` : '-'}
        </td>
      </tr>
    `;
  }).join("");
}

async function startCharging(sessionId) {
  try {
    const res = await fetch(`${API_BASE}/api/sessions/${sessionId}/start`, { method: "POST" });
    const data = await res.json();
    alert(data.message);
    loadUserSessions();
    loadGridStatus();
  } catch (err) {
    alert("Error starting charging: " + err.message);
  }
}

async function sendMeterPulse(sessionId, kwh) {
  try {
    const res = await fetch(`${API_BASE}/api/sessions/${sessionId}/meter?kwh=${kwh}`, { method: "POST" });
    const data = await res.json();
    loadUserSessions(false);
  } catch (err) {
    alert("Error updating telemetry: " + err.message);
  }
}

async function stopCharging(sessionId) {
  if (!confirm("Are you sure you want to finish charging? This will release grid power and generate your invoice.")) return;
  try {
    const res = await fetch(`${API_BASE}/api/sessions/${sessionId}/stop`, { method: "POST" });
    const data = await res.json();
    alert(data.message);
    loadUserSessions();
    loadUserBills();
    loadGridStatus();
    switchTab("billing");
  } catch (err) {
    alert("Error stopping session: " + err.message);
  }
}

async function cancelSession(sessionId) {
  if (!confirm("Cancel this reservation?")) return;
  try {
    const res = await fetch(`${API_BASE}/api/sessions/${sessionId}/cancel`, { method: "POST" });
    const data = await res.json();
    alert(data.message);
    loadUserSessions();
    loadStations();
  } catch (err) {
    alert("Error cancelling: " + err.message);
  }
}

// ==========================================
// 3. BILLING & INVOICES MODULE
// ==========================================

async function loadUserBills() {
  if (!state.user || !state.user.userId) return;

  const container = document.getElementById("billsContainer");
  container.innerHTML = `<div class="col-span-3 text-center py-12 text-slate-400 font-mono text-sm">
    <i class="fa-solid fa-spinner fa-spin text-emerald-400 text-xl mb-2 block"></i> Loading bills...
  </div>`;

  try {
    const res = await fetch(`${API_BASE}/api/bills/user/${state.user.userId}`);
    if (!res.ok) throw new Error("Failed to load bills");
    state.userBills = await res.json();
    renderBills(state.userBills);
  } catch (err) {
    container.innerHTML = `<div class="col-span-3 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
      Error loading invoices (${err.message})
    </div>`;
  }
}

function renderBills(bills) {
  const container = document.getElementById("billsContainer");
  if (!bills || bills.length === 0) {
    container.innerHTML = `<div class="col-span-3 text-center py-12 text-slate-400">
      No invoices generated yet. Invoices appear automatically upon finishing a charging session!
    </div>`;
    return;
  }

  container.innerHTML = bills.map(b => {
    const isPaid = b.paymentStatus === "PAID";
    const statusBadge = isPaid
      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
      : "bg-amber-500/20 text-amber-400 border border-amber-500/30";

    return `
      <div class="glass-card rounded-2xl p-6 transition duration-200 shadow-xl flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <span class="text-xs font-mono font-bold text-slate-300">${b.invoiceNumber}</span>
              <div class="text-[10px] text-slate-500 font-mono">Session #${b.sessionId}</div>
            </div>
            <span class="text-[11px] font-mono px-2 py-0.5 rounded-full font-bold uppercase ${statusBadge}">
              ${b.paymentStatus}
            </span>
          </div>

          <div class="mt-4">
            <h4 class="font-bold text-white text-sm">${b.stationName || 'VoltGrid Hub'}</h4>
            <div class="text-xs text-slate-400 font-mono mt-1">Billed To: ${b.userName || state.user.name}</div>
          </div>

          <div class="bg-slate-900/80 p-3 rounded-xl border border-slate-800/80 my-4 space-y-1.5 text-xs font-mono">
            <div class="flex justify-between text-slate-400">
              <span>Energy Consumed</span>
              <span class="text-slate-200 font-bold">${b.energyConsumedKwh.toFixed(1)} kWh</span>
            </div>
            <div class="flex justify-between text-slate-400">
              <span>Tariff Rate</span>
              <span class="text-slate-200">₹${b.ratePerKwh.toFixed(2)}/kWh</span>
            </div>
            <div class="flex justify-between text-slate-400">
              <span>Energy Base Cost</span>
              <span class="text-slate-200">₹${b.baseAmount.toFixed(2)}</span>
            </div>
            <div class="flex justify-between text-slate-400">
              <span>GST (5%)</span>
              <span class="text-slate-200">₹${b.taxAmount.toFixed(2)}</span>
            </div>
            <div class="flex justify-between text-white font-bold pt-2 border-t border-slate-800 text-sm">
              <span>Total Amount</span>
              <span class="text-emerald-400 font-black">₹${b.totalAmount.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div class="pt-2">
          ${!isPaid ? `
            <button onclick="payBill(${b.id})" class="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition shadow-lg shadow-emerald-500/20">
              <i class="fa-solid fa-credit-card mr-1.5"></i> Pay ₹${b.totalAmount.toFixed(2)} Now
            </button>
          ` : `
            <div class="text-center py-2 text-xs font-mono text-emerald-400 font-semibold bg-emerald-500/10 rounded-xl border border-emerald-500/20">
              <i class="fa-solid fa-check-double mr-1.5"></i> Settled via ${b.paymentMethod || 'UPI'}
            </div>
          `}
        </div>
      </div>
    `;
  }).join("");
}

async function payBill(billId) {
  try {
    const res = await fetch(`${API_BASE}/api/bills/${billId}/pay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentMethod: "UPI_SIMULATED" })
    });
    const data = await res.json();
    alert(data.message);
    loadUserBills();
    loadGridStatus();
  } catch (err) {
    alert("Payment error: " + err.message);
  }
}

function viewSessionBill(sessionId) {
  switchTab("billing");
}

// ==========================================
// 4. GRID LOAD BALANCING & ADMIN OPERATOR MODULE
// ==========================================

async function loadGridStatus() {
  try {
    // 1. Fetch grid load across all stations
    const gridRes = await fetch(`${API_BASE}/api/sessions/grid-load`);
    if (gridRes.ok) {
      state.gridLoads = await gridRes.json();
      renderGridMonitors(state.gridLoads);
    }

    // 2. Fetch platform billing analytics
    const statsRes = await fetch(`${API_BASE}/api/bills/stats`);
    if (statsRes.ok) {
      const stats = await statsRes.json();
      document.getElementById("statRevenue").textContent = `₹${stats.totalRevenuePaid.toFixed(2)}`;
      document.getElementById("statEnergy").textContent = `${stats.totalEnergyBilledKwh.toFixed(1)} kWh`;
    }
  } catch (err) {
    console.error("Grid monitor error:", err);
  }
}

function renderGridMonitors(loads) {
  const container = document.getElementById("gridMonitorsContainer");
  if (!loads || loads.length === 0) return;

  container.innerHTML = loads.map(load => {
    const station = state.stations.find(s => s.id === load.stationId) || { name: `Station Hub #${load.stationId}` };
    const pct = Math.min(100, Math.max(0, load.utilizationPercentage));

    let barColor = "bg-emerald-500";
    let statusText = "Optimal Electrical Load";
    let badgeBg = "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";

    if (pct >= 85) {
      barColor = "bg-rose-500";
      statusText = "CRITICAL PEAK / OVERLOAD ALERT";
      badgeBg = "bg-rose-500/20 text-rose-400 border-rose-500/30 font-bold animate-pulse";
    } else if (pct >= 60) {
      barColor = "bg-amber-500";
      statusText = "High Demand (Load Scaling Active)";
      badgeBg = "bg-amber-500/20 text-amber-400 border-amber-500/30";
    }

    return `
      <div class="glass-card rounded-2xl p-6 shadow-xl border border-slate-800">
        <div class="flex items-start justify-between">
          <div>
            <span class="text-[10px] font-mono px-2 py-0.5 rounded-full border ${badgeBg} uppercase">
              ${load.healthStatus || 'OPTIMAL'}
            </span>
            <h3 class="text-base font-bold text-white mt-1.5">${station.name}</h3>
            <span class="text-xs text-slate-400 font-mono">Transformer Node #${load.stationId}</span>
          </div>
          <div class="text-right font-mono">
            <div class="text-xl font-black text-white">${pct.toFixed(1)}%</div>
            <div class="text-[10px] text-slate-500">Grid Utilization</div>
          </div>
        </div>

        <!-- Power allocation visual bar -->
        <div class="mt-4">
          <div class="flex justify-between text-xs font-mono text-slate-400 mb-1.5">
            <span>Current Load: <strong class="text-cyan-400">${load.currentLoadKw.toFixed(1)} kW</strong></span>
            <span>Capacity Limit: <strong class="text-white">${load.maxCapacityKw.toFixed(1)} kW</strong></span>
          </div>
          <div class="w-full bg-slate-800 h-3.5 rounded-full overflow-hidden p-0.5 border border-slate-700/60">
            <div class="${barColor} h-full rounded-full transition-all duration-500" style="width: ${pct}%"></div>
          </div>
          <div class="flex justify-between text-[11px] font-mono text-slate-500 mt-1.5">
            <span>Remaining Safe Headroom:</span>
            <span class="text-emerald-400 font-bold">${load.remainingCapacityKw.toFixed(1)} kW Available</span>
          </div>
        </div>

        <div class="mt-4 pt-3 border-t border-slate-800/80 text-xs text-slate-400 flex items-center justify-between">
          <span class="flex items-center">
            <i class="fa-solid fa-microchip text-emerald-400 mr-1.5"></i> ${statusText}
          </span>
          <button onclick="testOverloadScenario(${load.stationId})" class="text-[11px] font-mono text-cyan-400 hover:underline">
            Test Overload Protection &rarr;
          </button>
        </div>
      </div>
    `;
  }).join("");
}

// Interactive Load Balancer Test: tests overload rejection when capacity is exceeded
async function testOverloadScenario(stationId) {
  const requestedPower = 180.0; // High kW demand to test grid limiter
  if (!confirm(`Demonstrate Grid Load Balancer Overload Protection for Station #${stationId}?\nThis sends a high ${requestedPower} kW charging request to demonstrate overload mitigation.`)) return;

  try {
    const bookRes = await fetch(`${API_BASE}/api/sessions/book`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: state.user.userId,
        userName: state.user.name,
        stationId: stationId,
        vehicleType: "COMMERCIAL_BUS",
        vehicleNumber: "AP 09 BUS 9999",
        requestedPowerKw: requestedPower
      })
    });
    const bookData = await bookRes.json();
    if (!bookData.success) {
      alert("Booking prevented: " + bookData.message);
      return;
    }

    // Attempt start
    const startRes = await fetch(`${API_BASE}/api/sessions/${bookData.session.id}/start`, { method: "POST" });
    const startData = await startRes.json();
    alert(`[GRID LOAD BALANCER EVALUATION RESULT]:\n${startData.message}`);

    loadUserSessions();
    loadGridStatus();
  } catch (err) {
    alert("Test execution error: " + err.message);
  }
}

// ==========================================
// 5. BOOKING MODAL & SUBMISSION
// ==========================================

function openBookingModal(stationId) {
  const station = state.stations.find(s => s.id === stationId);
  if (!station) return;

  document.getElementById("bookStationId").value = station.id;
  document.getElementById("bookingStationSummary").innerHTML = `
    <div class="flex justify-between items-start font-mono">
      <div>
        <div class="font-bold text-white text-sm">${station.name}</div>
        <div class="text-xs text-slate-400">${station.location} · Available Slots: ${station.availableSlots}</div>
      </div>
      <div class="text-right">
        <div class="text-emerald-400 font-bold">₹${station.pricePerKwh.toFixed(2)}/kWh</div>
        <div class="text-[10px] text-amber-400">Max Grid: ${station.maxPowerCapacityKw} kW</div>
      </div>
    </div>
  `;

  document.getElementById("bookingAlert").classList.add("hidden");
  openModal("bookingModal");
}

function updateDefaultPowerDemand() {
  const type = document.getElementById("bookVehicleType").value;
  const powerInput = document.getElementById("bookRequestedPower");
  if (type === "TWO_WHEELER") powerInput.value = "7.4";
  else if (type === "COMMERCIAL_BUS") powerInput.value = "120.0";
  else powerInput.value = "50.0";
}

async function handleBookingSubmit(e) {
  e.preventDefault();
  const alertBox = document.getElementById("bookingAlert");
  alertBox.classList.add("hidden");

  const stationId = parseInt(document.getElementById("bookStationId").value);
  const vehicleType = document.getElementById("bookVehicleType").value;
  const vehicleNumber = document.getElementById("bookVehicleNumber").value;
  const requestedPowerKw = parseFloat(document.getElementById("bookRequestedPower").value);

  try {
    const res = await fetch(`${API_BASE}/api/sessions/book`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: state.user.userId,
        userName: state.user.name,
        stationId: stationId,
        vehicleType: vehicleType,
        vehicleNumber: vehicleNumber,
        requestedPowerKw: requestedPowerKw
      })
    });

    const data = await res.json();
    if (data.success) {
      closeModal("bookingModal");
      alert("✅ Slot Booked Successfully! Proceed to 'My Sessions' tab to start simulated charging.");
      loadStations();
      loadUserSessions();
      switchTab("sessions");
    } else {
      alertBox.textContent = data.message;
      alertBox.className = "p-3 rounded-lg text-xs font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30";
      alertBox.classList.remove("hidden");
    }
  } catch (err) {
    alertBox.textContent = "Gateway error: " + err.message;
    alertBox.className = "p-3 rounded-lg text-xs font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30";
    alertBox.classList.remove("hidden");
  }
}

// ==========================================
// 6. ADD STATION (ADMIN)
// ==========================================

function openAddStationModal() {
  openModal("addStationModal");
}

async function handleAddStationSubmit(e) {
  e.preventDefault();

  const station = {
    name: document.getElementById("newStationName").value,
    location: document.getElementById("newStationLocation").value,
    address: document.getElementById("newStationAddress").value,
    chargerType: document.getElementById("newStationChargerType").value,
    totalSlots: parseInt(document.getElementById("newStationSlots").value),
    availableSlots: parseInt(document.getElementById("newStationSlots").value),
    pricePerKwh: parseFloat(document.getElementById("newStationPrice").value),
    maxPowerCapacityKw: parseFloat(document.getElementById("newStationCapacity").value),
    status: "ACTIVE",
    operationalHours: "24/7"
  };

  try {
    const res = await fetch(`${API_BASE}/api/stations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(station)
    });

    if (res.ok) {
      closeModal("addStationModal");
      alert("✅ New charging station created successfully!");
      loadStations();
      loadGridStatus();
    } else {
      alert("Failed to create station.");
    }
  } catch (err) {
    alert("Error: " + err.message);
  }
}

// ==========================================
// 7. AUTHENTICATION & PROFILE
// ==========================================

function updateUserUI() {
  const userInfo = document.getElementById("userInfo");
  const loginBtn = document.getElementById("loginBtn");
  const nameLabel = document.getElementById("userDisplayName");
  const roleBadge = document.getElementById("userRoleBadge");

  if (state.user && state.user.userId) {
    userInfo.classList.remove("hidden");
    userInfo.classList.add("flex");
    loginBtn.classList.add("hidden");
    nameLabel.textContent = state.user.name;
    roleBadge.textContent = state.user.role.replace("ROLE_", "");

    if (state.user.role === "ROLE_ADMIN") {
      roleBadge.className = "text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 inline-block font-bold";
    } else {
      roleBadge.className = "text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 inline-block font-bold";
    }
  } else {
    userInfo.classList.add("hidden");
    loginBtn.classList.remove("hidden");
  }
}

function openLoginModal() {
  openModal("loginModal");
}

function fillAuthCredentials(email, password) {
  document.getElementById("authEmail").value = email;
  document.getElementById("authPassword").value = password;
}

function toggleAuthMode() {
  state.isRegisterMode = !state.isRegisterMode;
  const title = document.getElementById("authModalTitle");
  const submitBtn = document.getElementById("authSubmitBtn");
  const toggleBtn = document.getElementById("authToggleBtn");
  const togglePrompt = document.getElementById("authTogglePrompt");
  const nameGroup = document.getElementById("registerNameGroup");
  const roleGroup = document.getElementById("registerRoleGroup");

  if (state.isRegisterMode) {
    title.textContent = "Create VoltGrid Account";
    submitBtn.textContent = "Register";
    toggleBtn.textContent = "Sign In instead";
    togglePrompt.textContent = "Already have an account?";
    nameGroup.classList.remove("hidden");
    roleGroup.classList.remove("hidden");
  } else {
    title.textContent = "Sign In to VoltGrid";
    submitBtn.textContent = "Sign In";
    toggleBtn.textContent = "Register now";
    togglePrompt.textContent = "Don't have an account?";
    nameGroup.classList.add("hidden");
    roleGroup.classList.add("hidden");
  }
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  const alertBox = document.getElementById("authAlert");
  alertBox.classList.add("hidden");

  const email = document.getElementById("authEmail").value;
  const password = document.getElementById("authPassword").value;

  if (state.isRegisterMode) {
    const name = document.getElementById("authName").value;
    const role = document.getElementById("authRole").value;

    try {
      const res = await fetch(`${API_BASE}/api/users/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role })
      });
      const data = await res.json();
      if (data.success) {
        state.user = { userId: data.userId, name: data.name, email: data.email, role: data.role, token: data.token };
        localStorage.setItem("voltgrid_user", JSON.stringify(state.user));
        updateUserUI();
        closeModal("loginModal");
        alert("Account registered successfully!");
      } else {
        alertBox.textContent = data.message;
        alertBox.className = "p-3 rounded-lg text-xs font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30";
        alertBox.classList.remove("hidden");
      }
    } catch (err) {
      alertBox.textContent = "Auth service error: " + err.message;
      alertBox.classList.remove("hidden");
    }
  } else {
    try {
      const res = await fetch(`${API_BASE}/api/users/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (data.success) {
        state.user = { userId: data.userId, name: data.name, email: data.email, role: data.role, token: data.token };
        localStorage.setItem("voltgrid_user", JSON.stringify(state.user));
        updateUserUI();
        closeModal("loginModal");
        loadUserSessions();
        loadUserBills();
      } else {
        alertBox.textContent = data.message;
        alertBox.className = "p-3 rounded-lg text-xs font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30";
        alertBox.classList.remove("hidden");
      }
    } catch (err) {
      alertBox.textContent = "Login error: " + err.message;
      alertBox.classList.remove("hidden");
    }
  }
}

function logout() {
  localStorage.removeItem("voltgrid_user");
  state.user = null;
  updateUserUI();
  state.userSessions = [];
  state.userBills = [];
  renderSessions([]);
  renderBills([]);
}

// Modal Utility Functions
function openModal(id) {
  document.getElementById(id).classList.remove("hidden");
}

function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
}
