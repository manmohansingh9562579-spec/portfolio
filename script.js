// Theme and motion controls
const root = document.documentElement;
const themeButton = document.getElementById("theme");
const themeLabel = document.getElementById("theme-label");
const motionButton = document.getElementById("motion");
const motionLabel = document.getElementById("motion-label");
const themeKey = "portfolio-v4-theme";
const motionKey = "portfolio-v4-motion";

function setTheme(theme, save = false) {
  root.dataset.theme = theme;
  const dark = theme === "night";
  themeLabel.textContent = dark ? "Light" : "Dark";
  themeButton.setAttribute("aria-pressed", String(dark));
  themeButton.setAttribute("aria-label", "Switch to " + (dark ? "light" : "dark") + " theme");
  if (save) {
    try { localStorage.setItem(themeKey, theme); } catch (error) {}
  }
}
let savedTheme = "";
try { savedTheme = localStorage.getItem(themeKey) || ""; } catch (error) {}
setTheme(savedTheme === "night" ? "night" : "day");
themeButton.addEventListener("click", () => setTheme(root.dataset.theme === "night" ? "day" : "night", true));

const prefersReducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
let savedMotion = "";
try { savedMotion = localStorage.getItem(motionKey) || ""; } catch (error) {}
let motionPaused = savedMotion ? savedMotion === "off" : prefersReducedMotion;
function setMotionPaused(paused, save = false) {
  motionPaused = paused;
  document.body.classList.toggle("motion-paused", paused);
  root.classList.toggle("motion-enabled", !paused);
  motionButton.setAttribute("aria-pressed", String(paused));
  motionButton.setAttribute("aria-label", paused ? "Turn motion on" : "Pause motion");
  motionLabel.textContent = paused ? "Motion off" : "Motion on";
  window.portfolioMotionPaused = paused;
  if (save) {
    try { localStorage.setItem(motionKey, paused ? "off" : "on"); } catch (error) {}
  }
  window.dispatchEvent(new CustomEvent("portfolio-motion-change", { detail: { paused } }));
}
setMotionPaused(motionPaused);
motionButton.addEventListener("click", () => setMotionPaused(!motionPaused, true));

// Split the hero message so each letter can arrive from a different direction.
let charIndex = 0;
document.querySelectorAll("[data-split]").forEach((line) => {
  const text = line.dataset.split || line.textContent || "";
  line.textContent = "";
  [...text].forEach((character, index) => {
    const letter = document.createElement("span");
    letter.className = character === " " ? "letter letter-space" : "letter";
    letter.setAttribute("aria-hidden", "true");
    letter.textContent = character === " " ? "\u00a0" : character;
    const x = ((index * 31) % 90) - 45;
    const y = ((index * 19) % 68) - 34;
    const rotate = ((index * 13) % 24) - 12;
    letter.style.setProperty("--from-x", x + "px");
    letter.style.setProperty("--from-y", y + "px");
    letter.style.setProperty("--from-r", rotate + "deg");
    letter.style.setProperty("--char-delay", (charIndex * 17 + 120) + "ms");
    charIndex += 1;
    line.appendChild(letter);
  });
});

// Compact mobile navigation
const menu = document.getElementById("menu");
const nav = document.getElementById("nav");
function closeMenu() {
  nav.classList.remove("open");
  menu.setAttribute("aria-expanded", "false");
  menu.setAttribute("aria-label", "Open navigation");
}
menu.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
});
nav.addEventListener("click", (event) => {
  if (event.target.closest("a")) closeMenu();
});
addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
});

// Scroll progress and section highlighting
const progress = document.getElementById("progress");
let scrollQueued = false;
addEventListener("scroll", () => {
  if (scrollQueued) return;
  scrollQueued = true;
  requestAnimationFrame(() => {
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = "scaleX(" + (max > 0 ? scrollY / max : 0) + ")";
    scrollQueued = false;
  });
}, { passive: true });
const navLinks = [...nav.querySelectorAll("a")];
const observedSections = navLinks.map((link) => document.querySelector(link.getAttribute("href"))).filter(Boolean);
if ("IntersectionObserver" in window) {
  const activeObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => {
        const active = link.hash === "#" + entry.target.id;
        link.classList.toggle("active", active);
        if (active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    });
  }, { rootMargin: "-27% 0px -64% 0px" });
  observedSections.forEach((section) => activeObserver.observe(section));
}

// Scroll reveals stay visible for visitors who prefer reduced motion.
if (!motionPaused && "IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("in");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((item) => revealObserver.observe(item));
} else {
  document.querySelectorAll(".reveal").forEach((item) => item.classList.add("in"));
}

// Gentle mouse tilt on project cards; disabled when motion is paused.
if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
  document.querySelectorAll(".project-card").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      if (motionPaused) return;
      const box = card.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      card.style.transform = "perspective(1400px) rotateY(" + (x * 1.6).toFixed(2) + "deg) rotateX(" + (-y * 1.3).toFixed(2) + "deg) translateY(-4px)";
    });
    card.addEventListener("pointerleave", () => { card.style.transform = ""; });
  });
}

// Contact form: Web3Forms with a mailto fallback.
const form = document.getElementById("form");
const status = document.getElementById("status");
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  status.className = "";
  if (!form.checkValidity()) {
    status.textContent = "Please add your name, a valid email and a message.";
    status.className = "err";
    form.reportValidity();
    return;
  }
  status.textContent = "Sending…";
  try {
    const response = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.success !== true) throw new Error("Message could not be sent");
    form.reset();
    status.textContent = "Message sent. I’ll reply by email.";
    status.className = "ok";
  } catch (error) {
    const values = new FormData(form);
    const body = encodeURIComponent(String(values.get("message") || "") + "\n\nFrom: " + String(values.get("name") || "") + " (" + String(values.get("email") || "") + ")");
    status.innerHTML = 'Could not send right now. <a href="mailto:manmohansingh9562579@gmail.com?subject=Portfolio%20message&body=' + body + '">Send it with your email app instead</a>';
    status.className = "err";
  }
});
document.getElementById("year").textContent = new Date().getFullYear();
