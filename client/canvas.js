/*
Canvas drawing logic
- Exposes functions: init(canvas), startLocalStroke, addLocalPoint, endLocalStroke, redrawFromHistory, setCursor
- Operates with normalized coordinates (relative to canvas size) for robustness
*/

const CanvasModule = (function(){
  let canvas, ctx, width, height;
  let drawing = false;
  let currentPoints = [];
  const devicePixelRatio_ = window.devicePixelRatio || 1;

  function init(canvasEl){
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    // initial styles
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
  }

  function resize(){
    // handle high-DPI
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.floor(width * devicePixelRatio_);
    canvas.height = Math.floor(height * devicePixelRatio_);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.scale(devicePixelRatio_, devicePixelRatio_);
    redrawAllCache(); // redraw after resize
  }

  // A lightweight cache for last known history to enable redraw after resize
  let historyCache = [];

  function redrawAllCache(){
    if(!ctx) return;
    ctx.clearRect(0,0,canvas.width, canvas.height);
    // draw all ops in historyCache
    historyCache.forEach(op => {
      drawOperation(op);
    });
  }

  function setHistory(h){
    historyCache = h.slice(); // shallow copy
    redrawAllCache();
  }

  function toCanvasCoord(norm){
    return { x: Math.round(norm.x * width), y: Math.round(norm.y * height) };
  }

  function toNormCoord(x,y){
    return { x: x / width, y: y / height };
  }

  function drawOperation(op){
    if(!op || !op.points || op.points.length===0) return;
    ctx.save();
    ctx.globalCompositeOperation = (op.mode === 'eraser') ? 'destination-out' : 'source-over';
    ctx.strokeStyle = op.color;
    ctx.lineWidth = op.width;
    ctx.beginPath();
    op.points.forEach((p, i) =>{
      const c = toCanvasCoord(p);
      if(i===0) ctx.moveTo(c.x, c.y);
      else ctx.lineTo(c.x, c.y);
    });
    ctx.stroke();
    ctx.restore();
  }

  // Called when a remote operation is received (end-stroke)
  function applyRemoteOp(op){
    // append to cache and draw
    historyCache.push(op);
    drawOperation(op);
  }

  // Local interactive drawing
  function startLocalStroke(x,y, color, width_, mode){
    drawing = true;
    currentPoints = [];
    const norm = toNormCoord(x,y);
    currentPoints.push(norm);
    // draw initial dot
    ctx.save();
    ctx.globalCompositeOperation = (mode === 'eraser') ? 'destination-out' : 'source-over';
    ctx.strokeStyle = color;
    ctx.lineWidth = width_;
    ctx.beginPath();
    const c = toCanvasCoord(norm);
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(c.x+0.1, c.y+0.1);
    ctx.stroke();
    ctx.restore();
  }

  function addLocalPoint(x,y, color, width_, mode){
    if(!drawing) return;
    const norm = toNormCoord(x,y);
    currentPoints.push(norm);
    // draw incremental segment
    ctx.save();
    ctx.globalCompositeOperation = (mode === 'eraser') ? 'destination-out' : 'source-over';
    ctx.strokeStyle = color;
    ctx.lineWidth = width_;
    ctx.beginPath();
    const prev = toCanvasCoord(currentPoints[currentPoints.length-2]);
    const cur = toCanvasCoord(currentPoints[currentPoints.length-1]);
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(cur.x, cur.y);
    ctx.stroke();
    ctx.restore();
  }

  function endLocalStroke(color, width_, mode){
    drawing = false;
    const op = { color, width: width_, mode, points: currentPoints.slice() };
    // add to history cache
    historyCache.push(op);
    currentPoints = [];
    return op;
  }

  function clear(){
    ctx.clearRect(0,0,canvas.width, canvas.height);
    historyCache = [];
  }

  // cursor elements
  const cursors = {};

  function setCursor(id, x, y, color){
    // x,y in normalized coords
    const wrap = document.getElementById('cursors');
    let el = cursors[id];
    if(!el){
      el = document.createElement('div');
      el.className = 'cursor';
      el.textContent = id.slice(0,4);
      wrap.appendChild(el);
      cursors[id] = el;
    }
    el.style.left = (x*100) + '%';
    el.style.top = (y*100) + '%';
    el.style.background = color || 'rgba(0,0,0,0.7)';
  }

  function removeCursor(id){
    const el = cursors[id];
    if(el){ el.remove(); delete cursors[id]; }
  }

  return { init, startLocalStroke, addLocalPoint, endLocalStroke, applyRemoteOp, setHistory, clear, setCursor, removeCursor };
})();
