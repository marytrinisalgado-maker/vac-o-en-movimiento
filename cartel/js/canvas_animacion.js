/* ==========
   CONFIG
========== */
const VOL_MIN = 0.25;
const VOL_MAX = 0.85;
const SPEED_FOR_MAX = 2000;
const SPRITES_CAP = 500;
const SPRITES_BASE_RATE = 2;
const SPRITES_MAX_RATE  = 14;
const CIRCLE_RADIUS_BASE = 120;

/* ==========
   AUDIO CONFIG
========== */
const AUDIO_TRACKS = {
  flamenco: "audio/flamenco.mp3",
  technoDark: "audio/techno_dark.mp3",
  sensualismo: "audio/sensualismo.mp3"
};

const audioState = {
  players: {},
  isPlaying: false,
  currentVolume: 0,
  targetVolume: 0
};

const ASSET_PATHS = Array.from({ length: 31 }, (_, i) => `figuras/Asset ${i + 1}.png`);
const SPECIAL_ASSETS = {
  vacio: "figuras/vacio.png",
  enMov: "figuras/en mov.png"
};

const POEM_LINES = [
  "ME MUEVO",
  "PERO EL VACÍO",
  "SE MUEVE",
  "CONMIGO",
  "COMO UN RITMO",
  "QUE NUNCA LLENA."
];

const INSTRUCTION_LINES = [
  "mueve el mouse",
  "descifra la frase",
  "observa las figuras"
];

let maxPoemLineWidth = 0;
function calculateMaxPoemLineWidth() {
  const tempCanvas = document.createElement('canvas');
  const tempCtx = tempCanvas.getContext('2d');
  tempCtx.font = "bold 36px Arial";
  const poemWidths = POEM_LINES.map(line => tempCtx.measureText(line).width);
  const instructionWidths = INSTRUCTION_LINES.map(line => tempCtx.measureText(line).width);
  maxPoemLineWidth = Math.max(...poemWidths, ...instructionWidths);
}

let IMAGES = [];
let SPECIAL_IMAGES = {};

/* ==========
   CANVAS SETUP
========== */
const canvas = document.createElement("canvas");
canvas.id = "c";
canvas.style.position = "fixed";
canvas.style.left = "0";
canvas.style.top = "0";
canvas.style.width = "100vw";
canvas.style.height = "100vh";
canvas.style.zIndex = "10";
document.body.appendChild(canvas);
const ctx = canvas.getContext("2d", { alpha: false });

function resize() {
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  canvas.style.width = window.innerWidth + "px";
  canvas.style.height = window.innerHeight + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resize, { passive: true });
resize();

/* ==========
   ASSETS
========== */
function loadImages(paths) {
  return Promise.all(
    paths.map(
      (src) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = src;
        })
    )
  ).then((imgs) => imgs.filter(Boolean));
}

function loadSpecialImages(paths) {
  return Promise.all(
    Object.entries(paths).map(
      ([key, src]) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve([key, img]);
          img.onerror = () => resolve([key, null]);
          img.src = src;
        })
    )
  ).then((imgs) => {
    const result = {};
    imgs.forEach(([key, img]) => {
      if (img) result[key] = img;
    });
    return result;
  });
}

/* ==========
   AUDIO SYSTEM
========== */
function initializeAudio() {
  // Crear contenedor para audios
  const audioContainer = document.createElement('div');
  audioContainer.id = 'audio-container';
  audioContainer.style.display = 'none';
  document.body.appendChild(audioContainer);

  // Crear elementos de audio para cada pista
  for (const [key, path] of Object.entries(AUDIO_TRACKS)) {
    const audio = document.createElement('audio');
    audio.id = `audio-${key}`;
    audio.src = path;
    audio.loop = true;
    audio.preload = 'auto';
    audio.crossOrigin = 'anonymous';
    audio.volume = 0;
    audioContainer.appendChild(audio);
    audioState.players[key] = audio;
    
    // Listener para depuración
    audio.addEventListener('error', (e) => {
      console.error(`Error cargando ${key}:`, e);
    });
  }
}

function startAudio() {
  if (audioState.isPlaying) return;
  audioState.isPlaying = true;
  
  console.log("Iniciando reproducción de audio...");
  
  // Iniciar reproducción de todos los tracks
  for (const [key, audio] of Object.entries(audioState.players)) {
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.then(() => {
        console.log(`${key} reproduciéndose`);
      }).catch(err => {
        console.log(`Error reproduciendo ${key}:`, err.message);
      });
    }
  }
}

