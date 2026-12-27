// BPMN Lite — учебный визуально-графический конструктор
// Логика: добавление элементов, перетаскивание, сохранение/загрузка JSON, экспорт PNG

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

let elements = [];   // { id, type, x, y, w, h, label }
let nextId = 1;
let dragging = null;
let dragOffset = { x: 0, y: 0 };

// ---------- Добавление элементов ----------
function addElement(type) {
  const w = type === 'event' ? 60 : 140;
  const h = type === 'event' ? 60 : 80;
  const x = 50 + (elements.length * 30) % (canvas.width - w - 100);
  const y = 50 + (elements.length * 40) % (canvas.height - h - 100);
  const labels = { task: 'Задача', event: 'Событие', artifact: 'Документ' };
  elements.push({ id: nextId++, type, x, y, w, h, label: labels[type] });
  render();
  status.textContent = 'Добавлен элемент: ' + labels[type] + '. Перетаскивайте мышью.';
}

// ---------- Отрисовка ----------
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawElement(el) {
  ctx.save();

  if (el.type === 'task') {
    ctx.fillStyle = '#dbeafe';
    ctx.strokeStyle = '#1e40af';
    ctx.lineWidth = 2;
    roundRect(el.x, el.y, el.w, el.h, 10);
    ctx.fill();
    ctx.stroke();
  } else if (el.type === 'event') {
    ctx.fillStyle = '#dcfce7';
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(el.x + el.w / 2, el.y + el.h / 2, el.w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (el.type === 'artifact') {
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(el.x, el.y);
    ctx.lineTo(el.x + el.w, el.y);
    ctx.lineTo(el.x + el.w, el.y + el.h - 15);
    ctx.lineTo(el.x + el.w - 15, el.y + el.h);
    ctx.lineTo(el.x, el.y + el.h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // «загнутый» уголок документа
    ctx.beginPath();
    ctx.moveTo(el.x + el.w - 15, el.y + el.h);
    ctx.lineTo(el.x + el.w - 15, el.y + el.h - 15);
    ctx.lineTo(el.x + el.w, el.y + el.h - 15);
    ctx.stroke();
  }

  ctx.fillStyle = '#111';
  ctx.font = '14px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(el.label, el.x + el.w / 2, el.y + el.h / 2);

  ctx.restore();
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // фоновая сетка
  ctx.strokeStyle = '#f0f0f0';
  ctx.lineWidth = 1;
  for (let i = 0; i < canvas.width; i += 25) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height); ctx.stroke();
  }
  for (let j = 0; j < canvas.height; j += 25) {
    ctx.beginPath(); ctx.moveTo(0, j); ctx.lineTo(canvas.width, j); ctx.stroke();
  }

  elements.forEach(drawElement);
}

// ---------- Мышь: перетаскивание ----------
function getMouse(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (canvas.width / rect.width),
    y: (e.clientY - rect.top) * (canvas.height / rect.height)
  };
}

function hitTest(p) {
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    if (el.type === 'event') {
      const cx = el.x + el.w / 2, cy = el.y + el.h / 2;
      const dx = p.x - cx, dy = p.y - cy;
      if (dx * dx + dy * dy <= (el.w / 2) * (el.w / 2)) return el;
    } else {
      if (p.x >= el.x && p.x <= el.x + el.w && p.y >= el.y && p.y <= el.y + el.h) return el;
    }
  }
  return null;
}

canvas.addEventListener('mousedown', (e) => {
  const p = getMouse(e);
  const el = hitTest(p);
  if (el) {
    dragging = el;
    dragOffset.x = p.x - el.x;
    dragOffset.y = p.y - el.y;
    elements = elements.filter(x => x !== el);
    elements.push(el);           // поднять наверх
    canvas.style.cursor = 'grabbing';
  }
});

canvas.addEventListener('mousemove', (e) => {
  const p = getMouse(e);
  if (!dragging) {
    canvas.style.cursor = hitTest(p) ? 'grab' : 'default';
    return;
  }
  dragging.x = p.x - dragOffset.x;
  dragging.y = p.y - dragOffset.y;
  render();
});

canvas.addEventListener('mouseup', () => {
  dragging = null;
  canvas.style.cursor = 'default';
});

// ---------- Сохранение / загрузка JSON ----------
function saveToFile() {
  const data = JSON.stringify({ version: 1, elements }, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'bpmn-lite-diagram.json';
  a.click();
  URL.revokeObjectURL(url);
  status.textContent = 'Диаграмма сохранена в файл bpmn-lite-diagram.json';
}

function loadFromFile() {
  document.getElementById('fileInput').click();
}

document.getElementById('fileInput').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      elements = data.elements || [];
      nextId = elements.reduce((m, el) => Math.max(m, el.id), 0) + 1;
      render();
      status.textContent = 'Загружено элементов: ' + elements.length;
    } catch (err) {
      status.textContent = 'Ошибка загрузки файла: ' + err.message;
    }
  };
  reader.readAsText(file);
  e.target.value = '';
});

// ---------- Экспорт PNG ----------
function exportImage() {
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = 'bpmn-lite-diagram.png';
  a.click();
  status.textContent = 'Диаграмма экспортирована в bpmn-lite-diagram.png';
}

// ---------- Очистка ----------
function clearCanvas() {
  if (elements.length === 0) return;
  if (!confirm('Очистить холст? Все элементы будут удалены.')) return;
  elements = [];
  render();
  status.textContent = 'Холст очищен.';
}

// ---------- Старт ----------
render();