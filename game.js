// 游戏常量
const TANK_SIZE = 30;
const BULLET_SIZE = 6;
const BULLET_SPEED = 5;
const ENEMY_SPEED = 1;
const PLAYER_SPEED = 3;

// 游戏状态
let gameState = {
    score: 0,
    lives: 3,
    gameOver: false,
    paused: false
};

// 游戏对象
let player = {
    x: 400,
    y: 550,
    angle: 0,
    bullets: []
};

let enemies = [];
let enemyBullets = [];
let walls = [];

// 输入状态
let keys = {};

// 获取DOM元素
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const livesElement = document.getElementById('lives');

// 初始化游戏
function initGame() {
    // 创建墙壁
    createWalls();

    // 创建敌人
    spawnEnemies();

    // 事件监听
    document.addEventListener('keydown', (e) => {
        keys[e.key.toLowerCase()] = true;
        if (e.key === ' ') {
            e.preventDefault();
            shoot();
        }
    });

    document.addEventListener('keyup', (e) => {
        keys[e.key.toLowerCase()] = false;
    });

    // 开始游戏循环
    gameLoop();
}

// 创建墙壁
function createWalls() {
    walls = [
        {x: 100, y: 100, width: 20, height: 100},
        {x: 300, y: 150, width: 20, height: 100},
        {x: 500, y: 200, width: 20, height: 100},
        {x: 200, y: 350, width: 100, height: 20},
        {x: 450, y: 400, width: 100, height: 20}
    ];
}

// 生成敌人
function spawnEnemies() {
    enemies = [];
    for (let i = 0; i < 5; i++) {
        enemies.push({
            x: Math.random() * (canvas.width - TANK_SIZE),
            y: Math.random() * 200,
            angle: Math.random() * Math.PI * 2,
            lastShot: 0,
            health: 1
        });
    }
}

// 玩家射击
function shoot() {
    if (gameState.gameOver || gameState.paused) return;

    player.bullets.push({
        x: player.x + TANK_SIZE / 2,
        y: player.y + TANK_SIZE / 2,
        vx: Math.cos(player.angle) * BULLET_SPEED,
        vy: Math.sin(player.angle) * BULLET_SPEED
    });
}

// 更新游戏状态
function update() {
    if (gameState.gameOver || gameState.paused) return;

    // 更新玩家位置
    updatePlayer();

    // 更新子弹
    updateBullets();

    // 更新敌人
    updateEnemies();

    // 检查碰撞
    checkCollisions();

    // 更新UI
    updateUI();
}

// 更新玩家
function updatePlayer() {
    let newX = player.x;
    let newY = player.y;

    if (keys['w']) {
        newY -= PLAYER_SPEED;
        player.angle = -Math.PI / 2;
    }
    if (keys['s']) {
        newY += PLAYER_SPEED;
        player.angle = Math.PI / 2;
    }
    if (keys['a']) {
        newX -= PLAYER_SPEED;
        player.angle = Math.PI;
    }
    if (keys['d']) {
        newX += PLAYER_SPEED;
        player.angle = 0;
    }

    // 边界检查
    newX = Math.max(0, Math.min(canvas.width - TANK_SIZE, newX));
    newY = Math.max(0, Math.min(canvas.height - TANK_SIZE, newY));

    // 墙壁碰撞检查
    if (!checkWallCollision(newX, newY, TANK_SIZE, TANK_SIZE)) {
        player.x = newX;
        player.y = newY;
    }
}

// 更新子弹
function updateBullets() {
    // 更新玩家子弹
    player.bullets = player.bullets.filter(bullet => {
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;

        // 移除超出边界的子弹
        return bullet.x >= 0 && bullet.x <= canvas.width &&
               bullet.y >= 0 && bullet.y <= canvas.height;
    });

    // 更新敌人子弹
    enemyBullets = enemyBullets.filter(bullet => {
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;

        return bullet.x >= 0 && bullet.x <= canvas.width &&
               bullet.y >= 0 && bullet.y <= canvas.height;
    });
}