function stopAudio() {
  if (!audioState.isPlaying) return;
  audioState.isPlaying = false;
  audioState.targetVolume = 0;
  
  console.log("Deteniendo audio...");
  
  // Detener todos los tracks
  for (const audio of Object.values(audioState.players)) {
    audio.pause();
    audio.currentTime = 0;
  }
}

function updateAudioVolume(intensity) {
  // Calcular volumen objetivo basado en intensidad
  audioState.targetVolume = VOL_MIN + intensity * (VOL_MAX - VOL_MIN);
  
  // Suavizar el cambio de volumen
  const smoothing = 0.08;
  audioState.currentVolume = audioState.currentVolume * (1 - smoothing) + audioState.targetVolume * smoothing;
  
  // Aplicar volumen a todos los tracks
  for (const audio of Object.values(audioState.players)) {
    audio.volume = Math.max(0, Math.min(1, audioState.currentVolume));
  }
}

/* ==========
   SPRITES
========== */
const state = {
  cx: window.innerWidth * 0.5,
  cy: window.innerHeight * 0.5,
  baseR: CIRCLE_RADIUS_BASE,
  intensity: 0,
  lastX: null,
  lastY: null,
  lastT: null,
  lastMoveTime: 0,
  sprites: [],
  spawnAcc: 0,
  totalSpawned: 0,
  time: 0,
  circleAssetIndex: 20,
  phase: "RUN",
  blackout: false,
  blackoutStartTime: null,
  blackoutRadius: CIRCLE_RADIUS_BASE,
  lastPoemLineSpawned: -1,
  specialSpritesSpawned: false,
  lastInstructionLineSpawned: -1,
  initialSpecialsLaunched: false,
};

function updateCenter() {
  state.cx = window.innerWidth * 0.5;
  state.cy = window.innerHeight * 0.5;
}
updateCenter();
window.addEventListener("resize", updateCenter, { passive: true });

// Permitir reproducción de audio en primer click/movimiento
document.addEventListener('click', () => {
  if (!audioState.isPlaying) {
    startAudio();
  }
}, { once: false, passive: true });

document.addEventListener('touchstart', () => {
  if (!audioState.isPlaying) {
    startAudio();
  }
}, { once: false, passive: true });

function rand(min, max) {
  return min + Math.random() * (max - min);
}
function pick(arr) {
  return arr[(Math.random() * arr.length) | 0];
}

function spawnInstructionLine() {
  // Las instrucciones salen distribuidas durante el progreso (10%-30%)
  const progress = Math.min(1, state.totalSpawned / 200);
  const adjustedProgress = Math.max(0, (progress - 0.10) / 0.20);
  const lineIndex = Math.floor(adjustedProgress * INSTRUCTION_LINES.length);
  if (lineIndex < INSTRUCTION_LINES.length && lineIndex > state.lastInstructionLineSpawned) {
    state.lastInstructionLineSpawned = lineIndex;
    console.log("Instrucción", lineIndex, ":", INSTRUCTION_LINES[lineIndex], "en progress", progress.toFixed(2));
    const a = rand(0, Math.PI * 2);
    const startR = state.baseR + rand(18, 40);
    const x = state.cx + Math.cos(a) * startR;
    const y = state.cy + Math.sin(a) * startR;
    const speed = rand(300, 600) + rand(0, 200);
    const vx = Math.cos(a) * speed;
    const vy = Math.sin(a) * speed;
    const sprite = {
      text: INSTRUCTION_LINES[lineIndex],
      x,
      y,
      vx,
      vy,
      rot: 0,
      rotSpeed: rand(-2.2, 2.2),
      t: 0,
      life: Infinity,
      expanding: true,
      expandT: 0,
      expandDuration: 0.6,
      startX: state.cx,
      startY: state.cy,
      targetX: x,
      targetY: y,
      isText: true,
      isInstruction: true,
      size: 40,
    };
    state.sprites.push(sprite);
  }
}

