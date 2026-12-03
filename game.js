const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");

// Paleta oficial de 16 colores Commodore 64
const C64 = {
  black: "#000000",
  white: "#ffffff",
  red: "#68372b",
  cyan: "#70a4b2",
  purple: "#6f3d86",
  green: "#588d43",
  blue: "#352879",
  yellow: "#b8c76f",
  orange: "#6f4f25",
  brown: "#433900",
  lightRed: "#9a6759",
  darkGrey: "#444444",
  grey: "#6c6c6c",
  lightGreen: "#9ad284",
  lightBlue: "#6c5eb5",
  lightGrey: "#959595"
};

// Estado de controles (teclado + táctil)
const input = {
  left: false,
  right: false,
  action: false
};

// Estado general de partida
let score = 0;
let animClock = 0;

function updateScoreHud() {
  scoreEl.textContent = String(score).padStart(6, "0");
}

// Jugador (Spark)
const player = {
  x: 152,
  y: 160,
  w: 12,
  h: 16,
  vx: 0,
  vy: 0,
  speed: 110,
  jumpForce: -245,
  gravity: 480,
  glideGravity: 95,
  onGround: false
};

// Plataformas de prueba en pantalla fija (320x200)
const platforms = [
  { x: 0, y: 188, w: 320, h: 12 },   // Suelo
  { x: 32, y: 140, w: 72, h: 6 },
  { x: 216, y: 140, w: 72, h: 6 },
  { x: 112, y: 102, w: 96, h: 6 },
  { x: 40, y: 62, w: 64, h: 6 },
  { x: 216, y: 62, w: 64, h: 6 }
];

// Posibles puntos sobre los escalones/plataformas para las 4 cargas
const CHARGE_SLOTS = [
  { x: 63, y: 124 },
  { x: 247, y: 124 },
  { x: 155, y: 86 },
  { x: 67, y: 46 },
  { x: 243, y: 46 },
  { x: 155, y: 172 }
];

let charges = [];

function shuffleArray(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function spawnCharges() {
  // Elegimos 4 posiciones distintas y entre 1 y 3 cargas encendidas al azar
  const chosenSlots = shuffleArray(CHARGE_SLOTS).slice(0, 4);
  const litCount = Math.floor(Math.random() * 3) + 1; // 1, 2 o 3 encendidas
  const litFlags = shuffleArray([
    ...Array(litCount).fill(true),
    ...Array(4 - litCount).fill(false)
  ]);

  charges = chosenSlots.map((slot, idx) => {
    const lit = litFlags[idx];
    return {
      x: slot.x,
      y: slot.y,
      w: 10,
      h: 12,
      lit,
      points: lit ? 250 : 100,
      collected: false
    };
  });
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

// Eventos de teclado
window.addEventListener("keydown", (e) => {
  if (e.code === "ArrowLeft" || e.code === "KeyA") input.left = true;
  if (e.code === "ArrowRight" || e.code === "KeyD") input.right = true;
  if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
    e.preventDefault();
    input.action = true;
  }
});

window.addEventListener("keyup", (e) => {
  if (e.code === "ArrowLeft" || e.code === "KeyA") input.left = false;
  if (e.code === "ArrowRight" || e.code === "KeyD") input.right = false;
  if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
    input.action = false;
  }
});

// Enlace de botones táctiles / mouse
function bindButton(id, key) {
  const btn = document.getElementById(id);
  const press = (e) => {
    e.preventDefault();
    input[key] = true;
    btn.classList.add("pressed");
  };
  const release = (e) => {
    e.preventDefault();
    input[key] = false;
    btn.classList.remove("pressed");
  };

  btn.addEventListener("touchstart", press, { passive: false });
  btn.addEventListener("touchend", release, { passive: false });
  btn.addEventListener("mousedown", press);
  btn.addEventListener("mouseup", release);
  btn.addEventListener("mouseleave", release);
}

bindButton("btnLeft", "left");
bindButton("btnRight", "right");
bindButton("btnAction", "action");

