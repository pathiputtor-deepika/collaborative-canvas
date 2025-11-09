# ARCHITECTURE

## Data Flow
- Client draws locally (optimistic).
- When a stroke completes, client sends `end-stroke` with full normalized points to server.
- Server appends operation to history and broadcasts `end-stroke` to all clients.
- Clients draw incoming `end-stroke` operations to update canvas.

## WebSocket Protocol
- `init` -> server sends { id, color, history, users }
- `start-stroke` -> optional progressive drawing
- `stroke-point` -> optional progressive drawing
- `end-stroke` -> server records op and emits to all
- `cursor` -> broadcasts cursor positions
- `clear` -> server clears history and emits
- `undo` -> server pops last op, pushes to redo stack, broadcasts updated `history`
- `redo` -> server pops redo, reinserts into history, emits `end-stroke`

## Undo/Redo Strategy
- Server maintains `history[]` and `redoStack[]`.
- Undo removes last operation globally; server sends new `history` to clients to redraw from scratch.
- This ensures global consistency at the cost of redrawing cost.

## Performance Decisions
- Use normalized coordinates to allow simple resizing.
- Send full stroke data on `end-stroke` to reduce operation complexity.
- Progressive `stroke-point` events are broadcast but not fully used for rendering in this simple implementation.