function spawnPoemLine() {
  const progress = Math.min(1, state.totalSpawned / 200);
  // El poema se distribuye durante todo el progreso (35%-100%)
  const adjustedProgress = Math.max(0, (progress - 0.35) / 0.65);
  const lineIndex = Math.floor(adjustedProgress * POEM_LINES.length);
  if (lineIndex < POEM_LINES.length && lineIndex > state.lastPoemLineSpawned) {
    state.lastPoemLineSpawned = lineIndex;
    console.log("Poema línea", lineIndex, ":", POEM_LINES[lineIndex], "en progress", progress.toFixed(2));
    const a = rand(0, Math.PI * 2);
    const startR = state.baseR + rand(18, 40);
    const x = state.cx + Math.cos(a) * startR;
    const y = state.cy + Math.sin(a) * startR;
    const speed = rand(300, 600) + rand(0, 200);
    const vx = Math.cos(a) * speed;
    const vy = Math.sin(a) * speed;
    const sprite = {
      text: POEM_LINES[lineIndex],
      x,
      y,
      vx,
      vy,
      rot: 0,
      rotSpeed: rand(-2.2, 2.2),
      t: 0,
      life: Infinity,
      expanding: true,
      expandT: 0,
      expandDuration: 0.6,
      startX: state.cx,
      startY: state.cy,
      targetX: x,
      targetY: y,
      isText: true,
      isInstruction: false,
      size: 40,
    };
    state.sprites.push(sprite);
  }
}

function spawnSprite(intensity01) {
  if (IMAGES.length === 0) return;
  const img = pick(IMAGES);
  const a = rand(0, Math.PI * 2);
  // Posición inicial más alejada del centro
  const startR = state.baseR + rand(18, 40);
  const x = state.cx + Math.cos(a) * startR;
  const y = state.cy + Math.sin(a) * startR;
  // Fuerza de expulsión amable y suave
  const speed = rand(300, 600) + intensity01 * 200;
  const vx = Math.cos(a) * speed;
  const vy = Math.sin(a) * speed;
  const baseSize = rand(20, 150);
  const size = baseSize + intensity01 * rand(20, 110);
  const rot = rand(-Math.PI, Math.PI);
  const rotSpeed = rand(-2.2, 2.2);
  const life = Infinity;
  if (state.sprites.length >= SPRITES_CAP) return;
  const sprite = {
    img,
    x,
    y,
    vx,
    vy,
    size,
    rot,
    rotSpeed,
    t: 0,
    life,
    radius: size * 0.5,
    stuck: false,
    shiny: false,
    type: Math.floor(Math.random() * 4),
    expanding: true,
    expandT: 0,
    expandDuration: 0.6,
    startX: state.cx,
    startY: state.cy,
    targetX: x,
    targetY: y,
  };
  state.sprites.push(sprite);
  state.totalSpawned++;
}

function spawnSpecialSprite(specialImg, count = 1) {
  if (!specialImg) return;
  for (let i = 0; i < count; i++) {
    const a = rand(0, Math.PI * 2);
    const startR = state.baseR + rand(-6, 10);
    const x = state.cx + Math.cos(a) * startR;
    const y = state.cy + Math.sin(a) * startR;
    // Velocidad apunta hacia afuera y flota por todo el viewport
    const speed = rand(600, 1400);
    const vx = Math.cos(a) * speed;
    const vy = Math.sin(a) * speed;
    const baseSize = rand(250, 400);
    const rot = rand(-Math.PI, Math.PI);
    const rotSpeed = rand(-2.2, 2.2);
    state.sprites.push({
      img: specialImg,
      x,
      y,
      vx,
      vy,
      size: baseSize,
      rot,
      rotSpeed,
      t: 0,
      life: Infinity,
      radius: baseSize * 0.5,
      stuck: false,
      shiny: true,
      type: Math.floor(Math.random() * 4),
    });
    state.totalSpawned++;
  }
}

