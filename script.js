const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// UI Elements
const scoreEl = document.getElementById('score');
const levelEl = document.getElementById('level');
const finalScoreEl = document.getElementById('finalScore');
const finalLevelEl = document.getElementById('finalLevel');
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');

// Game Config
const canvasSize = 600;
const tileCount = 20;
const tileSize = canvasSize / tileCount;

// Game State
let speed = 7; // Frames per second target (approx) - actually controlled by timeout
let score = 0;
let level = 1;
let gameLoopTimeout;
let isGameRunning = false;

// Snake & Food
let snake = [];
let food = { x: 10, y: 10 };
let velocity = { x: 0, y: 0 };
let nextVelocity = { x: 0, y: 0 }; // Buffer input to prevent self-collision on quick turns

// Assets
const headImage = new Image();
headImage.src = 'trump.png'; // Make sure this path is correct

// Audio (Optional - can add placeholders)
// const eatSound = new Audio('eat.mp3');

// Event Listeners
document.addEventListener('keydown', keyDownEvent);
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

function startGame() {
    // Reset State
    snake = [
        { x: 10, y: 10 }, // Head
        { x: 10, y: 11 }, // Body
        { x: 10, y: 12 }  // Tail
    ];
    score = 0;
    level = 1;
    velocity = { x: 0, y: -1 }; // Start moving up
    nextVelocity = { x: 0, y: -1 };
    
    // UI Updates
    scoreEl.innerText = score;
    levelEl.innerText = level;
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    
    placeFood();
    
    isGameRunning = true;
    drawGame();
}

function drawGame() {
    if (!isGameRunning) return;

    changeSnakePosition();
    let result = isGameOver();
    if (result) {
        return gameOver();
    }

    clearScreen();
    checkFoodCollision();
    updateLevel();
    drawFood();
    drawSnake();
    
    // Game Loop Speed Control based on Level
    // Base speed: 150ms. Decrease as level goes up to make it faster.
    // Level 1: 150ms, Level 2: 130ms, etc.
    // Cap at some fast speed e.g. 60ms
    let currentSpeed = Math.max(50, 160 - (level * 15)); 
    
    gameLoopTimeout = setTimeout(drawGame, currentSpeed);
}

function isGameOver() {
    let gameOver = false;

    // Walls
    if (snake[0].x < 0 || snake[0].x >= tileCount || 
        snake[0].y < 0 || snake[0].y >= tileCount) {
        gameOver = true;
    }

    // Self Collision
    // Start checking from index 1 (can't collide with head itself)
    for (let i = 1; i < snake.length; i++) {
        if (snake[0].x === snake[i].x && snake[0].y === snake[i].y) {
            gameOver = true;
            break;
        }
    }

    return gameOver;
}

function gameOver() {
    isGameRunning = false;
    finalScoreEl.innerText = score;
    finalLevelEl.innerText = level;
    gameOverScreen.classList.remove('hidden');
}

function clearScreen() {
    // Create gradient background for grid
    let gradient = ctx.createLinearGradient(0, 0, canvasSize, canvasSize);
    gradient.addColorStop(0, '#000000');
    gradient.addColorStop(1, '#111111');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvasSize, canvasSize);
    
    // Optional: Draw grid lines subtly
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 1;
    for(let i=0; i<tileCount; i++) {
        ctx.beginPath();
        ctx.moveTo(i*tileSize, 0);
        ctx.lineTo(i*tileSize, canvasSize);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, i*tileSize);
        ctx.lineTo(canvasSize, i*tileSize);
        ctx.stroke();
    }
}

