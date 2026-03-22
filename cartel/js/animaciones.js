// Animaciones de expulsión para cartel
let animado = false;
let assetIndex = 1;
let maxAsset = 28;
let totalExpulsadas = 0;
let maxFiguras = 500;
let blackoutShown = false;
let lastX = 0, lastY = 0;

const cartel = document.querySelector('.cartel');
let cartelRect = null;
window.addEventListener('resize', () => {
  cartelRect = cartel.getBoundingClientRect();
});
window.dispatchEvent(new Event('resize'));

function crearFiguraAleatoria(assetNum, angle) {
  console.log('crearFiguraAleatoria ejecutada', assetNum);
  const img = document.createElement('img');
  img.src = '/figuras/Asset 1.png'; // Ruta absoluta para probar
  img.className = 'expulsado';
  img.style.position = 'fixed';
  img.style.zIndex = 9999;
  img.style.border = '2px solid red'; // Borde temporal
  const circulo = document.querySelector('.circulo');
  const circuloRect = circulo.getBoundingClientRect();
  const centerX = circuloRect.left + circuloRect.width / 2;
  const centerY = circuloRect.top + circuloRect.height / 2;
  img.style.left = `${centerX}px`;
  img.style.top = `${centerY}px`;
  const scale = 0.5;
  img.style.transform = `scale(${scale})`;
  img.style.opacity = 1;
  img.style.transition = 'transform 0.6s, opacity 0.6s';
  document.body.appendChild(img);
  // Movimiento simple para depuración
  let vx = 2;
  let vy = 2;
  let x = centerX;
  let y = centerY;
  function animar() {
    x += vx;
    y += vy;
    if (x < 0 || x > window.innerWidth - img.width) vx *= -1;
    if (y < 0 || y > window.innerHeight - img.height) vy *= -1;
    img.style.left = `${x}px`;
    img.style.top = `${y}px`;
    requestAnimationFrame(animar);
  }
  animar();
}

function crearFiguraEspecial(nombre, angle) {
  const img = document.createElement('img');
  img.src = `figuras/${nombre}`;
  img.className = 'expulsado';
  img.style.position = 'fixed';
  img.style.zIndex = 9999;
  img.style.border = '2px solid blue'; // Borde temporal
  const circulo = document.querySelector('.circulo');
  if (!circulo) return;
  const circuloRect = circulo.getBoundingClientRect();
  const centerX = circuloRect.left + circuloRect.width / 2;
  const centerY = circuloRect.top + circuloRect.height / 2;
  img.style.left = `${centerX}px`;
  img.style.top = `${centerY}px`;
  const scale = Math.random() * 0.8 + 0.2;
  img.style.transform = `scale(${scale})`;
  img.style.opacity = 0.7;
  img.style.transition = 'transform 0.6s, opacity 0.6s';
  document.body.appendChild(img);
  // Efecto de expulsión refinado
  const dist = Math.random() * 220 + 120;
  let vx = Math.cos(angle) * (Math.random() * 3.5 + 2.5);
  let vy = Math.sin(angle) * (Math.random() * 3.5 + 2.5);
  let x = centerX;
  let y = centerY;
  let expandido = false;
  function animar() {
    if (!expandido) {
      x += vx * dist;
      y += vy * dist;
      img.style.left = `${x}px`;
      img.style.top = `${y}px`;
      img.style.opacity = 1;
      img.style.transform = `scale(${scale * 1.4})`;
      expandido = true;
      setTimeout(animar, 350);
      return;
    }
    x += vx * 0.6;
    y += vy * 0.6;
    if (x < 0 || x > window.innerWidth - img.width) vx *= -1;
    if (y < 0 || y > window.innerHeight - img.height) vy *= -1;
    img.style.left = `${x}px`;
    img.style.top = `${y}px`;
    img.style.opacity = 1;
    img.style.transform = `scale(${scale})`;
    requestAnimationFrame(animar);
  }
  animar();
}

