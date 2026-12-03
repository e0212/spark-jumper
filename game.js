const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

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
  const prevY = player.y;
  player.y += player.vy * dt;

  // Límites laterales de pantalla
  if (player.x < 0) player.x = 0;
  if (player.x + player.w > canvas.width) player.x = canvas.width - player.w;

  // Techo
  if (player.y < 0) {
    player.y = 0;
    player.vy = 0;
  }

  // Colisión aterrizando sobre plataformas
  player.onGround = false;
  if (player.vy >= 0) {
    for (const p of platforms) {
      const withinX = player.x + player.w > p.x && player.x < p.x + p.w;
      const crossedTop = prevY + player.h <= p.y && player.y + player.h >= p.y;
      if (withinX && crossedTop) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.onGround = true;
        break;
      }
    }
  }
}

function draw() {
  // Fondo estilo cielo nocturno C64
  ctx.fillStyle = C64.blue;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Plataformas
  for (const p of platforms) {
    ctx.fillStyle = C64.lightGreen;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = C64.green;
    ctx.fillRect(p.x, p.y + 3, p.w, p.h - 3);
  }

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

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  update(dt);
  draw();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);