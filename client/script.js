const getGymsBtn = document.getElementById("getGymsBtn");
const loading = document.getElementById("loading");

const prevPageBtn = document.getElementById("prevPage");
const nextPageBtn = document.getElementById("nextPage");
const pageInfo = document.getElementById("pageInfo");
const gymSource = document.getElementById("gymSource");
const groupCredentials = document.getElementById("groupCredentials");

let allGyms = [];
let currentPage = 1;
let shownMode = "all"; // mode of the gyms currently in the table
const gymsPerPage = 100;

const API_BASE = "/api/gyms";

gymSource.addEventListener("change", () => {
  groupCredentials.classList.toggle("hidden", gymSource.value !== "group");
});

// ---- Handle chips ----
const handlesInput = document.getElementById("handles");
const handlesBox = document.getElementById("handlesBox");
const handleChips = document.getElementById("handleChips");
const platesLeft = document.getElementById("platesLeft");
const platesRight = document.getElementById("platesRight");
const barCaption = document.getElementById("barCaption");
const maxPlates = 5; // what fits on each side of the bar
let handles = [];
let loadedHandles = []; // handles on the bar at the last render
let reps = 0;

const modeInputs = [...document.querySelectorAll('input[name="mode"]')];
let modeChosen = false;
modeInputs.forEach((input) =>
  input.addEventListener("change", () => (modeChosen = true))
);
const pickedValue = (name) =>
  document.querySelector(`input[name="${name}"]:checked`).value;

function renderBarbell() {
  const overflow = handles.length > maxPlates;
  const shown = handles.slice(0, overflow ? maxPlates - 1 : maxPlates);
  const labels = overflow
    ? [...shown, `+${handles.length - shown.length}`]
    : shown;

  for (const side of [platesLeft, platesRight]) {
    side.replaceChildren(
      ...labels.map((label, i) => {
        const plate = document.createElement("div");
        plate.className = `plate plate-${i}`;
        if (!loadedHandles.includes(label)) plate.classList.add("new");
        plate.style.height = `${9 - i * 0.9}rem`;
        const text = document.createElement("span");
        text.textContent = label;
        plate.append(text);
        return plate;
      })
    );
  }
  loadedHandles = labels;

  renderCaption();
}

function renderCaption() {
  const n = handles.length;
  const load = n
    ? `${n} ${n === 1 ? "handle" : "handles"} on the bar`
    : "The bar is empty";
  const lifts = reps
    ? `${reps} ${reps === 1 ? "rep" : "reps"}`
    : "drag it or click to lift";
  barCaption.textContent = `${load}, ${lifts}`;
}

function renderHandles() {
  handleChips.replaceChildren(
    ...handles.map((handle, i) => {
      const chip = document.createElement("li");
      chip.className =
        "flex items-center gap-2 pl-2 pr-1 py-1 rounded-md bg-gray-700 text-white";
      const swatch = document.createElement("span");
      swatch.className = `swatch plate-${Math.min(i, maxPlates - 1)}`;
      chip.append(swatch, handle);

      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "×";
      remove.setAttribute("aria-label", `Remove ${handle}`);
      remove.className =
        "w-6 h-6 leading-none rounded text-gray-300 hover:bg-gray-600 hover:text-white";
      remove.addEventListener("click", () => {
        handles = handles.filter((h) => h !== handle);
        renderHandles();
        handlesInput.focus();
      });
      chip.append(remove);
      return chip;
    })
  );
  handlesInput.placeholder = handles.length
    ? "Add another handle"
    : "Type a handle and press Enter";
  renderBarbell();
}

// Turns whatever is typed into chips; a pasted list gives one chip per handle
function addTypedHandles() {
  for (const handle of handlesInput.value.split(/[\s,]+/).filter(Boolean)) {
    const exists = handles.some(
      (h) => h.toLowerCase() === handle.toLowerCase()
    );
    if (!exists) handles.push(handle);
  }
  handlesInput.value = "";
  // Handles do nothing in "All Gyms", so move on unless a mode was picked
  if (handles.length && !modeChosen) {
    modeInputs.find((input) => input.value === "team").checked = true;
  }
  renderHandles();
}

