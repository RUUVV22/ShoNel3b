const { asAckError } = require('../game/errors');

function registerSocketHandlers(io, roomManager,stats) {
  function emitRoom(roomCode) {
    const room = roomManager.rooms.get(roomCode);
    if (!room) return;

    try{stats?.observe(room);}catch(e){console.error('Statistics unavailable',e.message);}
    room.players.forEach((player) => {
      if (!player.connected || !player.socketId) return;
      try {
        io.to(player.socketId).emit('state:update', roomManager.serializeFor(roomCode, player.id));
      } catch (error) {
        console.error('Failed to serialize room state:', error);
      }
    });
  }

  roomManager.onAsyncChange = emitRoom;

  io.on('connection', (socket) => {
    const handle = (eventName, action) => {
      socket.on(eventName, (payload = {}, acknowledgement = () => {}) => {
        try {
          const result = action(payload || {});
          acknowledgement({ ok: true, ...result });
        } catch (error) {
          const response = asAckError(error);
          acknowledgement(response);
          socket.emit('action:error', response);
        }
      });
    };

    stats?.connect(socket);
    handle('feedback:rate',payload=>stats.rate(socket,payload));

    const enter = result => {
      for (const id of socket.rooms) {
        if (id !== socket.id && id !== result.roomCode) socket.leave(id);
      }
      socket.join(result.roomCode);
      emitRoom(result.roomCode);
      return result;
    };

    handle('room:create', ({ name, avatar }) => {
      const result = roomManager.createRoom({ name, avatar, socketId: socket.id });
      return enter(result);
    });

    handle('room:join', ({ roomCode, name, avatar }) => {
      const result = roomManager.joinRoom({ roomCode, name, avatar, socketId: socket.id });
      return enter(result);
    });

    handle('room:reconnect', ({ roomCode, sessionToken }) => {
      const active=roomManager.rooms.get(String(roomCode).trim().toUpperCase());
      const previous=active?.selectedGameId==='MAFIA'&&active.players.find(p=>p.sessionToken===sessionToken)?.socketId;
      const result = roomManager.reconnect({ roomCode, sessionToken, socketId: socket.id });
      if(previous&&previous!==socket.id){
        const old=io.sockets.sockets.get(previous);
        old?.leave(result.roomCode);
        old?.emit('mafia:replaced');
      }
      return enter(result);
    });

    handle('room:leave', () => {
      const result = roomManager.leaveRoom(socket.id);
      socket.leave(result.roomCode);
      emitRoom(result.roomCode);
      return {};
    });

    handle('lobby:update-player', ({ playerId, team, role }) => {
      const room = roomManager.updatePlayer({
        socketId: socket.id,
        targetPlayerId: playerId,
        team,
        role,
      });
      emitRoom(room.roomId);
      return {};
    });

    handle('lobby:choose-team', ({ team }) => {
      const room = roomManager.chooseTeam({ socketId: socket.id, team });
      emitRoom(room.roomId);
      return {};
    });

    handle('lobby:remove-player', ({ playerId }) => {
      const { room, removedPlayer } = roomManager.removePlayer({
        socketId: socket.id,
        targetPlayerId: playerId,
      });
      if (removedPlayer.socketId) {
        io.to(removedPlayer.socketId).emit('room:removed', {
          message: 'قام المضيف بإزالتك من الغرفة',
        });
        io.sockets.sockets.get(removedPlayer.socketId)?.leave(room.roomId);
      }
      emitRoom(room.roomId);
      return {};
    });

    handle('lobby:select-game', ({ gameId }) => {
      const room = roomManager.selectGame({ socketId: socket.id, gameId });
      emitRoom(room.roomId);
      return {};
    });

    // Strokes are incremental. Joins and reconnects still get a complete canvas.
    handle('drawing:stroke', payload => {
      const {room, line} = roomManager.drawingStroke(socket.id, payload);
      const {round, turn} = room.gameSession;
      for (const p of room.players) {
        if (p.connected) io.to(p.socketId).emit('drawing:line', {roomId: room.roomId, round, turn, line});
      }
      return {};
    });

    handle('game:action', payload => {
      const room=roomManager.gameAction(socket.id,payload);
      // Do not broadcast timing or even a version change for a secret choice.
      if(room.selectedGameId==='MAFIA'&&['choose','shot','vote'].includes(payload.action)){
        const s=room.gameSession;
        for(const p of room.players){
          if(!p.connected)continue;
          const view=roomManager.serializeFor(room.roomId,p.id);
          if(p.socketId===socket.id||payload.action==='choose'&&s.role==='mob'&&view.mafia.mine?.allies)
            io.to(p.socketId).emit('state:update',view);
        }
        return {};
      }
      emitRoom(room.roomId);
      return {};
    });

    handle('lobby:mystery-character', ({characterId}) => {
      const room=roomManager.selectMysteryCharacter(socket.id,characterId);
      emitRoom(room.roomId);return {};
    });

    handle('game:start', payload => {
      const room = roomManager.startGame(socket.id,payload);
      emitRoom(room.roomId);
      return {};
    });

    handle('game:give-clue', ({ word, count }) => {
      const room = roomManager.giveClue({ socketId: socket.id, word, count });
      emitRoom(room.roomId);
      return {};
    });

    handle('game:select-card', ({ cardId }) => {
      const result = roomManager.selectCard({ socketId: socket.id, cardId });
      emitRoom(result.room.roomId);
      return { revealedType: result.revealedType, turnEnded: result.turnEnded };
    });

    handle('game:end-turn', () => {
      const room = roomManager.endTurn(socket.id);
      emitRoom(room.roomId);
      return {};
    });

    handle('game:restart', () => {
      const room = roomManager.restartGame(socket.id);
      emitRoom(room.roomId);
      return {};
    });

    handle('game:return-lobby', ({confirmed}) => {
      const room = roomManager.returnToLobby(socket.id, confirmed === true);
      emitRoom(room.roomId);
      return {};
    });

    socket.on('disconnect', () => {
      const result = roomManager.disconnect(socket.id);
      if (result) emitRoom(result.roomCode);
    });
  });

  return { emitRoom };
}

module.exports = { registerSocketHandlers };