function update(dt) {
  animClock += dt;

  // Movimiento horizontal
  if (input.left && !input.right) {
    player.vx = -player.speed;
  } else if (input.right && !input.left) {
    player.vx = player.speed;
  } else {
    player.vx = 0;
  }

  // Salto desde suelo/plataforma
  if (input.action && player.onGround) {
    player.vy = player.jumpForce;
    player.onGround = false;
  }

  // Gravedad normal vs planeo al caer manteniendo acción
  const isGliding = !player.onGround && player.vy > 0 && input.action;
  const currentGravity = isGliding ? player.glideGravity : player.gravity;
  player.vy += currentGravity * dt;

  // Limitar velocidad de caída al planear
  if (isGliding && player.vy > 45) {
    player.vy = 45;
  }

  // Aplicar movimiento
  player.x += player.vx * dt;
  const prevBottom = player.y + player.h;
  player.y += player.vy * dt;
  const nextBottom = player.y + player.h;

  // Límites laterales de pantalla
  if (player.x < 0) player.x = 0;
  if (player.x + player.w > canvas.width) player.x = canvas.width - player.w;

  // Techo
  if (player.y < 0) {
    player.y = 0;
    player.vy = 0;
  }

  // Colisión aterrizando sobre escalones/plataformas al caer (one-way desde arriba)
  player.onGround = false;
  if (player.vy >= 0) {
    for (const p of platforms) {
      const withinX = player.x + player.w > p.x + 1 && player.x < p.x + p.w - 1;
      const crossedTop = prevBottom <= p.y + 2 && nextBottom >= p.y;
      if (withinX && crossedTop) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.onGround = true;
        break;
      }
    }
  }

  // Recolección de cargas
  for (const charge of charges) {
    if (!charge.collected && rectsOverlap(player, charge)) {
      charge.collected = true;
      score += charge.points;
      updateScoreHud();
    }
  }

  // Si se recogieron las 4 cargas, se genera un nuevo reparto aleatorio
  if (charges.every((c) => c.collected)) {
    spawnCharges();
  }
}

function drawCharges() {
  const sparkFrame = Math.floor(animClock * 10) % 2 === 0;

  for (const charge of charges) {
    if (charge.collected) continue;

    const cx = Math.round(charge.x);
    const cy = Math.round(charge.y);

    // Cuerpo de la carga
    ctx.fillStyle = charge.lit ? C64.lightRed : C64.darkGrey;
    ctx.fillRect(cx + 1, cy + 3, 8, 9);
    ctx.fillStyle = charge.lit ? C64.red : C64.black;
    ctx.fillRect(cx + 2, cy + 4, 6, 7);

    // Brillo lateral
    ctx.fillStyle = charge.lit ? C64.yellow : C64.lightGrey;
    ctx.fillRect(cx + 2, cy + 5, 2, 3);

    // Mecha superior
    ctx.fillStyle = C64.white;
    ctx.fillRect(cx + 4, cy + 1, 2, 2);

    // Chispa animada si la mecha está encendida
    if (charge.lit) {
      ctx.fillStyle = sparkFrame ? C64.yellow : C64.white;
      ctx.fillRect(cx + 3, cy - 1, 4, 3);
    }
  }
}

function draw() {
  // Fondo estilo cielo nocturno C64
  ctx.fillStyle = C64.blue;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Plataformas / escalones
  for (const p of platforms) {
    ctx.fillStyle = C64.lightGreen;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = C64.green;
    ctx.fillRect(p.x, p.y + 3, p.w, p.h - 3);
  }

  // Cargas / bombas
  drawCharges();

  // Personaje Spark (placeholder pixelado con propulsor encendido al planear)
  const isGliding = !player.onGround && player.vy > 0 && input.action;
  ctx.fillStyle = C64.yellow;
  ctx.fillRect(Math.round(player.x), Math.round(player.y), player.w, player.h);

  // Visor del casco
  ctx.fillStyle = C64.cyan;
  ctx.fillRect(Math.round(player.x) + 2, Math.round(player.y) + 3, 8, 4);

  // Chispa de planeo debajo del personaje
  if (isGliding) {
    ctx.fillStyle = C64.white;
    ctx.fillRect(Math.round(player.x) + 3, Math.round(player.y) + player.h, 6, 4);
  }
}

spawnCharges();
updateScoreHud();

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  update(dt);
  draw();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);