const API_URL = "http://127.0.0.1:8000/predict";
// const API_URL = "https://mental-health-predictor-2.netlify.app/"
const $ = (id) => document.getElementById(id);
const form = $("form");

// Fill the dropdowns
document.querySelectorAll("select[data-options]").forEach((select) => {
  select.add(new Option("Select", ""));
  select.dataset.options.split(",").forEach((text) => select.add(new Option(text)));
});

// Show slider values
document.querySelectorAll('input[type="range"]').forEach((slider) => {
  const output = slider.closest("label").querySelector("output");
  const update = () => (output.textContent = `${slider.value} h`);
  slider.addEventListener("input", update);
  update();
});

function showResult(score, title, message, color = "#8f87ff") {
  $("title").textContent = title;
  $("message").textContent = message;
  $("ring").style.setProperty("--color", color);
  animateScore(score);
}

// Count up the number and fill the ring together
function animateScore(target) {
  if (target === null) {
    $("score").textContent = "–";
    $("ring").style.setProperty("--value", 0);
    return;
  }
  const start = performance.now();
  function frame(now) {
    const t = Math.max(0, Math.min((now - start) / 1200, 1));
    const value = target * (1 - Math.pow(1 - t, 3));
    $("score").textContent = value.toFixed(2);
    $("ring").style.setProperty("--value", value);
    if (t < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const data = Object.fromEntries(new FormData(form));
  ["age", "daily_unlocks", "avg_daily_usage_hours", "study_hours",
   "physical_activity_hours", "sleep_hours_per_night"]
    .forEach((key) => (data[key] = Number(data[key])));

  const card = $("card");
  card.className = "loading";
  $("btn").disabled = true;
  showResult(null, "Calculating…", "Sending your answers to the model.");

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error(`The server returned error ${response.status}. Check your inputs and the terminal.`);

    const score = (await response.json()).predicted_mental_health_score;
    if (score >= 7) celebrate();
    if (score >= 7) showResult(score, "Looking good", "Your routine points to a healthy score. Keep it up.", "#5fd6a4");
    else if (score >= 5) showResult(score, "Room to recharge", "Small changes to sleep, movement or screen time may help.", "#f7c35f");
    else showResult(score, "Take care of yourself", "Consider talking to someone you trust or a counsellor.", "#ff9c8a");
  } catch (error) {
    const message = error instanceof TypeError
      ? "Cannot reach the API. Start it with: uvicorn main:app --reload"
      : error.message;
    showResult(null, "Prediction failed", message);
  } finally {
    card.className = "done";
    $("btn").disabled = false;
    if (window.innerWidth <= 800) card.scrollIntoView({ behavior: "smooth" });
  }
});

// Confetti when the score is 7 or higher
function celebrate() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colors = ["#5146c9", "#c2497a", "#f7c35f", "#5fd6a4"];
  for (let i = 0; i < 80; i++) {
    const piece = document.createElement("i");
    piece.className = "confetti";
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.8}s`;
    document.body.append(piece);
    setTimeout(() => piece.remove(), 3600);
  }
}
