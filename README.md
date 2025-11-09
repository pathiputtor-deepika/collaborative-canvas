# Collaborative Canvas (Vanilla JS + Node.js + Socket.io)

## Overview
Multi-user collaborative drawing canvas built with raw HTML5 Canvas and Socket.io.
Features:
- Brush & Eraser
- Color & stroke width
- Real-time sync of completed strokes
- Cursor positions for other users
- Global Undo/Redo (server-managed history)
- Clear canvas
- Basic mobile touch support

## Run locally
1. Start server:
```
cd server
npm install
npm start
```
2. Serve client (uses `serve`):
```
cd client
npm install
npx serve -s . -l 3000
```
Open `http://localhost:3000` (and open another tab to test multi-user).

## Notes
- Global undo/redo is implemented by keeping a server-side operation history. Undo triggers a history broadcast, causing clients to redraw from history.
- This is a simple reference implementation; performance may degrade with very large histories.

