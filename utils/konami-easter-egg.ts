/**
 * Konami code easter egg 🎉
 *
 * Drop this file into your project, then call initKonamiEasterEgg()
 * once when your app boots (e.g. in main.ts / App.tsx / index.js).
 *
 * Sequence: ↑ ↑ ↓ ↓ ← → ← → B A
 *
 * No dependencies. Works in any JS/TS web app (framework-agnostic).
 */

const KONAMI_SEQUENCE = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
] as const;

// Customize this list to fit your team's inside jokes
const MESSAGES = [
  "Konami code detected. Ship it. 🚀",
  "You found the secret. High five! ✋",
  "Achievement unlocked: nostalgia.",
  "Cheat mode: infinite coffee ☕",
];

let matchIndex = 0;

export function initKonamiEasterEgg(onTrigger?: () => void): void {
  window.addEventListener("keydown", (e: KeyboardEvent) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const expected = KONAMI_SEQUENCE[matchIndex];

    if (key === expected) {
      matchIndex++;
      if (matchIndex === KONAMI_SEQUENCE.length) {
        matchIndex = 0;
        triggerEasterEgg();
        onTrigger?.();
      }
    } else {
      // Allow restarting mid-sequence if the "wrong" key is actually the first key again
      matchIndex = key === KONAMI_SEQUENCE[0] ? 1 : 0;
    }
  });
}

function triggerEasterEgg(): void {
  const message = MESSAGES[Math.floor(Math.random() * MESSAGES.length)];
  console.log(
    "%c" + message,
    "font-size:16px; font-weight:bold; color:#7F77DD;"
  );
  showToast(message);
  launchConfetti();
}

function showToast(message: string): void {
  const toast = document.createElement("div");
  toast.textContent = message;
  Object.assign(toast.style, {
    position: "fixed",
    bottom: "24px",
    left: "50%",
    transform: "translateX(-50%)",
    background: "#1a1a1a",
    color: "#fff",
    padding: "12px 20px",
    borderRadius: "8px",
    fontFamily: "sans-serif",
    fontSize: "14px",
    zIndex: "999999",
    boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
    transition: "opacity 0.4s ease",
  } as CSSStyleDeclaration);
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 400);
  }, 2500);
}

function launchConfetti(): void {
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100vw",
    height: "100vh",
    pointerEvents: "none",
    zIndex: "999998",
  } as CSSStyleDeclaration);
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d")!;
  const colors = ["#7F77DD", "#1D9E75", "#D85A30", "#D4537E", "#378ADD", "#EF9F27"];

  const particles = Array.from({ length: 150 }, () => ({
    x: canvas.width / 2,
    y: canvas.height / 2,
    vx: (Math.random() - 0.5) * 12,
    vy: Math.random() * -12 - 4,
    size: 4 + Math.random() * 5,
    color: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.3,
    life: 100,
  }));

  function animate(): void {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;

    for (const p of particles) {
      if (p.life <= 0) continue;
      alive = true;
      p.vy += 0.25;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.life -= 1;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(p.life / 100, 0);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
    }

    if (alive) {
      requestAnimationFrame(animate);
    } else {
      canvas.remove();
    }
  }

  requestAnimationFrame(animate);
}