handlesInput.addEventListener("keydown", (event) => {
  if (event.isComposing) return;
  if (event.key === "Enter") {
    event.preventDefault();
    addTypedHandles();
  } else if (event.key === "Backspace" && !handlesInput.value) {
    handles.pop();
    renderHandles();
  }
});

// A comma or space also finishes a handle (covers phone keyboards and paste)
handlesInput.addEventListener("input", () => {
  if (/[\s,]/.test(handlesInput.value)) addTypedHandles();
});

handlesBox.addEventListener("click", (event) => {
  if (event.target === handlesBox) handlesInput.focus();
});

function difficultyBadge(difficulty) {
  const badge = document.createElement("span");
  badge.className = "inline-flex items-center gap-3 font-semibold";
  const level = Number(difficulty);
  if (!level) {
    badge.className = "text-gray-400";
    badge.textContent = "Not rated";
    return badge;
  }
  const weights = document.createElement("span");
  weights.className = "weights";
  weights.setAttribute("aria-hidden", "true");
  for (let i = level; i > 0; i--) {
    const weight = document.createElement("i");
    weight.style.height = `${6 + i * 4}px`;
    weights.append(weight);
  }
  badge.append(weights, String(level));
  return badge;
}

function renderGyms(gyms) {
  const tbody = document.querySelector("#gymsTable tbody");
  tbody.innerHTML = "";
  document.getElementById("gymsTable").dataset.mode = shownMode;

  if (gyms.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 4;
    cell.textContent = "No gyms found.";
    cell.classList.add("px-4", "py-2", "text-center", "text-gray-400");
    row.appendChild(cell);
    tbody.appendChild(row);
    return;
  }

  gyms.forEach((gym) => {
    const row = document.createElement("tr");
    row.classList.add("hover:bg-gray-800");

    // Contest name + link
    const nameCell = document.createElement("td");
    if (gym.contestLink) {
      const link = document.createElement("a");
      link.href = gym.contestLink;
      link.target = "_blank";
      link.textContent = gym.contestName || gym.name || `Gym ${gym.id}`;
      link.classList.add(
        "text-blue-400",
        "hover:text-blue-300",
        "cursor-pointer"
      );
      nameCell.appendChild(link);
    } else {
      nameCell.textContent = gym.contestName || gym.name || `Gym ${gym.id}`;
    }
    nameCell.classList.add("px-4", "py-2");
    row.appendChild(nameCell);

    // Team
    const teamCell = document.createElement("td");
    teamCell.textContent = gym.teamName || "-";
    teamCell.classList.add(
      "px-4",
      "py-2",
      "text-white",
      "checked-only",
      "team-only"
    );
    row.appendChild(teamCell);

    // Difficulty
    const diffCell = document.createElement("td");
    diffCell.append(difficultyBadge(gym.difficulty));
    diffCell.classList.add("px-4", "py-2", "text-gray-200", "whitespace-nowrap");
    row.appendChild(diffCell);

    // Status
    const statusCell = document.createElement("td");
    if (gym.teamName) {
      statusCell.textContent = "Solved";
      statusCell.classList.add("text-green-400");
    } else {
      statusCell.textContent = "Unsolved";
      statusCell.classList.add("text-red-400");
    }
    statusCell.classList.add("px-4", "py-2", "font-semibold", "checked-only");
    row.appendChild(statusCell);

    tbody.appendChild(row);
  });
}

const randomGymBtn = document.getElementById("randomGymBtn");
const randomPick = document.getElementById("randomPick");
const randomName = document.getElementById("randomName");
const randomLevel = document.getElementById("randomLevel");
const randomLink = document.getElementById("randomLink");
let shuffle;

function showResults() {
  clearInterval(shuffle);
  randomPick.classList.add("hidden");
  const n = allGyms.length;
  const label = { all: "", team: " solved together", unsolved: " still unsolved" };
  document.getElementById("resultCount").textContent =
    `${n.toLocaleString("en")} ${n === 1 ? "gym" : "gyms"}${label[shownMode]}`;
  currentPage = 1;
  showPage(currentPage);
}

