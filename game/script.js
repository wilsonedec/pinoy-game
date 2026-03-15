const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// NO SHAKE VARIABLES
let speedMultiplier = 1;
let particlesEnabled = true;
let gameState = 'start';
let isPaused = false;
let score = 0;
let highScore = localStorage.getItem('highScore') || 0;
let gameSpeed = 5;
let frame = 0;

// Player
const player = { x: 120, y: 0, width: 70, height: 90, vy: 0, frame: 0, color: '#00ff88' };
let obstacles = [], coins = [], particles = [];
let layers = {
    stars: [{x: 0, y: 0, speed: 0.2}, {x: 400, y: 200, speed: 0.1}],
    clouds: [{x: 100, y: 100, speed: 1}, {x: 500, y: 150, speed: 0.8}]
};
let groundY = 0;
let keys = {};

// FIXED RESIZE (CSS HANDLES SIZE)
function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
    groundY = canvas.height - 80;
    player.y = groundY - player.height;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// MOBILE ZOOM PREVENTION
document.addEventListener('touchstart', (e) => {
    if (e.touches.length > 1) e.preventDefault();
}, {passive: false});

let lastTouchEnd = 0;
document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouchEnd <= 300) e.preventDefault();
    lastTouchEnd = now;
}, false);

window.visualViewport?.addEventListener('resize', resizeCanvas);

// Input
window.addEventListener('keydown', (e) => keys[e.code] = true);
window.addEventListener('keyup', (e) => keys[e.code] = false);

canvas.addEventListener('touchstart', handleInput, {passive: false});
canvas.addEventListener('click', handleInput);

function handleInput(e) {
    e.preventDefault();
    if (gameState === 'start') return startGame();
    if (gameState !== 'playing' || isPaused) return;
    
    if (player.y + player.height >= groundY - 10) {
        player.vy = -18;
        if (particlesEnabled) createParticles(player.x + player.width/2, player.y + player.height, '#00ff88');
    }
}

function createParticles(x, y, color) {
    for (let i = 0; i < 8; i++) {
        particles.push({
            x, y, vx: (Math.random() - 0.5) * 10,
            vy: Math.random() * -8 - 2, life: 30, maxLife: 30,
            color, size: Math.random() * 4 + 2
        });
    }
}

function updateParticles() {
    particles = particles.filter(p => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.3;
        p.life--; p.alpha = p.life / p.maxLife;
        return p.life > 0;
    });
}

function startGame() {
    gameState = 'playing';
    isPaused = false;
    score = 0; gameSpeed = 5;
    obstacles = []; coins = []; particles = [];
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    gameLoop();
}

function toggleSettings() {
    if (gameState !== 'playing') return;
    isPaused = !isPaused;
    document.getElementById('settingsScreen').classList.toggle('active', isPaused);
}

function resumeGame() {
    isPaused = false;
    document.getElementById('settingsScreen').classList.remove('active');
}

function update() {
    if (isPaused || gameState !== 'playing') return;
    
    frame++;
    updateParticles();

    const speedCurve = Math.log(score / 500 + 1) * 1.5 * speedMultiplier;
    gameSpeed = 5 + speedCurve;
    gameSpeed = Math.min(gameSpeed, 15);

    player.vy += 0.8;
    player.y += player.vy;
    if (player.y > groundY - player.height) {
        player.y = groundY - player.height;
        player.vy = 0;
    }

    player.height = (keys['KeyX'] || keys['ArrowDown']) ? 45 : 90;
    if ((keys['Space'] || keys['ArrowUp']) && player.y >= groundY - player.height) {
        player.vy = -18;
    }
    
    if (frame % 90 === 0) {
        obstacles.push({
            x: canvas.width,
            y: groundY - (Math.random() * 40 + 50),
            width: 35 + Math.random() * 25,
            height: 60 + Math.random() * 40,
            type: Math.random() > 0.5 ? 'spike' : 'block'
        });
    }
    
    if (frame % 150 === 0) {
        coins.push({
            x: canvas.width,
            y: groundY - 120 - Math.random() * 150,
            size: 18, spin: 0, glow: 0
        });
    }

    obstacles.forEach((obs, i) => {
        obs.x -= gameSpeed;
        if (obs.x + obs.width < 0) obstacles.splice(i, 1);
        
        if (obs.x < player.x + player.width - 20 &&
            obs.x + obs.width > player.x + 20 &&
            player.y < obs.y + obs.height &&
            player.y + player.height > obs.y) {
            gameOver();
        }
    });

    coins.forEach((coin, i) => {
        coin.x -= gameSpeed;
        coin.spin += 0.2;
        coin.glow += 0.1;
        if (coin.x + coin.size < 0) coins.splice(i, 1);
        
        const dx = coin.x + coin.size/2 - (player.x + player.width/2);
        const dy = coin.y + coin.size/2 - (player.y + player.height/2);
        if (Math.sqrt(dx*dx + dy*dy) < 40) {
            score += 50;
            if (particlesEnabled) createParticles(coin.x, coin.y, '#ffd700');
            coins.splice(i, 1);
        }
    });

    layers.stars.forEach(layer => {
        layer.x -= layer.speed;
        if (layer.x < -200) layer.x = canvas.width;
    });
    layers.clouds.forEach(layer => {
        layer.x -= layer.speed;
        if (layer.x < -300) layer.x = canvas.width;
    });
    
    score += gameSpeed * 0.1;
    player.frame += 0.2;
}

