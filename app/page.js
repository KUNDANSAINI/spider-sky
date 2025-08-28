"use client";
import { useEffect, useRef, useState } from "react";

export default function GameCanvas() {
  const canvasRef = useRef(null);

  // HUD states
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [lives, setLives] = useState(3);
  const [state, setState] = useState("MENU");

  // Refs
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const stateRef = useRef("MENU");

  // Sounds
  const hitSound = useRef(null);
  const gameOverSound = useRef(null);
  const startSound = useRef(null);
  const bgSound = useRef(null);

  useEffect(() => {
    const savedBest = localStorage.getItem("bestScore");
    if (savedBest) setBest(parseInt(savedBest, 10));

    hitSound.current = new Audio("/sounds/hit.wav");
    gameOverSound.current = new Audio("/sounds/gameover.wav");
    startSound.current = new Audio("/sounds/start.wav");

    bgSound.current = new Audio("/sounds/bg-loop.mp3");
    bgSound.current.loop = true;
    bgSound.current.volume = 0.3;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    let W = (canvas.width = canvas.parentElement.clientWidth);
    let H = (canvas.height = canvas.parentElement.clientHeight);

    let stars = [];
    let player = { x: W / 2, y: H - 100, r: 12 };
    let obstacles = [];
    let keys = {};
    let running = true;

    // Touch control vars
    let touchStartX = null;

    for (let i = 0; i < 100; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        size: Math.random() > 0.7 ? 2 : 1,
        speed: 0.5 + Math.random() * 1.5,
      });
    }

    function drawBackground() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "white";
      stars.forEach((s) => {
        ctx.globalAlpha = 0.6 + Math.sin(Date.now() * 0.001 + s.x) * 0.4;
        ctx.fillRect(s.x, s.y, s.size, s.size);
        s.y += s.speed;
        if (s.y > H) s.y = -2;
      });
      ctx.globalAlpha = 1;
    }

    function drawPlayer() {
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
      ctx.fillStyle = "#4ef1ff";
      ctx.shadowColor = "#4ef1ff";
      ctx.shadowBlur = 20;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.closePath();
    }

    function drawObstacles() {
      obstacles.forEach((o, i) => {
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255,0.2)";
        ctx.fill();
        ctx.closePath();

        let speedMultiplier = 1.5 + scoreRef.current * 0.02;
        o.y += o.baseSpeed * speedMultiplier;

        if (o.y - o.r > H) {
          obstacles.splice(i, 1);
          scoreRef.current++;
          if (scoreRef.current % 5 === 0) setScore(scoreRef.current);
        }

        // Collision
        let dx = player.x - o.x;
        let dy = player.y - o.y;
        let dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < player.r + o.r) {
          obstacles.splice(i, 1);
          hitSound.current?.play();
          livesRef.current -= 1;
          setLives(livesRef.current);

          if (livesRef.current <= 0) {
            gameOverSound.current?.play();
            bgSound.current?.pause();
            stateRef.current = "OVER";
            setState("OVER");
          }
        }
      });
    }

    function loop() {
      if (!running) return;
      drawBackground();

      if (stateRef.current === "PLAY") {
        drawPlayer();
        drawObstacles();

        let speedMultiplier = 1.5 + Math.log2(scoreRef.current + 1) * 0.2;

        // Keyboard
        if (keys["ArrowLeft"] || keys["a"]) player.x -= 6 * speedMultiplier;
        if (keys["ArrowRight"] || keys["d"]) player.x += 6 * speedMultiplier;

        // Clamp
        if (player.x - player.r < 0) player.x = player.r;
        if (player.x + player.r > W) player.x = W - player.r;

        // Spawn obstacle
        if (Math.random() < 0.03) {
          obstacles.push({
            x: Math.random() * (W - 40) + 20,
            y: -20,
            r: 25,
            baseSpeed: 2,
          });
        }
      }
      requestAnimationFrame(loop);
    }

    // Keyboard
    window.addEventListener("keydown", (e) => {
      keys[e.key] = true;
      if (e.key === "r" && stateRef.current === "OVER") startGame();
      if (e.key === "Enter" && stateRef.current === "MENU") startGame();
    });
    window.addEventListener("keyup", (e) => (keys[e.key] = false));

    // Touch Controls
    canvas.addEventListener("touchstart", (e) => {
      touchStartX = e.touches[0].clientX;
    });

    canvas.addEventListener("touchmove", (e) => {
      if (!touchStartX) return;
      let touchX = e.touches[0].clientX;
      let deltaX = touchX - touchStartX;
      player.x += deltaX * 0.3; // sensitivity
      touchStartX = touchX;

      // Clamp
      if (player.x - player.r < 0) player.x = player.r;
      if (player.x + player.r > W) player.x = W - player.r;
    });

    canvas.addEventListener("touchend", () => {
      touchStartX = null;
    });

    function startGame() {
      startSound.current?.play();
      bgSound.current?.play();
      scoreRef.current = 0;
      setScore(0);
      livesRef.current = 3;
      setLives(3);
      stateRef.current = "PLAY";
      setState("PLAY");
    }

    loop();
    return () => {
      running = false;
    };
  }, []);

  useEffect(() => {
    if (score > best) {
      setBest(score);
      localStorage.setItem("bestScore", score.toString());
    }
  }, [score]);

  return (
    <div className="relative w-full lg:max-w-2xl mx-auto h-screen overflow-hidden">
      <canvas ref={canvasRef} className="block w-full h-full"></canvas>

      {/* HUD */}
      {state === "PLAY" && (
        <div className="absolute top-5 left-0 justify-between w-full flex gap-6 text-white font-semibold text-lg px-6">
          <span>Score {score}</span>
          <span>Best {best}</span>
          <span>Lives {lives}</span>
        </div>
      )}

      {/* Menu / Game Over */}
      {state !== "PLAY" && (
        <div className="absolute inset-0 bg-black/60 flex flex-col justify-center items-center text-white">
          <h1 className="text-4xl font-bold">
            {state === "MENU" ? "Spider Sky" : "Game Over"}
          </h1>
          {state === "OVER" && <p className="text-lg">Score: {score}</p>}
          <p className="text-lg">Best: {best}</p>
          <button
            onClick={() => {
              startSound.current?.play();
              bgSound.current?.play();
              scoreRef.current = 0;
              setScore(0);
              livesRef.current = 3;
              setLives(3);
              stateRef.current = "PLAY";
              setState("PLAY");
            }}
            className="mt-4 px-10 py-3 text-xl font-semibold rounded-2xl bg-blue-500 shadow-xl hover:scale-105 transition-all"
          >
            {state === "MENU" ? "Start" : "Restart"}
          </button>
        </div>
      )}
    </div>
  );
}
