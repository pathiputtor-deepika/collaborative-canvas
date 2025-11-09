const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.static(__dirname + '/public'));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET","POST"] }
});

// Simple in-memory drawing state
const drawingState = {
  history: [], // array of operations {id, userId, color, width, mode, points}
  redoStack: []
};

io.on('connection', (socket) => {
  console.log('User connected', socket.id);
  // assign random color
  socket.data.color = '#'+Math.floor(Math.random()*16777215).toString(16);
  socket.emit('init', { id: socket.id, color: socket.data.color, history: drawingState.history, users: getUsers() });

  socket.broadcast.emit('user-joined', { id: socket.id, color: socket.data.color });
  io.emit('users', getUsers());

  socket.on('start-stroke', (data) => {
    // broadcast to others
    socket.broadcast.emit('start-stroke', { ...data, id: socket.id });
  });

  socket.on('stroke-point', (data) => {
    socket.broadcast.emit('stroke-point', { ...data, id: socket.id });
  });

  socket.on('end-stroke', (op) => {
    // op should contain stroke info: { color, width, mode, points }
    const operation = { ...op, id: generateId(), userId: socket.id, timestamp: Date.now() };
    drawingState.history.push(operation);
    // clear redo stack when new op arrives
    drawingState.redoStack = [];
    io.emit('end-stroke', operation);
  });

  socket.on('cursor', (pos) => {
    // broadcast cursor position of this user
    socket.broadcast.emit('cursor', { id: socket.id, x: pos.x, y: pos.y });
  });

  socket.on('clear', () => {
    drawingState.history = [];
    drawingState.redoStack = [];
    io.emit('clear');
  });

  socket.on('undo', () => {
    if (drawingState.history.length === 0) return;
    const op = drawingState.history.pop();
    drawingState.redoStack.push(op);
    // send full redraw with new history
    io.emit('history', drawingState.history);
  });

  socket.on('redo', () => {
    if (drawingState.redoStack.length === 0) return;
    const op = drawingState.redoStack.pop();
    drawingState.history.push(op);
    io.emit('end-stroke', op);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected', socket.id);
    socket.broadcast.emit('user-left', { id: socket.id });
    io.emit('users', getUsers());
  });
});

function getUsers() {
  const clients = Array.from(io.sockets.sockets.values());
  return clients.map(s => ({ id: s.id, color: s.data.color || '#000000' }));
}

function generateId(){
  return Math.random().toString(36).slice(2,9);
}

const PORT = process.env.PORT || 5000;
server.listen(PORT, ()=> console.log('Server listening on', PORT));