// 更新敌人
function updateEnemies() {
    const currentTime = Date.now();

    enemies.forEach(enemy => {
        // 简单AI：向玩家移动
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 0) {
            enemy.x += (dx / distance) * ENEMY_SPEED;
            enemy.y += (dy / distance) * ENEMY_SPEED;
            enemy.angle = Math.atan2(dy, dx);
        }

        // 敌人射击
        if (currentTime - enemy.lastShot > 2000) {
            enemyBullets.push({
                x: enemy.x + TANK_SIZE / 2,
                y: enemy.y + TANK_SIZE / 2,
                vx: Math.cos(enemy.angle) * BULLET_SPEED * 0.8,
                vy: Math.sin(enemy.angle) * BULLET_SPEED * 0.8
            });
            enemy.lastShot = currentTime;
        }
    });
}

// 检查墙壁碰撞
function checkWallCollision(x, y, width, height) {
    for (let wall of walls) {
        if (x < wall.x + wall.width &&
            x + width > wall.x &&
            y < wall.y + wall.height &&
            y + height > wall.y) {
            return true;
        }
    }
    return false;
}

// 检查碰撞
function checkCollisions() {
    // 玩家子弹击中敌人
    player.bullets = player.bullets.filter(bullet => {
        for (let i = enemies.length - 1; i >= 0; i--) {
            const enemy = enemies[i];
            if (bullet.x >= enemy.x && bullet.x <= enemy.x + TANK_SIZE &&
                bullet.y >= enemy.y && bullet.y <= enemy.y + TANK_SIZE) {
                enemies.splice(i, 1);
                gameState.score += 100;
                return false;
            }
        }
        return true;
    });

    // 敌人子弹击中玩家
    enemyBullets = enemyBullets.filter(bullet => {
        if (bullet.x >= player.x && bullet.x <= player.x + TANK_SIZE &&
            bullet.y >= player.y && bullet.y <= player.y + TANK_SIZE) {
            gameState.lives--;
            if (gameState.lives <= 0) {
                gameState.gameOver = true;
            }
            return false;
        }
        return true;
    });

    // 敌人碰撞玩家
    enemies.forEach(enemy => {
        if (Math.abs(enemy.x - player.x) < TANK_SIZE &&
            Math.abs(enemy.y - player.y) < TANK_SIZE) {
            gameState.lives--;
            if (gameState.lives <= 0) {
                gameState.gameOver = true;
            }
        }
    });

    // 重新生成敌人
    if (enemies.length === 0) {
        spawnEnemies();
    }
}

// 更新UI
function updateUI() {
    scoreElement.textContent = gameState.score;
    livesElement.textContent = gameState.lives;
}

// 渲染游戏
function render() {
    // 清空画布
    ctx.fillStyle = '#222';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 绘制墙壁
    ctx.fillStyle = '#666';
    walls.forEach(wall => {
        ctx.fillRect(wall.x, wall.y, wall.width, wall.height);
    });

    // 绘制玩家
    ctx.save();
    ctx.translate(player.x + TANK_SIZE / 2, player.y + TANK_SIZE / 2);
    ctx.rotate(player.angle);
    ctx.fillStyle = '#0f0';
    ctx.fillRect(-TANK_SIZE / 2, -TANK_SIZE / 2, TANK_SIZE, TANK_SIZE);
    ctx.fillStyle = '#0a0';
    ctx.fillRect(0, -3, 15, 6);
    ctx.restore();

    // 绘制敌人
    enemies.forEach(enemy => {
        ctx.save();
        ctx.translate(enemy.x + TANK_SIZE / 2, enemy.y + TANK_SIZE / 2);
        ctx.rotate(enemy.angle);
        ctx.fillStyle = '#f00';
        ctx.fillRect(-TANK_SIZE / 2, -TANK_SIZE / 2, TANK_SIZE, TANK_SIZE);
        ctx.fillStyle = '#a00';
        ctx.fillRect(0, -3, 15, 6);
        ctx.restore();
    });

    // 绘制子弹
    ctx.fillStyle = '#ff0';
    player.bullets.forEach(bullet => {
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, BULLET_SIZE, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.fillStyle = '#f0f';
    enemyBullets.forEach(bullet => {
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, BULLET_SIZE, 0, Math.PI * 2);
        ctx.fill();
    });

    // 游戏结束
    if (gameState.gameOver) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#fff';
        ctx.font = '48px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('游戏结束', canvas.width / 2, canvas.height / 2);
        ctx.font = '24px Arial';
        ctx.fillText('最终分数: ' + gameState.score, canvas.width / 2, canvas.height / 2 + 50);
    }
}

// 游戏循环
function gameLoop() {
    update();
    render();
    requestAnimationFrame(gameLoop);
}

// 开始游戏
initGame();