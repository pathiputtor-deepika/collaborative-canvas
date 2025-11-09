// main app wiring
document.addEventListener('DOMContentLoaded', ()=> {
  const canvasEl = document.getElementById('canvas');
  const toolEl = document.getElementById('tool');
  const colorEl = document.getElementById('color');
  const widthEl = document.getElementById('width');
  const undoBtn = document.getElementById('undo');
  const redoBtn = document.getElementById('redo');
  const clearBtn = document.getElementById('clear');
  const userList = document.getElementById('userList');

  // size canvas to fill area
  canvasEl.style.width = '100%';
  canvasEl.style.height = '100%';

  CanvasModule.init(canvasEl);

  let isDrawing = false;
  let myColor = '#000000';
  let myId = null;

  SocketModule.onInit((data) => {
    myId = data.id;
    myColor = data.color || myColor;
    colorEl.value = myColor;
    CanvasModule.setHistory(data.history || []);
    updateUsers(data.users || []);
  });

  SocketModule.onUsers((users) => updateUsers(users));
  SocketModule.onUserJoined((u)=> { updateUsersUIAdd(u); });
  SocketModule.onUserLeft((u)=> { CanvasModule.removeCursor(u.id); });

  SocketModule.onStartStroke((data) => {
    // begin remote path - draw as points come in
    // no special handling needed; we draw on end-stroke
  });
  SocketModule.onStrokePoint((data) => {
    // could implement progressive drawing - optional
  });
  SocketModule.onEndStroke((op) => {
    // remote stroke completed: apply
    CanvasModule.applyRemoteOp(op);
  });
  SocketModule.onClear(()=> CanvasModule.clear());
  SocketModule.onHistory((h)=> CanvasModule.setHistory(h));
  SocketModule.onCursor((c)=> CanvasModule.setCursor(c.id, c.x, c.y, c.color));

  // pointer events
  function getPosFromEvent(e){
    const rect = canvasEl.getBoundingClientRect();
    const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
    const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
    // normalize
    const nx = x / rect.width;
    const ny = y / rect.height;
    return { x: nx, y: ny, px: x, py: y };
  }

  function pointerDown(e){
    e.preventDefault();
    isDrawing = true;
    const p = getPosFromEvent(e);
    const tool = toolEl.value;
    const color = (tool === 'eraser') ? '#ffffff' : colorEl.value;
    const width = parseInt(widthEl.value,10) || 4;
    CanvasModule.startLocalStroke(p.px, p.py, color, width, tool);
    SocketModule.emitStartStroke({ x:p.x, y:p.y, color, width, mode: tool });
  }

  function pointerMove(e){
    const p = getPosFromEvent(e);
    SocketModule.emitCursor({ x: p.x, y: p.y });
    if(!isDrawing) return;
    const tool = toolEl.value;
    const color = (tool === 'eraser') ? '#ffffff' : colorEl.value;
    const width = parseInt(widthEl.value,10) || 4;
    CanvasModule.addLocalPoint(p.px, p.py, color, width, tool);
    SocketModule.emitStrokePoint({ x:p.x, y:p.y });
  }

  function pointerUp(e){
    if(!isDrawing) return;
    isDrawing = false;
    const tool = toolEl.value;
    const color = (tool === 'eraser') ? '#ffffff' : colorEl.value;
    const width = parseInt(widthEl.value,10) || 4;
    const op = CanvasModule.endLocalStroke(color, width, tool);
    // send op to server (use normalized points)
    SocketModule.emitEndStroke(op);
  }

  canvasEl.addEventListener('mousedown', pointerDown);
  canvasEl.addEventListener('mousemove', pointerMove);
  canvasEl.addEventListener('mouseup', pointerUp);
  canvasEl.addEventListener('mouseleave', pointerUp);

  // touch support
  canvasEl.addEventListener('touchstart', pointerDown, {passive:false});
  canvasEl.addEventListener('touchmove', pointerMove, {passive:false});
  canvasEl.addEventListener('touchend', pointerUp);

  undoBtn.addEventListener('click', ()=> SocketModule.emitUndo());
  redoBtn.addEventListener('click', ()=> SocketModule.emitRedo());
  clearBtn.addEventListener('click', ()=> { CanvasModule.clear(); SocketModule.emitClear(); });

  function updateUsers(users){
    userList.textContent = users.map(u => u.id.slice(0,4)).join(', ');
    // update cursor colors
    users.forEach(u => {
      CanvasModule.setCursor(u.id, 0.02, 0.02, u.color);
    });
  }

  function updateUsersUIAdd(u){
    // placeholder
    // set initial cursor
    CanvasModule.setCursor(u.id, 0.1, 0.1, u.color);
  }

});