function drawSnake() {
    // Draw Body
    for (let i = 1; i < snake.length; i++) {
        let part = snake[i];
        
        // Gradient for body
        let gradient = ctx.createLinearGradient(
            part.x * tileSize, part.y * tileSize, 
            (part.x + 1) * tileSize, (part.y + 1) * tileSize
        );
        gradient.addColorStop(0, '#f59e0b'); // Amber/Orange
        gradient.addColorStop(1, '#b45309');
        
        ctx.fillStyle = gradient;
        
        // Draw rounded rects slightly smaller than tile for segmented look
        const gap = 2;
        ctx.beginPath();
        ctx.roundRect(
            part.x * tileSize + gap, 
            part.y * tileSize + gap, 
            tileSize - gap*2, 
            tileSize - gap*2, 
            8
        );
        ctx.fill();
    }

    // Draw Head
    let head = snake[0];
    
    // Save context to rotate properly
    ctx.save();
    
    // Translate to center of head tile
    let centerX = head.x * tileSize + tileSize / 2;
    let centerY = head.y * tileSize + tileSize / 2;
    ctx.translate(centerX, centerY);
    
    // Rotate based on velocity
    let angle = 0;
    if (velocity.x === 1) angle = 0; // Right
    if (velocity.x === -1) angle = Math.PI; // Left
    if (velocity.y === 1) angle = Math.PI / 2; // Down
    if (velocity.y === -1) angle = -Math.PI / 2; // Up
    
    // If using a face, we might want it upright always, or rotated.
    // Usually rotating snake head looks better.
    // Adjust angle if the image is facing default direction (assume image faces user/forward, so maybe no rotation needed if it's just a face)
    // Actually, let's keep it upright (0 rotation) for a face, unless it looks weird moving sideways.
    // The prompt requested a "Snake face is like a trump".
    // Let's try NO rotation first so the face is always recognizable.
    // Uncomment next line to enable rotation if needed:
    // ctx.rotate(angle);

    // Draw Image
    try {
        if (headImage.complete) {
            ctx.drawImage(headImage, -tileSize/2, -tileSize/2, tileSize, tileSize);
        } else {
            // Fallback if image fails
            ctx.fillStyle = '#ffd700';
            ctx.beginPath();
            ctx.arc(0, 0, tileSize/2 - 2, 0, Math.PI * 2);
            ctx.fill();
        }
    } catch (e) {
        console.error("Image draw error", e);
    }
    
    ctx.restore();
}

function drawFood() {
    // Glowing orb effect
    let centerX = food.x * tileSize + tileSize / 2;
    let centerY = food.y * tileSize + tileSize / 2;
    
    // Glow
    let gradient = ctx.createRadialGradient(centerX, centerY, 2, centerX, centerY, tileSize/1.5);
    gradient.addColorStop(0, '#60a5fa'); // Light blue
    gradient.addColorStop(1, 'rgba(37, 99, 235, 0)'); // Fade out

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(centerX, centerY, tileSize, 0, Math.PI*2);
    ctx.fill();

    // Core
    ctx.fillStyle = '#3b82f6';
    ctx.shadowColor = '#60a5fa';
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(centerX, centerY, tileSize/3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0; // Reset
}

function changeSnakePosition() {
    // Apply buffered velocity
    velocity = { ...nextVelocity };

    let headX = snake[0].x + velocity.x;
    let headY = snake[0].y + velocity.y;

    snake.unshift({ x: headX, y: headY }); // Add new head

    // If not eating, remove tail. If eating, keep tail (snake grows)
    // Note: checkFoodCollision handles the growth logic separately or we do it here?
    // Usually easier to remove tail here, unless collision happens. 
    // Wait, typical logic: moved head. check collision with food at new head pos.
    
    // But checkFoodCollision is called in DrawGame *after* update? 
    // Let's standardise:
    // 1. Calculate new head pos.
    // 2. Check collisions (walls/self).
    // 3. Check food.
    //    If food: don't pop tail.
    //    If no food: pop tail.
    
    // My drawGame calls changeSnakePosition() -> checks isGameOver() -> calls checkFoodCollision().
    // So in changeSnakePosition, I should NOT pop if I'm about to eat?
    // But `food` is at a specific coord.
    
    let ateFood = (headX === food.x && headY === food.y);
    if (!ateFood) {
        snake.pop();
    }
}

function checkFoodCollision() {
    if (snake[0].x === food.x && snake[0].y === food.y) {
        score += 10;
        scoreEl.innerText = score;
        placeFood();
        // Asset sound play here
    }
}

function updateLevel() {
    // Simple level logic: every 50 points
    let newLevel = Math.floor(score / 50) + 1;
    if (newLevel > level) {
        level = newLevel;
        levelEl.innerText = level;
        // Animation or localized effect could go here
    }
}

function placeFood() {
    // Random position avoiding snake body
    let valid = false;
    while (!valid) {
        food.x = Math.floor(Math.random() * tileCount);
        food.y = Math.floor(Math.random() * tileCount);
        
        valid = true;
        for (let part of snake) {
            if (part.x === food.x && part.y === food.y) {
                valid = false;
                break;
            }
        }
    }
}

function keyDownEvent(event) {
    // Update nextVelocity based on key, prevent 180 turns on current axis
    // Use velocity (current moving dir) to check validity
    
    // Up
    if (event.keyCode === 38) {
        if (velocity.y === 1) return; // Can't go up if going down
        nextVelocity = { x: 0, y: -1 };
    }
    // Down
    if (event.keyCode === 40) {
        if (velocity.y === -1) return;
        nextVelocity = { x: 0, y: 1 };
    }
    // Left
    if (event.keyCode === 37) {
        if (velocity.x === 1) return;
        nextVelocity = { x: -1, y: 0 };
    }
    // Right
    if (event.keyCode === 39) {
        if (velocity.x === -1) return;
        nextVelocity = { x: 1, y: 0 };
    }
}