function stepSprites(dt) {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const bounce = 0.88;
  const drag = 0.92; // Arrastre para dispersión natural
  const stickChance = 0.0; // Desactivo stuck
  const edgeWiggle = 18;
  for (let i = 0; i < state.sprites.length; i++) {
    const s = state.sprites[i];
    s.t += dt;
    if (s.expanding) {
      s.expandT += dt;
      const p = Math.min(1, s.expandT / s.expandDuration);
      s.x = s.startX + (s.targetX - s.startX) * p;
      s.y = s.startY + (s.targetY - s.startY) * p;
      if (p >= 1) {
        s.expanding = false;
        // Fuerza extra al terminar expansión - suave
        const angle = Math.atan2(s.targetY - s.startY, s.targetX - s.startX);
        const extraSpeed = rand(400, 800);
        s.vx = Math.cos(angle) * extraSpeed;
        s.vy = Math.sin(angle) * extraSpeed;
      }
      continue;
    }
    // Las figuras nunca se quedan pegadas
    s.stuck = false;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.rot += s.rotSpeed * dt;
    s.vx *= Math.pow(drag, dt * 60);
    s.vy *= Math.pow(drag, dt * 60);
    const r = s.radius || s.size * 0.5;
    // Contener dentro del viewport sin rebotar
    if (s.x < r) {
      s.x = r;
    } else if (s.x > W - r) {
      s.x = W - r;
    }
    if (s.y < r) {
      s.y = r;
    } else if (s.y > H - r) {
      s.y = H - r;
    }
  }
  // Colisiones entre sprites
  for (let i = 0; i < state.sprites.length; i++) {
    for (let j = i + 1; j < state.sprites.length; j++) {
      const a = state.sprites[i];
      const b = state.sprites[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const dist = Math.hypot(dx, dy);
      const minDist = ((a.radius || a.size * 0.5) + (b.radius || b.size * 0.5)) * 0.7;
      if (dist < minDist) {
        const angle = Math.atan2(dy, dx);
        const overlap = minDist - dist;
        a.x += Math.cos(angle) * overlap * 0.08;
        a.y += Math.sin(angle) * overlap * 0.08;
        b.x -= Math.cos(angle) * overlap * 0.08;
        b.y -= Math.sin(angle) * overlap * 0.08;
      }
    }
  }
}

function onPointerMove(e) {
  const x = e.clientX;
  const y = e.clientY;
  const now = performance.now();
  state.lastMoveTime = now;
  
  // Iniciar audio en la primera interacción
  if (!audioState.isPlaying) {
    startAudio();
  }
  
  if (state.lastT != null) {
    const dt = Math.max(0.001, (now - state.lastT) / 1000);
    const dx = x - state.lastX;
    const dy = y - state.lastY;
    const speed = Math.hypot(dx, dy) / dt;
    let raw = Math.min(1, speed / SPEED_FOR_MAX);
    raw = Math.pow(raw, 2.2);
    const smoothing = 0.06;
    state.intensity = state.intensity * (1 - smoothing) + raw * smoothing;
  }
  state.lastX = x;
  state.lastY = y;
  state.lastT = now;
}
window.addEventListener("pointermove", onPointerMove, { passive: true });

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    for (const s of state.sprites) {
      s.vx *= -1;
      s.vy *= -1;
    }
  }
});

// Reiniciar con click cuando hay blackout
window.addEventListener('click', () => {
  if (state.blackout) {
    // Detener audio al reiniciar
    stopAudio();
    
    // Resetear estado
    state.blackout = false;
    state.blackoutStartTime = null;
    state.blackoutRadius = CIRCLE_RADIUS_BASE;
    state.sprites = [];
    state.totalSpawned = 0;
    state.spawnAcc = 0;
    state.intensity = 0;
    state.lastMoveTime = 0;
    state.initialSpecialsLaunched = false;
    state.lastPoemLineSpawned = -1;
    state.lastInstructionLineSpawned = -1;
  }
}, { passive: true });


