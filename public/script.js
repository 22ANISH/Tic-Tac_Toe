const socket = io();
const boardDiv = document.getElementById("board");
const status = document.getElementById("status");

let mySymbol = "";
let currentTurn = "";
let playerName = "";
let boardState = ["", "", "", "", "", "", "", "", ""];

// CREATE BOARD
for (let i = 0; i < 9; i++) {
  const cell = document.createElement("div");
  cell.className = "cell";
  cell.onclick = () => makeMove(i);
  boardDiv.appendChild(cell);
}

// REJOIN AFTER REFRESH
window.onload = () => {
  const savedName = localStorage.getItem("playerName");
  const savedSymbol = localStorage.getItem("symbol");

  if (savedName && savedSymbol) {
    playerName = savedName;
    mySymbol = savedSymbol;

    socket.emit("rejoinGame", {
      name: savedName,
      symbol: savedSymbol
    });
  }
};

// JOIN GAME
function joinGame() {
  playerName = document.getElementById("playerName").value;
  if (!playerName) return alert("Enter name");

  socket.emit("joinGame", playerName);
}

// ASSIGN SYMBOL
socket.on("assignSymbol", ({ symbol, name }) => {
  mySymbol = symbol;
  playerName = name;

  localStorage.setItem("playerName", name);
  localStorage.setItem("symbol", symbol);

  status.innerText = `${name}, you are ${symbol}`;
});

// UPDATE BOARD
socket.on("updateBoard", (board) => {
  boardState = board;

  document.querySelectorAll(".cell").forEach((cell, i) => {
    cell.innerText = board[i];
    cell.classList.remove("win");

    if (board[i] !== "") {
      cell.classList.add("taken");
    } else {
      cell.classList.remove("taken");
    }
  });
});

// TURN
socket.on("turn", (turn) => {
  currentTurn = turn;

  status.innerText =
    turn === mySymbol ? "Your Turn 🔥" : "Opponent Turn ⏳";
});

// GAME OVER
socket.on("gameOver", ({ result, winningCombo }) => {
  if (winningCombo) {
    winningCombo.forEach(i => {
      document.querySelectorAll(".cell")[i].classList.add("win");
    });
  }

  setTimeout(() => {
    alert(result === "Draw" ? "Draw 🤝" : `${result} Wins 🎉`);
  }, 200);
});

// RESTART
function restartGame() {
  socket.emit("restart");
}

// MOVE
function makeMove(index) {
  if (!mySymbol) return;
  if (mySymbol !== currentTurn) return;
  if (boardState[index] !== "") return;

  socket.emit("makeMove", { index, symbol: mySymbol });
}