import { useEffect, useRef, useState } from 'react';

function Board({ squares, onPlay }) {
  const canvasRef = useRef(null);

  const rows = 6;
  const cols = 7;
  const size = 400;
  const cellSize = size / cols;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, size, size);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.strokeRect(c * cellSize, r * cellSize, cellSize, cellSize);

        const centerX = c * cellSize + cellSize / 2;
        const centerY = r * cellSize + cellSize / 2;

        ctx.beginPath();
        ctx.arc(centerX, centerY, cellSize / 3, 0, 2 * Math.PI);

        if (squares[r][c] === "R") {
          ctx.fillStyle = "red";
        } else if (squares[r][c] === "Y") {
          ctx.fillStyle = "yellow";
        } else {
          ctx.fillStyle = "black";
        }
        ctx.fill();
      }
    }
  }, [squares]);

  function handleClick(e) {
    if (calculateWinner(squares)) {
      return;
    }

    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const col = Math.floor(x / cellSize);
    const clickedRow = Math.floor(y / cellSize);

    if (clickedRow < 0 || clickedRow >= rows || col < 0 || col >= cols) {
      return;
    }

    const nextPlayer = getNextPlayer(squares);
    const nextSquares = squares.map((row) => [...row]);

    for (let row = rows - 1; row >= 0; row--) {
      if (nextSquares[row][col] === null) {
        nextSquares[row][col] = nextPlayer;
        onPlay(nextSquares);
        return;
      }
    }
  }

  const winner = calculateWinner(squares);

  let status;

  if (winner === "R") {
    status = "Winner: Red";
  } else if (winner === "Y") {
    status = "Winner: Yellow";
  } else if (getNextPlayer(squares) === "R") {
    status = "Next player: Red";
  } else {
    status = "Next player: Yellow";
  }

  return (
    <>
      <div className="status">{status}</div>

      <canvas
        ref={canvasRef}
        width={size}
        height={360}
        onClick={handleClick}
        style={{ border: "1px solid black" }}
      />
    </>
  );
}

export default function Game() {
  const emptyBoard = [
    [null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null]
  ];
  const [history, setHistory] = useState([emptyBoard]);
  const [currentMove, setCurrentMove] = useState(0);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    loadGame();
  }, []);

  function loadGame() {
    fetch("/game", {
      credentials: "include"
    })
      .then((response) => {
        if (!response.ok) {
          return;
        }

        setLoggedIn(true);
        return response.json();
      })
      .then((data) => {
        if (data) {
          setHistory(data.history);
          setCurrentMove(data.currentMove);
        }
      });
  }

  function createAccount() {
    if (!email || !password) {
      alert("Please enter both an email and password");
      return;
    }

    fetch("/register", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: email,
        password: password,
      }),
    })
      .then((response) => response.text())
      .then((data) => {
        alert(data);
      });
  }

  function handleLogin() {
    if (!email || !password) {
      alert("Please enter both an email and password");
      return;
    }

    fetch("/login", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: email,
        password: password,
      }),
    })
      .then((response) => response.text())
      .then((data) => {
        alert(data);

        if (data === "Logged in") {
          setLoggedIn(true);
          loadGame();
        }
      });
  }

  const currentSquares = history[currentMove] || emptyBoard;


  //saves a new board state after each move
  function handlePlay(nextSquares) {
    const nextHistory = [nextSquares];
  
    setHistory(nextHistory);
    setCurrentMove(0);
  
    fetch("/game", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        history: nextHistory,
        currentMove: 0,
      }),
    });
  }


  //resets the game back to empty board
  function resetGame() {
    fetch("/reset", {
      method: "POST",
      credentials: "include",
    })
      .then((response) => response.json())
      .then((data) => {
        setHistory(data.history);
        setCurrentMove(data.currentMove);
      });
  }

  if (!loggedIn) {
    return (
      <div>
        <h1>Login to Play Connect 4</h1>

        <input
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <br>
        </br>

        <input
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <br>
        </br>
        <br>
        </br>

        <button onClick={createAccount}>Create Account</button>
        <p>or</p>
        <button onClick={handleLogin}>Login</button>
      </div>
    );
  }

  return (
    <div>
      <h1>Connect 4</h1>

      <div className="game">
        <div className="game-board">
          <Board squares={currentSquares} onPlay={handlePlay} />
        </div>

        <div className="game-info">
          <button onClick={resetGame}>Reset Game</button>
        </div>
      </div>
    </div>
  );
}

//counts the amount of red and yellow pieces to see who goes next
function getNextPlayer(squares) {
  let redCount = 0;
  let yellowCount = 0;

  for (let r = 0; r < squares.length; r++) {
    for (let c = 0; c < squares[r].length; c++) {
      if (squares[r][c] === "R") {
        redCount++;
      }

      if (squares[r][c] === "Y") {
        yellowCount++;
      }
    }
  }

  if (redCount <= yellowCount) {
    return "R";
  } else {
    return "Y";
  }
}

//checks rows, columns, and diagonals for 4 in a row
function calculateWinner(squares) {

  // check rows
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 4; c++) {
      if (
        squares[r][c] &&
        squares[r][c] === squares[r][c + 1] &&
        squares[r][c] === squares[r][c + 2] &&
        squares[r][c] === squares[r][c + 3]
      ) {
        return squares[r][c];
      }
    }
  }

  // check columns
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 7; c++) {
      if (
        squares[r][c] &&
        squares[r][c] === squares[r + 1][c] &&
        squares[r][c] === squares[r + 2][c] &&
        squares[r][c] === squares[r + 3][c]
      ) {
        return squares[r][c];
      }
    }
  }

  // check diagonal down-right
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      if (
        squares[r][c] &&
        squares[r][c] === squares[r + 1][c + 1] &&
        squares[r][c] === squares[r + 2][c + 2] &&
        squares[r][c] === squares[r + 3][c + 3]
      ) {
        return squares[r][c];
      }
    }
  }

  // check diagonal down-left
  for (let r = 0; r < 3; r++) {
    for (let c = 3; c < 7; c++) {
      if (
        squares[r][c] &&
        squares[r][c] === squares[r + 1][c - 1] &&
        squares[r][c] === squares[r + 2][c - 2] &&
        squares[r][c] === squares[r + 3][c - 3]
      ) {
        return squares[r][c];
      }
    }
  }

  return null;
} 