// Random Gym button event
randomGymBtn.addEventListener("click", () => {
  if (allGyms.length === 0) {
    return showWarning("No gyms available. Fetch gyms first!");
  }

  const pick = () => allGyms[Math.floor(Math.random() * allGyms.length)];
  const winner = pick();
  const stillness = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let flips = stillness ? 0 : 10;

  randomPick.classList.remove("hidden");
  clearInterval(shuffle);
  // Flick through a few names, then land on the winner
  const step = () => {
    const gym = flips > 0 ? pick() : winner;
    randomName.textContent = gym.contestName || gym.name || `Gym ${gym.id}`;
    randomLevel.replaceChildren(difficultyBadge(gym.difficulty));
    randomLink.href = winner.contestLink;
    if (flips-- <= 0) clearInterval(shuffle);
  };
  shuffle = setInterval(step, 70);
  step();
});

// Pagination
function showPage(page) {
  const start = (page - 1) * gymsPerPage;
  const end = start + gymsPerPage;
  const pageGyms = allGyms.slice(start, end);

  renderGyms(pageGyms);

  pageInfo.textContent = `Page ${page} of ${Math.max(
    1,
    Math.ceil(allGyms.length / gymsPerPage)
  )}`;
  prevPageBtn.disabled = page === 1;
  nextPageBtn.disabled = end >= allGyms.length;
}

async function fetchGyms() {
  const headers = {};

  addTypedHandles(); // include a name typed without pressing Enter

  let difficulty = pickedValue("difficulty");
  const mode = pickedValue("mode");

  if (gymSource.value === "group") {
    const groupCode = document.getElementById("groupCode").value.trim();
    const apiKey = document.getElementById("apiKey").value.trim();
    const apiSecret = document.getElementById("apiSecret").value.trim();

    if (!groupCode || !apiKey || !apiSecret) {
      return showWarning(
        "Enter the group code, Codeforces API key, and API secret."
      );
    }

    headers["X-CF-Group-Code"] = groupCode;
    headers["X-CF-API-Key"] = apiKey;
    headers["X-CF-API-Secret"] = apiSecret;
  }

  if (!mode) {
    return showWarning("Please select a mode before searching.");
  }

  if (mode !== "all") {
    if (handles.length === 0) {
      return showWarning("Please enter at least one handle.");
    }
    if (difficulty === "") {
      return showWarning("Please select a difficulty level.");
    }
  }

  try {
    loading.classList.remove("hidden");

    let query = "";

    // Handles first
    if (handles.length > 0) {
      query += `?handles=${handles
        .map((h) => encodeURIComponent(h))
        .join("&handles=")}`;
    }

    // Difficulty next
    if (difficulty !== "") {
      const diffValue = difficulty === "all" ? 0 : difficulty;
      query += `${query ? "&" : "?"}difficulty=${encodeURIComponent(
        diffValue
      )}`;
    }

    let endpoint = API_BASE;
    if (mode === "team") endpoint = `${API_BASE}/virtual${query}`;
    else if (mode === "unsolved") endpoint = `${API_BASE}/unsolved${query}`;
    else if (mode === "all") {
      endpoint =
        (difficulty === "" || difficulty == "all")
          ? API_BASE
          : `${API_BASE}${query}`;
    }

    const res = await fetch(endpoint, { headers });
    if (!res.ok) {
      const error = await res.json().catch(() => null);
      throw new Error(error?.error || "Bad response from server");
    }

    const gymsObj = await res.json();
    allGyms = Object.values(gymsObj).reverse(); // Reverse to show newest first
    shownMode = mode;

    showResults();
  } catch (err) {
    console.error(err);
    showWarning(err.message || "Request failed.");
  } finally {
    loading.classList.add("hidden");
  }
}

// Events
getGymsBtn.addEventListener("click", fetchGyms);

prevPageBtn.addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage--;
    showPage(currentPage);
  }
});

nextPageBtn.addEventListener("click", () => {
  if (currentPage < Math.ceil(allGyms.length / gymsPerPage)) {
    currentPage++;
    showPage(currentPage);
  }
});