function mostrarBlackout() {
  if (blackoutShown) return;
  blackoutShown = true;
  const blackout = document.createElement('div');
  blackout.style.position = 'fixed';
  blackout.style.left = 0;
  blackout.style.top = 0;
  blackout.style.width = '100vw';
  blackout.style.height = '100vh';
  blackout.style.background = '#000';
  blackout.style.zIndex = 9999;
  blackout.style.display = 'flex';
  blackout.style.alignItems = 'center';
  blackout.style.justifyContent = 'center';
  const img = document.createElement('img');
  img.src = 'figuras/Asset 31.png';
  img.style.maxWidth = '60vw';
  img.style.maxHeight = '60vh';
  blackout.appendChild(img);
  document.body.appendChild(blackout);
}

// Animación de vacio y en movimiento
let vacioMostrado = false;
let movimientoMostrado = false;

function crearVacioMovimiento() {
  if (!vacioMostrado) {
    crearFiguraEspecial('vacio.png');
    vacioMostrado = true;
    setTimeout(() => {
      if (!movimientoMostrado) {
        crearFiguraEspecial('en mov.png');
        movimientoMostrado = true;
      }
    }, 1200);
  }
}

function crearFiguraEspecial(nombre) {
  const img = document.createElement('img');
  img.src = `figuras/${nombre}`;
  img.className = 'expulsado';
  img.style.position = 'fixed';
  img.style.zIndex = 9999;
  img.style.border = '2px solid green'; // Borde temporal
  const circulo = document.querySelector('.circulo');
  if (!circulo) return;
  const circuloRect = circulo.getBoundingClientRect();
  const centerX = circuloRect.left + circuloRect.width / 2;
  const centerY = circuloRect.top + circuloRect.height / 2;
  img.style.left = `${centerX}px`;
  img.style.top = `${centerY}px`;
  const scale = Math.random() * 0.8 + 0.2;
  img.style.transform = `scale(${scale})`;
  img.style.opacity = 1;
  img.style.transition = 'transform 1.2s, opacity 1.2s';
  document.body.appendChild(img);
  // Animación de salida radial
  const angle = Math.random() * 2 * Math.PI;
  const dist = Math.random() * 120 + 60;
  let vx = Math.cos(angle) * 1.5;
  let vy = Math.sin(angle) * 1.5;
  let x = centerX;
  let y = centerY;
  let expandido = false;
  function animar() {
    if (!expandido) {
      x += vx * dist;
      y += vy * dist;
      img.style.left = `${x}px`;
      img.style.top = `${y}px`;
      img.style.opacity = 1;
      img.style.transform = `scale(${scale * 1.4})`;
      expandido = true;
      setTimeout(animar, 300);
      return;
    }
    x += vx;
    y += vy;
    if (x < 0 || x > window.innerWidth - img.width) vx *= -1;
    if (y < 0 || y > window.innerHeight - img.height) vy *= -1;
    img.style.left = `${x}px`;
    img.style.top = `${y}px`;
    img.style.opacity = 1;
    img.style.transform = `scale(${scale})`;
    requestAnimationFrame(animar);
  }
  animar();
}

document.addEventListener('DOMContentLoaded', function() {
  let maxAsset = 28;
  let totalExpulsadas = 0;
  let maxFiguras = 500;
  let lastX = 0, lastY = 0;
  window.addEventListener('mousemove', function(e) {
    console.log('mousemove detectado');
    if (blackoutShown || totalExpulsadas >= maxFiguras) return;
    const circulo = document.querySelector('.circulo');
    if (!circulo) { console.log('No circulo'); return; }
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    const intensidad = Math.min(Math.floor((Math.abs(dx) + Math.abs(dy)) / 30), 4);
    const angle = Math.atan2(dy, dx);
    for (let i = 0; i < intensidad; i++) {
      if (totalExpulsadas < maxFiguras) {
        const assetNum = 1;
        console.log('Expulsando figura', assetNum);
        crearFiguraAleatoria(assetNum, angle);
        totalExpulsadas++;
      }
    }
  });
});
