const express = require("express");
const http = require("http");
const socketIo = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

app.use(express.static("public"));

let players = {};
let board = ["", "", "", "", "", "", "", "", ""];
let currentTurn = "X";

const winPatterns = [
  [0,1,2],[3,4,5],[6,7,8],
  [0,3,6],[1,4,7],[2,5,8],
  [0,4,8],[2,4,6]
];

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // JOIN GAME
  socket.on("joinGame", (name) => {
    console.log(`Player joined: ${name} (${socket.id})`);

    if (!players.X) {
      players.X = { id: socket.id, name };
      console.log(`${name} assigned as X`);
      socket.emit("assignSymbol", { symbol: "X", name });
    } else if (!players.O) {
      players.O = { id: socket.id, name };
      console.log(`${name} assigned as O`);
      socket.emit("assignSymbol", { symbol: "O", name });
    } else {
      socket.emit("full");
      return;
    }

    console.log("Current Players:", players);

    io.emit("updateBoard", board);
    io.emit("turn", currentTurn);
  });

  // REJOIN GAME
  socket.on("rejoinGame", ({ name, symbol }) => {
    console.log(`Rejoined: ${name} as ${symbol} (${socket.id})`);

    if (players[symbol]) {
      players[symbol].id = socket.id;
    }

    socket.emit("assignSymbol", { symbol, name });
    socket.emit("updateBoard", board);
    socket.emit("turn", currentTurn);
  });

  // MAKE MOVE
  socket.on("makeMove", ({ index, symbol }) => {
    if (board[index] !== "" || symbol !== currentTurn) return;

    board[index] = symbol;

    const winner = checkWinner();

    if (winner) {
      io.emit("updateBoard", board);
      io.emit("gameOver", winner);
      return;
    }

    currentTurn = currentTurn === "X" ? "O" : "X";

    io.emit("updateBoard", board);
    io.emit("turn", currentTurn);
  });

  // RESTART GAME
  socket.on("restart", () => {
    console.log("Game restarted");

    board = ["", "", "", "", "", "", "", "", ""];
    currentTurn = "X";

    io.emit("updateBoard", board);
    io.emit("turn", currentTurn);
  });

  // DISCONNECT
  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);

    for (let key in players) {
      if (players[key]?.id === socket.id) {
        console.log(`${players[key].name} (${key}) removed`);
        delete players[key];
      }
    }

    console.log("Current Players:", players);
  });

  function checkWinner() {
    for (let pattern of winPatterns) {
      const [a,b,c] = pattern;

      if (board[a] &&
          board[a] === board[b] &&
          board[a] === board[c]) {
        return { result: board[a], winningCombo: pattern };
      }
    }

    if (!board.includes("")) return { result: "Draw" };

    return null;
  }
});
const PORT = process.env.PORT || 3000;

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});