function draw() {
    ctx.fillStyle = 'rgba(15, 15, 35, 0.08)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // [SAME DRAW CODE - NO CHANGES]
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    layers.stars.forEach(star => {
        ctx.save();
        ctx.translate(star.x, star.y);
        ctx.scale(1 + Math.sin(frame * 0.1) * 0.2, 1 + Math.sin(frame * 0.1) * 0.2);
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            ctx.rotate(Math.PI * 2 / 5);
            ctx.lineTo(0, 0);
            ctx.lineTo(15, 0);
        }
        ctx.fill();
        ctx.restore();
    });
    
    const skyGradient = ctx.createLinearGradient(0, 0, 0, groundY);
    skyGradient.addColorStop(0, '#1a1a3e');
    skyGradient.addColorStop(0.3, '#2a2a5e');
    skyGradient.addColorStop(0.7, '#3a5f7e');
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, canvas.width, groundY);
    
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    layers.clouds.forEach(cloud => {
        ctx.beginPath();
        ctx.arc(cloud.x, cloud.y, 60, 0, Math.PI * 2);
        ctx.arc(cloud.x + 40, cloud.y - 10, 50, 0, Math.PI * 2);
        ctx.arc(cloud.x + 80, cloud.y, 70, 0, Math.PI * 2);
        ctx.fill();
    });
    
    const groundGradient = ctx.createLinearGradient(0, groundY - 50, 0, canvas.height);
    groundGradient.addColorStop(0, '#00ff88');
    groundGradient.addColorStop(1, '#00aa55');
    ctx.fillStyle = groundGradient;
    ctx.fillRect(0, groundY - 30, canvas.width, canvas.height - groundY + 30);

    obstacles.forEach(obs => {
        ctx.save();
        ctx.shadowColor = '#ff4444';
        ctx.shadowBlur = 25;
        ctx.fillStyle = obs.type === 'spike' ? '#ff4444' : '#ff6666';
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
        if (obs.type === 'spike') {
            ctx.fillStyle = '#cc2222';
            ctx.beginPath();
            ctx.moveTo(obs.x + obs.width/2, obs.y);
            ctx.lineTo(obs.x, obs.y + obs.height);
            ctx.lineTo(obs.x + obs.width, obs.y + obs.height);
            ctx.fill();
        }
        ctx.restore();
    });
    
    coins.forEach(coin => {
        ctx.save();
        ctx.shadowColor = '#ffd700';
        ctx.shadowBlur = 20 + Math.sin(coin.glow) * 5;
        ctx.translate(coin.x + coin.size/2, coin.y + coin.size/2);
        ctx.rotate(coin.spin);
        const coinGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, coin.size/2);
        coinGradient.addColorStop(0, '#ffff88');
        coinGradient.addColorStop(0.7, '#ffd700');
        coinGradient.addColorStop(1, '#cc8800');
        ctx.fillStyle = coinGradient;
        ctx.beginPath();
        ctx.arc(0, 0, coin.size/2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });
    
    ctx.save();
    ctx.shadowColor = player.color;
    ctx.shadowBlur = 30;
    ctx.fillStyle = player.color;
    ctx.fillRect(player.x, player.y, player.width, player.height);
    ctx.fillStyle = '#44ffaa';
    ctx.beginPath();
    ctx.arc(player.x + player.width/2, player.y + 20, 25, 0, Math.PI * 2);
    ctx.fill();
    const eyeOffset = Math.sin(frame * 0.3) * 3;
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(player.x + 20 + eyeOffset, player.y + 15, 8, 0, Math.PI * 2);
    ctx.arc(player.x + 45 - eyeOffset, player.y + 15, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.arc(player.x + 22 + eyeOffset, player.y + 17, 4, 0, Math.PI * 2);
    ctx.arc(player.x + 47 - eyeOffset, player.y + 17, 4, 0, Math.PI * 2);
    ctx.fill();
    const legFrame = Math.floor(player.frame % 4);
    ctx.fillStyle = '#00cc66';
    ctx.fillRect(player.x + 15, player.y + player.height - 25, 12, 25);
    ctx.fillRect(player.x + player.width - 27, player.y + player.height - 20 - (legFrame * 2), 12, 25);
    ctx.restore();
    
    if (particlesEnabled) {
        particles.forEach(p => {
            ctx.save();
            ctx.globalAlpha = p.alpha;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 12;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
    }
}

function gameLoop() {
    update();
    draw();
    updateUI();
    if (gameState === 'playing') requestAnimationFrame(gameLoop);
}

function gameOver() {
    gameState = 'gameover';
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('highScore', highScore);
    }
    document.getElementById('finalScore').textContent = Math.floor(score);
    document.getElementById('gameOverScreen').classList.add('active');
}

function updateUI() {
    document.getElementById('score').textContent = Math.floor(score);
    document.getElementById('highScore').textContent = Math.floor(highScore);
    document.getElementById('speed').textContent = Math.floor(gameSpeed);
}

// EVENT LISTENERS
document.getElementById('optionsBtn').onclick = toggleSettings;
document.getElementById('resumeBtn').onclick = resumeGame;
document.getElementById('speedOption').onchange = (e) => speedMultiplier = parseFloat(e.target.value);
document.getElementById('particlesToggle').onchange = (e) => particlesEnabled = e.target.checked;
document.getElementById('startBtn').onclick = startGame;
document.getElementById('restartBtn').onclick = () => {
    document.getElementById('gameOverScreen').classList.remove('active');
    startGame();
};

updateUI();