function drawBackground() {
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
}
function drawCircleAndSprites() {
  // Dibujar círculo central respirando
  ctx.save();
  ctx.beginPath();
  const breathRadius = state.baseR + Math.sin(state.time * 1) * 15;
  ctx.arc(state.cx, state.cy, breathRadius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  if (IMAGES[state.circleAssetIndex]) {
    ctx.drawImage(IMAGES[state.circleAssetIndex], state.cx - breathRadius, state.cy - breathRadius, breathRadius * 2, breathRadius * 2);
  } else {
    ctx.fillStyle = "#000";
    ctx.fill();
  }
  ctx.restore();
  
  // Dibujar sprites
  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  for (const s of state.sprites) {
    ctx.shadowColor = "rgba(255,255,255,0.5)";
    ctx.shadowBlur = s.shiny ? 30 : 20;
    const alpha = Math.min(1, s.t / 0.25);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.globalAlpha = alpha;
    if (s.isText) {
      // Dibujar texto con rectángulo negro del tamaño de la frase más larga
      // Fondo azul rey para instrucciones, negro para poema
      ctx.fillStyle = s.isInstruction ? "#0033CC" : "#000";
      const padding = 30;
      const boxHeight = 60;
      ctx.fillRect(-maxPoemLineWidth / 2 - padding, -boxHeight / 2, maxPoemLineWidth + padding * 2, boxHeight);
      // Texto siempre blanco
      ctx.fillStyle = "#fff";
      ctx.font = "bold 36px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(s.text, 0, 0);
    } else {
      // Dibujar imagen
      const w = s.size;
      const h = (s.img.height / s.img.width) * w;
      ctx.drawImage(s.img, -w / 2, -h / 2, w, h);
    }
    ctx.restore();
  }
  ctx.restore();
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  
  // Dibujar blackout ENCIMA de todo para cubrir las figuras
  if (state.blackout) {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const maxDist = Math.hypot(W / 2, H / 2);
    const duration = 0.6; // Más rápido
    const elapsed = (performance.now() - state.blackoutStartTime) / 1000;
    const progress = Math.min(1, elapsed / duration);
    state.blackoutRadius = state.baseR + (maxDist - state.baseR) * progress;
    ctx.save();
    ctx.beginPath();
    ctx.arc(state.cx, state.cy, state.blackoutRadius, 0, Math.PI * 2);
    ctx.clip();
    // Usar Asset 31 para el blackout
    if (IMAGES[30]) {
      const diameter = state.blackoutRadius * 2;
      ctx.drawImage(IMAGES[30], state.cx - state.blackoutRadius, state.cy - state.blackoutRadius, diameter, diameter);
    } else {
      ctx.fillStyle = "#000";
      ctx.fill();
    }
    ctx.restore();
  }
}

let lastFrame = performance.now();
function loop() {
  const now = performance.now();
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  state.time += dt;
  drawBackground();
  state.intensity *= Math.pow(0.992, dt * 60);
  
  // Actualizar volumen del audio basado en intensidad
  if (audioState.isPlaying) {
    updateAudioVolume(state.intensity);
  }
  
  const timeSinceMove = now - state.lastMoveTime;
  const baseRate = 1.0;
  state.spawnAcc += baseRate * dt;
  if (timeSinceMove < 200) {
    const rate = SPRITES_BASE_RATE + state.intensity * (SPRITES_MAX_RATE - SPRITES_BASE_RATE);
    state.spawnAcc += rate * dt;
  }
  while (state.spawnAcc >= 1 && state.totalSpawned < SPRITES_CAP) {
    const spawnChance = timeSinceMove < 200 ? 0.6 : 0.3;
    if (Math.random() < spawnChance) {
      spawnSprite(state.intensity);
    }
    state.spawnAcc -= 1;
  }
  stepSprites(dt);
  
  // Lanzar sprites especiales apenas se carga la página
  if (!state.initialSpecialsLaunched) {
    state.initialSpecialsLaunched = true;
    if (SPECIAL_IMAGES.vacio) {
      console.log("Lanzando vacio al inicio");
      spawnSpecialSprite(SPECIAL_IMAGES.vacio, 1);
    }
    if (SPECIAL_IMAGES.enMov) {
      console.log("Lanzando en mov al inicio");
      spawnSpecialSprite(SPECIAL_IMAGES.enMov, 1);
    }
  }
  
  // Verificar si debe salir una instrucción
  spawnInstructionLine();
  
  // Verificar si debe salir una frase del poema
  spawnPoemLine();
  
  // Activar blackout cuando hayan salido 200 figuras
  if (!state.blackout && state.totalSpawned >= 200) {
    state.blackout = true;
    state.blackoutStartTime = performance.now();
    stopAudio(); // Detener audio en el blackout
  }
  
  drawCircleAndSprites();
  requestAnimationFrame(loop);
}

(async function boot() {
  // Inicializar sistema de audio
  initializeAudio();
  
  IMAGES = await loadImages(ASSET_PATHS);
  SPECIAL_IMAGES = await loadSpecialImages(SPECIAL_ASSETS);
  calculateMaxPoemLineWidth();
  console.log("Imágenes cargadas:", IMAGES.length);
  if (IMAGES.length === 0) {
    const errorMsg = document.createElement('div');
    errorMsg.textContent = 'Error: No se cargaron imágenes.';
    errorMsg.style.position = 'fixed';
    errorMsg.style.top = '10px';
    errorMsg.style.left = '10px';
    errorMsg.style.background = '#f00';
    errorMsg.style.color = '#fff';
    errorMsg.style.zIndex = 99999;
    errorMsg.style.padding = '8px';
    document.body.appendChild(errorMsg);
  }
  requestAnimationFrame(loop);
})();
