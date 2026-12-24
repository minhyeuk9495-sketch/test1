const COLS = 10;
const ROWS = 20;
const CELL_SIZE = 24;
const MINI_CELL = 16;
const MAX_GAUGE_LINES = 12;

const PIECE_TYPES = ["I", "O", "T", "S", "Z", "J", "L"];

const SHAPES = {
    I: [
        [0, 0, 0, 0],
        [1, 1, 1, 1],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
    ],
    O: [
        [1, 1],
        [1, 1],
    ],
    T: [
        [0, 1, 0],
        [1, 1, 1],
        [0, 0, 0],
    ],
    S: [
        [0, 1, 1],
        [1, 1, 0],
        [0, 0, 0],
    ],
    Z: [
        [1, 1, 0],
        [0, 1, 1],
        [0, 0, 0],
    ],
    J: [
        [1, 0, 0],
        [1, 1, 1],
        [0, 0, 0],
    ],
    L: [
        [0, 0, 1],
        [1, 1, 1],
        [0, 0, 0],
    ],
};

const COLORS = {
    I: "#22D3EE",
    O: "#FACC15",
    T: "#C084FC",
    S: "#4ADE80",
    Z: "#FB7185",
    J: "#60A5FA",
    L: "#FB923C",
    GARBAGE: "#64748B",
};

const ATTACK_TABLE = [0, 0, 1, 2, 4];

const DIFFICULTY_CONFIG = {
    easy: { dropMs: 750, aiTickMs: 240, mistakeRate: 0.45 },
    normal: { dropMs: 520, aiTickMs: 130, mistakeRate: 0.15 },
    hard: { dropMs: 320, aiTickMs: 65, mistakeRate: 0.02 },
};

function createEmptyBoard() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function cloneMatrix(matrix) {
    return matrix.map((row) => [...row]);
}

function rotateMatrixCW(matrix) {
    const size = matrix.length;
    const rotated = Array.from({ length: size }, () => Array(size).fill(0));
    for (let r = 0; r < size; r += 1) {
        for (let c = 0; c < size; c += 1) {
            rotated[c][size - 1 - r] = matrix[r][c];
        }
    }
    return rotated;
}

function createShuffledBag() {
    const bag = [...PIECE_TYPES];
    for (let i = bag.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    return bag;
}

function createSideState(name) {
    return {
        name,
        board: createEmptyBoard(),
        bag: [],
        nextType: null,
        holdType: null,
        canHold: true,
        current: null,
        score: 0,
        combo: 0,
        pendingGarbage: 0,
        aiTarget: null,
    };
}

function drawNextType(side) {
    if (side.bag.length === 0) {
        side.bag = createShuffledBag();
    }
    return side.bag.pop();
}

function makePiece(type) {
    const matrix = cloneMatrix(SHAPES[type]);
    const x = Math.floor((COLS - matrix[0].length) / 2);
    return { type, matrix, x, y: 0, rotation: 0 };
}

function collides(board, matrix, offsetX, offsetY) {
    for (let r = 0; r < matrix.length; r += 1) {
        for (let c = 0; c < matrix[r].length; c += 1) {
            if (!matrix[r][c]) {
                continue;
            }
            const nx = offsetX + c;
            const ny = offsetY + r;
            if (nx < 0 || nx >= COLS || ny >= ROWS) {
                return true;
            }
            if (ny >= 0 && board[ny][nx] !== null) {
                return true;
            }
        }
    }
    return false;
}

function computeBoardMetrics(board) {
    let aggregateHeight = 0;
    let holes = 0;
    let bumpiness = 0;
    const heights = Array(COLS).fill(0);

    for (let c = 0; c < COLS; c += 1) {
        let blockFound = false;
        for (let r = 0; r < ROWS; r += 1) {
            if (board[r][c] !== null) {
                if (!blockFound) {
                    heights[c] = ROWS - r;
                    blockFound = true;
                }
            } else if (blockFound) {
                holes += 1;
            }
        }
        aggregateHeight += heights[c];
        if (c > 0) {
            bumpiness += Math.abs(heights[c] - heights[c - 1]);
        }
    }
    return { aggregateHeight, holes, bumpiness };
}

function simulatePlacement(board, matrix, x) {
    let y = 0;
    if (collides(board, matrix, x, y)) {
        return null;
    }
    while (!collides(board, matrix, x, y + 1)) {
        y += 1;
    }

    const sim = board.map((row) => [...row]);
    for (let r = 0; r < matrix.length; r += 1) {
        for (let c = 0; c < matrix[r].length; c += 1) {
            if (matrix[r][c] && y + r >= 0) {
                sim[y + r][x + c] = "SIM";
            }
        }
    }

    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r -= 1) {
        if (sim[r].every((cell) => cell !== null)) {
            cleared += 1;
        }
    }

    const { aggregateHeight, holes, bumpiness } = computeBoardMetrics(sim);
    const heuristic = cleared * 120 - aggregateHeight * 1.5 - holes * 8 - bumpiness * 1.8;
    return { heuristic };
}

