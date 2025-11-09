// websocket client: handles socket.io communication and protocol
const SocketModule = (function(){
  const socket = io('http://localhost:5000'); // local testing

  function onInit(cb){
    socket.on('init', cb);
  }
  function onUsers(cb){ socket.on('users', cb); }
  function onUserJoined(cb){ socket.on('user-joined', cb); }
  function onUserLeft(cb){ socket.on('user-left', cb); }
  function emitStartStroke(data){ socket.emit('start-stroke', data); }
  function emitStrokePoint(data){ socket.emit('stroke-point', data); }
  function emitEndStroke(op){ socket.emit('end-stroke', op); }
  function emitCursor(pos){ socket.emit('cursor', pos); }
  function emitClear(){ socket.emit('clear'); }
  function emitUndo(){ socket.emit('undo'); }
  function emitRedo(){ socket.emit('redo'); }
  function onStartStroke(cb){ socket.on('start-stroke', cb); }
  function onStrokePoint(cb){ socket.on('stroke-point', cb); }
  function onEndStroke(cb){ socket.on('end-stroke', cb); }
  function onCursor(cb){ socket.on('cursor', cb); }
  function onClear(cb){ socket.on('clear', cb); }
  function onHistory(cb){ socket.on('history', cb); }

  return {
    onInit, onUsers, onUserJoined, onUserLeft,
    emitStartStroke, emitStrokePoint, emitEndStroke, emitCursor,
    emitClear, emitUndo, emitRedo,
    onStartStroke, onStrokePoint, onEndStroke, onCursor, onClear, onHistory
  };
})();