window.addEventListener("DOMContentLoaded", async () => {
  try {
    // Show loading spinner immediately
    loading.classList.remove("hidden");

    const res = await fetch(API_BASE);
    if (!res.ok) throw new Error("Failed to fetch gyms");

    const data = await res.json();
    allGyms = Object.values(data).reverse(); // Newest first
    showResults();
  } catch (err) {
    console.error("Failed to load gyms && Check the errors again :", err);
    showWarning("Failed to load gyms on page load.");
  } finally {
    // Hide loading spinner once done
    loading.classList.add("hidden");
  }
});

function showWarning(message) {
  const warnBox = document.getElementById("warningBox");
  warnBox.textContent = message;
  warnBox.classList.remove("hidden");

  setTimeout(() => {
    warnBox.classList.add("hidden");
  }, 3000);
}

// ---- Playable barbell ----
// The bar hangs on a spring: dragging pulls it, letting go swings it back.
{
  const bar = document.getElementById("barbell");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const repHeight = 35; // px the bar must rise to count as a rep

  const pos = { x: 0, y: 0, tilt: 0 };
  const speed = { x: 0, y: 0, tilt: 0 };
  const goal = { x: 0, y: 0, tilt: 0 };
  let grab = null; // where the pointer took hold
  let frame = 0;
  let lastTime = 0;
  let raised = false;

  const load = () => Math.min(handles.length, maxPlates);
  // Pulling gets harder the further the bar is from its rest
  const stretch = (d, limit) => (d * limit) / (Math.abs(d) + limit);

  function draw() {
    bar.style.transform = `translate(${pos.x}px, ${pos.y}px) rotate(${pos.tilt}deg)`;
    if (pos.y < -repHeight) raised = true;
    else if (raised && pos.y > -8) {
      raised = false;
      reps++;
      renderCaption();
    }
  }

  function tick(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.032);
    lastTime = now;
    // More plates: slower to follow, longer to settle
    const stiffness = (grab ? 420 : 190) - load() * (grab ? 45 : 18);
    const damping = grab ? 26 : 9 - load() * 0.5;

    let moving = Boolean(grab);
    for (const k of ["x", "y", "tilt"]) {
      speed[k] += ((goal[k] - pos[k]) * stiffness - speed[k] * damping) * dt;
      pos[k] += speed[k] * dt;
      if (Math.abs(speed[k]) > 2 || Math.abs(goal[k] - pos[k]) > 0.2) {
        moving = true;
      }
    }
    if (!moving) Object.assign(pos, goal);
    draw();
    frame = moving ? requestAnimationFrame(tick) : 0;
  }

  function wake() {
    if (frame) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function lift() {
    if (calm.matches) {
      reps++;
      return renderCaption();
    }
    speed.y -= 1150 - load() * 60;
    speed.tilt += (Math.random() - 0.5) * 90;
    wake();
  }

  bar.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    const box = bar.getBoundingClientRect();
    grab = {
      x: event.clientX,
      y: event.clientY,
      // -1 at the left end, 1 at the right end
      side: ((event.clientX - box.left) / box.width) * 2 - 1,
      moved: false,
    };
    bar.setPointerCapture(event.pointerId);
    bar.classList.add("held");
  });

  bar.addEventListener("pointermove", (event) => {
    if (!grab) return;
    const dx = event.clientX - grab.x;
    const dy = event.clientY - grab.y;
    if (Math.hypot(dx, dy) > 5) grab.moved = true;
    if (!grab.moved) return;
    goal.x = stretch(dx, 160);
    goal.y = stretch(dy, 160);
    // The end you hold leads, the other end lags behind
    goal.tilt = stretch(dy * grab.side * 0.25, 28);
    if (calm.matches) {
      Object.assign(pos, goal);
      draw();
    } else wake();
  });

  function release(event) {
    if (!grab) return;
    const tapped = !grab.moved && event.type === "pointerup";
    grab = null;
    bar.classList.remove("held");
    Object.assign(goal, { x: 0, y: 0, tilt: 0 });
    if (tapped) lift();
    else if (calm.matches) {
      Object.assign(pos, goal);
      draw();
    } else wake();
  }
  bar.addEventListener("pointerup", release);
  bar.addEventListener("pointercancel", release);

  bar.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (!event.repeat) lift();
  });
}

renderHandles();