function chooseAITarget(aiSide, mistakeRate) {
    if (!aiSide.current) {
        return null;
    }
    const candidates = [];
    let matrix = cloneMatrix(SHAPES[aiSide.current.type]);

    for (let rot = 0; rot < 4; rot += 1) {
        for (let x = -2; x < COLS + 2; x += 1) {
            const sim = simulatePlacement(aiSide.board, matrix, x);
            if (sim) {
                candidates.push({ rotation: rot, x, heuristic: sim.heuristic });
            }
        }
        matrix = rotateMatrixCW(matrix);
    }

    if (candidates.length === 0) {
        return null;
    }
    candidates.sort((a, b) => b.heuristic - a.heuristic);

    if (Math.random() < mistakeRate && candidates.length > 1) {
        const poolSize = Math.min(candidates.length, 6);
        const pick = Math.floor(Math.random() * poolSize);
        return candidates[pick];
    }
    return candidates[0];
}

function initTetris() {
    const difficultyEl = document.querySelector("#difficulty");
    const startBtn = document.querySelector("#start-btn");
    const restartBtn = document.querySelector("#restart-btn");
    const statusMessageEl = document.querySelector("#status-message");

    const playerBoardCtx = document.querySelector("#player-board").getContext("2d");
    const aiBoardCtx = document.querySelector("#ai-board").getContext("2d");
    const playerHoldCtx = document.querySelector("#player-hold").getContext("2d");
    const playerNextCtx = document.querySelector("#player-next").getContext("2d");
    const aiNextCtx = document.querySelector("#ai-next").getContext("2d");

    const playerScoreEl = document.querySelector("#player-score");
    const playerComboEl = document.querySelector("#player-combo");
    const aiScoreEl = document.querySelector("#ai-score");
    const playerGarbageFillEl = document.querySelector("#player-garbage-fill");
    const playerGarbageCountEl = document.querySelector("#player-garbage-count");
    const aiGarbageFillEl = document.querySelector("#ai-garbage-fill");
    const aiGarbageCountEl = document.querySelector("#ai-garbage-count");
    const touchBtns = document.querySelectorAll(".btn-touch");

    let phase = "READY";
    let difficulty = difficultyEl.value;
    let player = createSideState("player");
    let ai = createSideState("ai");
    let rafId = null;
    let lastTime = 0;
    let playerDropAcc = 0;
    let aiDropAcc = 0;
    let aiTickAcc = 0;

    function spawnPiece(side) {
        if (!side.nextType) {
            side.nextType = drawNextType(side);
        }
        const type = side.nextType;
        side.nextType = drawNextType(side);
        side.current = makePiece(type);
        side.canHold = true;

        if (collides(side.board, side.current.matrix, side.current.x, side.current.y)) {
            endGame(side === player ? "ai" : "player");
            return false;
        }
        if (side === ai) {
            const cfg = DIFFICULTY_CONFIG[difficulty];
            side.aiTarget = chooseAITarget(side, cfg.mistakeRate);
        }
        return true;
    }

    function applyGarbageLines(side, count) {
        for (let i = 0; i < count; i += 1) {
            const hole = Math.floor(Math.random() * COLS);
            const garbageRow = Array.from({ length: COLS }, (_, idx) =>
                idx === hole ? null : "GARBAGE"
            );
            side.board.shift();
            side.board.push(garbageRow);
        }
    }

    function lockPiece(side, opponent) {
        const { matrix, x, y, type } = side.current;
        for (let r = 0; r < matrix.length; r += 1) {
            for (let c = 0; c < matrix[r].length; c += 1) {
                if (!matrix[r][c]) {
                    continue;
                }
                const by = y + r;
                if (by < 0) {
                    endGame(opponent.name);
                    return;
                }
                side.board[by][x + c] = type;
            }
        }

        let cleared = 0;
        for (let r = ROWS - 1; r >= 0; r -= 1) {
            if (side.board[r].every((cell) => cell !== null)) {
                side.board.splice(r, 1);
                side.board.unshift(Array(COLS).fill(null));
                cleared += 1;
                r += 1;
            }
        }

        if (cleared > 0) {
            side.combo += 1;
            const comboBonus = side.combo >= 2 ? Math.min(3, side.combo - 1) : 0;
            const baseAttack = ATTACK_TABLE[Math.min(cleared, 4)];
            const totalAttack = baseAttack + comboBonus;
            side.score += cleared * 100 * side.combo;

            const offset = Math.min(side.pendingGarbage, totalAttack);
            side.pendingGarbage -= offset;
            opponent.pendingGarbage += totalAttack - offset;
        } else {
            side.combo = 0;
            if (side.pendingGarbage > 0) {
                applyGarbageLines(side, side.pendingGarbage);
                side.pendingGarbage = 0;
            }
        }

        if (phase === "PLAYING") {
            spawnPiece(side);
        }
    }

    function movePiece(side, dx, dy) {
        if (!side.current) {
            return false;
        }
        const { matrix, x, y } = side.current;
        if (!collides(side.board, matrix, x + dx, y + dy)) {
            side.current.x += dx;
            side.current.y += dy;
            return true;
        }
        return false;
    }

    function rotatePiece(side) {
        if (!side.current) {
            return false;
        }
        const rotated = rotateMatrixCW(side.current.matrix);
        const kicks = [0, -1, 1];
        for (const kick of kicks) {
            if (!collides(side.board, rotated, side.current.x + kick, side.current.y)) {
                side.current.matrix = rotated;
                side.current.x += kick;
                side.current.rotation = (side.current.rotation + 1) % 4;
                return true;
            }
        }
        return false;
    }

    function hardDrop(side, opponent) {
        if (!side.current) {
            return;
        }
        while (movePiece(side, 0, 1)) {
            side.score += 2;
        }
        lockPiece(side, opponent);
    }

    function holdPiece(side) {
        if (!side.current || !side.canHold) {
            return;
        }
        const currentType = side.current.type;
        if (side.holdType) {
            const swapType = side.holdType;
            side.holdType = currentType;
            side.current = makePiece(swapType);
        } else {
            side.holdType = currentType;
            spawnPiece(side);
        }
        side.canHold = false;
    }

    function getGhostY(side) {
        let gy = side.current.y;
        while (!collides(side.board, side.current.matrix, side.current.x, gy + 1)) {
            gy += 1;
        }
        return gy;
    }

    function drawCell(ctx, x, y, size, color, alpha = 1) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
        ctx.restore();
    }

    function drawBoard(ctx, side, showGhost) {
        ctx.fillStyle = "#070B1A";
        ctx.fillRect(0, 0, COLS * CELL_SIZE, ROWS * CELL_SIZE);

        ctx.strokeStyle = "#111A33";
        ctx.lineWidth = 1;
        for (let r = 0; r <= ROWS; r += 1) {
            ctx.beginPath();
            ctx.moveTo(0, r * CELL_SIZE);
            ctx.lineTo(COLS * CELL_SIZE, r * CELL_SIZE);
            ctx.stroke();
        }
        for (let c = 0; c <= COLS; c += 1) {
            ctx.beginPath();
            ctx.moveTo(c * CELL_SIZE, 0);
            ctx.lineTo(c * CELL_SIZE, ROWS * CELL_SIZE);
            ctx.stroke();
        }

        for (let r = 0; r < ROWS; r += 1) {
            for (let c = 0; c < COLS; c += 1) {
                const cell = side.board[r][c];
                if (cell) {
                    drawCell(ctx, c, r, CELL_SIZE, COLORS[cell]);
                }
            }
        }

        if (side.current) {
            const { matrix, x, y, type } = side.current;
            if (showGhost) {
                const ghostY = getGhostY(side);
                for (let r = 0; r < matrix.length; r += 1) {
                    for (let c = 0; c < matrix[r].length; c += 1) {
                        if (matrix[r][c] && ghostY + r >= 0) {
                            drawCell(ctx, x + c, ghostY + r, CELL_SIZE, COLORS[type], 0.25);
                        }
                    }
                }
            }
            for (let r = 0; r < matrix.length; r += 1) {
                for (let c = 0; c < matrix[r].length; c += 1) {
                    if (matrix[r][c] && y + r >= 0) {
                        drawCell(ctx, x + c, y + r, CELL_SIZE, COLORS[type], 1);
                    }
                }
            }
        }
    }

    function drawMiniPiece(ctx, type) {
        ctx.fillStyle = "#070B1A";
        ctx.fillRect(0, 0, 80, 80);
        if (!type) {
            return;
        }
        const matrix = SHAPES[type];
        const size = matrix.length;
        const offsetX = (80 - size * MINI_CELL) / 2;
        const offsetY = (80 - size * MINI_CELL) / 2;

        ctx.fillStyle = COLORS[type];
        for (let r = 0; r < size; r += 1) {
            for (let c = 0; c < size; c += 1) {
                if (matrix[r][c]) {
                    ctx.fillRect(
                        offsetX + c * MINI_CELL + 1,
                        offsetY + r * MINI_CELL + 1,
                        MINI_CELL - 2,
                        MINI_CELL - 2
                    );
                }
            }
        }
    }

    function updateGauge(fillEl, countEl, lines) {
        const pct = Math.min(100, (lines / MAX_GAUGE_LINES) * 100);
        fillEl.style.height = `${pct}%`;
        countEl.textContent = String(lines);
    }

    function renderAll() {
        drawBoard(playerBoardCtx, player, true);
        drawBoard(aiBoardCtx, ai, false);
        drawMiniPiece(playerHoldCtx, player.holdType);
        drawMiniPiece(playerNextCtx, player.nextType);
        drawMiniPiece(aiNextCtx, ai.nextType);

        playerScoreEl.textContent = String(player.score);
        playerComboEl.textContent = String(player.combo);
        aiScoreEl.textContent = String(ai.score);

        updateGauge(playerGarbageFillEl, playerGarbageCountEl, player.pendingGarbage);
        updateGauge(aiGarbageFillEl, aiGarbageCountEl, ai.pendingGarbage);
    }

    function updateControlState() {
        const isReady = phase === "READY";
        const isPlaying = phase === "PLAYING";
        const isOver = phase === "GAME_OVER";

        difficultyEl.disabled = !isReady;
        startBtn.disabled = !isReady;
        restartBtn.disabled = !isOver;
        touchBtns.forEach((btn) => {
            btn.disabled = !isPlaying;
        });
    }

    function endGame(winner) {
        phase = "GAME_OVER";
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        statusMessageEl.classList.remove("win", "lose");
        if (winner === "player") {
            statusMessageEl.textContent = "승리했습니다! (AI KO)";
            statusMessageEl.classList.add("win");
        } else {
            statusMessageEl.textContent = "패배했습니다! (플레이어 KO)";
            statusMessageEl.classList.add("lose");
        }
        updateControlState();
        renderAll();
    }

    function stepAI() {
        if (!ai.current || !ai.aiTarget) {
            return;
        }
        if (ai.current.rotation !== ai.aiTarget.rotation) {
            if (!rotatePiece(ai)) {
                ai.aiTarget.rotation = ai.current.rotation;
            }
            return;
        }
        if (ai.current.x < ai.aiTarget.x) {
            if (!movePiece(ai, 1, 0)) {
                ai.aiTarget.x = ai.current.x;
            }
            return;
        }
        if (ai.current.x > ai.aiTarget.x) {
            if (!movePiece(ai, -1, 0)) {
                ai.aiTarget.x = ai.current.x;
            }
            return;
        }
        hardDrop(ai, player);
    }

    function gameLoop(timestamp) {
        if (phase !== "PLAYING") {
            return;
        }
        const dt = lastTime ? timestamp - lastTime : 0;
        lastTime = timestamp;
        const cfg = DIFFICULTY_CONFIG[difficulty];

        playerDropAcc += dt;
        if (playerDropAcc >= cfg.dropMs) {
            playerDropAcc = 0;
            if (!movePiece(player, 0, 1)) {
                lockPiece(player, ai);
            }
        }

        aiDropAcc += dt;
        if (aiDropAcc >= cfg.dropMs) {
            aiDropAcc = 0;
            if (phase === "PLAYING" && !movePiece(ai, 0, 1)) {
                lockPiece(ai, player);
            }
        }

        aiTickAcc += dt;
        if (aiTickAcc >= cfg.aiTickMs) {
            aiTickAcc = 0;
            if (phase === "PLAYING") {
                stepAI();
            }
        }

        renderAll();
        if (phase === "PLAYING") {
            rafId = requestAnimationFrame(gameLoop);
        }
    }

    function startNewMatch() {
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        difficulty = difficultyEl.value;
        player = createSideState("player");
        ai = createSideState("ai");
        playerDropAcc = 0;
        aiDropAcc = 0;
        aiTickAcc = 0;
        lastTime = 0;

        phase = "PLAYING";
        statusMessageEl.classList.remove("win", "lose");
        statusMessageEl.textContent = "대전 진행 중!";

        if (!spawnPiece(player) || !spawnPiece(ai)) {
            return;
        }
        updateControlState();
        renderAll();
        rafId = requestAnimationFrame(gameLoop);
    }

    function performPlayerAction(action) {
        if (phase !== "PLAYING") {
            return;
        }
        if (action === "left") {
            movePiece(player, -1, 0);
        } else if (action === "right") {
            movePiece(player, 1, 0);
        } else if (action === "down") {
            if (!movePiece(player, 0, 1)) {
                lockPiece(player, ai);
            } else {
                player.score += 1;
            }
        } else if (action === "rotate") {
            rotatePiece(player);
        } else if (action === "hardDrop") {
            hardDrop(player, ai);
        } else if (action === "hold") {
            holdPiece(player);
        }
        renderAll();
    }

    document.addEventListener("keydown", (event) => {
        if (phase !== "PLAYING") {
            return;
        }
        const keyMap = {
            ArrowLeft: "left",
            ArrowRight: "right",
            ArrowDown: "down",
            ArrowUp: "rotate",
            Space: "hardDrop",
            KeyC: "hold",
            ShiftLeft: "hold",
            ShiftRight: "hold",
        };
        const action = keyMap[event.code];
        if (action) {
            event.preventDefault();
            performPlayerAction(action);
        }
    });

    touchBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            performPlayerAction(btn.dataset.action);
        });
    });

    startBtn.addEventListener("click", startNewMatch);
    restartBtn.addEventListener("click", startNewMatch);

    updateControlState();
    renderAll();
}

if (typeof document !== "undefined") {
    initTetris();
}
