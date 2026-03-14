const player = {
    x: 8, // starting grid X
    y: 10, // starting grid Y
    spriteSize: TILE_SIZE,
    isMoving: false,
    moveSpeed: 3, // pixels per frame (3 evenly divides 30px tile size)
    pixelX: 8 * TILE_SIZE,
    pixelY: 10 * TILE_SIZE,
    targetX: 8,
    targetY: 10,
    direction: 'down',
    stepsTaken: 0,
    party: [], // Will hold up to 6 generated monsters
    canHeal: false // restricts healing
};

// Initialize starter monster
player.party.push({
    id: 'starter1',
    name: STARTER_TEMPLATE.name,
    type: STARTER_TEMPLATE.type,
    level: 1,
    kills: 0,
    hp: STARTER_TEMPLATE.baseHp + 2,
    maxHp: STARTER_TEMPLATE.baseHp + 2,
    energy: 20,
    maxEnergy: 20,
    attack: STARTER_TEMPLATE.attack + 1,
    color: STARTER_TEMPLATE.color,
    shape: STARTER_TEMPLATE.shape,
    sizeScale: STARTER_TEMPLATE.sizeScale,
    passive: STARTER_TEMPLATE.passive,
    moves: STARTER_TEMPLATE.moves,
    isStunned: false,
    nextAttackMultiplier: 1.0
});

// Handle Input
const keys = {
    ArrowUp: false,
    ArrowDown: false,
    ArrowLeft: false,
    ArrowRight: false,
    w: false,
    s: false,
    a: false,
    d: false
};

window.addEventListener('keydown', (e) => {
    if (keys.hasOwnProperty(e.key)) keys[e.key] = true;
});

window.addEventListener('keyup', (e) => {
    if (keys.hasOwnProperty(e.key)) keys[e.key] = false;
});

function updatePlayer() {
    if (gameState !== 'EXPLORE') return;

    const targetPixelX = player.targetX * TILE_SIZE;
    const targetPixelY = player.targetY * TILE_SIZE;

    // Check if we are currently exactly at our target tile
    if (player.pixelX === targetPixelX && player.pixelY === targetPixelY) {
        const arrivedThisFrame = player.isMoving;
        player.isMoving = false;
        player.x = player.targetX;
        player.y = player.targetY;

        // Check for encounter in tall grass (only when arriving at a new tile)
        if (arrivedThisFrame && isEncounterZone(tilemap[player.y][player.x])) {
            player.stepsTaken++;
            if (Math.random() < 0.10) { // 10% chance
                console.log("Wild monster appeared!");
                startBattle();
                return; // Stop processing movement if a battle starts
            }
        }

        let dx = 0;
        let dy = 0;

        if (keys.ArrowUp || keys.w) dy = -1;
        else if (keys.ArrowDown || keys.s) dy = 1;
        else if (keys.ArrowLeft || keys.a) dx = -1;
        else if (keys.ArrowRight || keys.d) dx = 1;

        if (dx !== 0 || dy !== 0) {
            // Prevent diagonal movement
            if (dx !== 0 && dy !== 0) dy = 0;

            const newX = player.x + dx;
            const newY = player.y + dy;

            // Face direction
            if (dy === -1) player.direction = 'up';
            else if (dy === 1) player.direction = 'down';
            else if (dx === -1) player.direction = 'left';
            else if (dx === 1) player.direction = 'right';

            // Check boundaries & collisions
            if (newX >= 0 && newX < MAP_WIDTH && newY >= 0 && newY < MAP_HEIGHT) {
                const tileIndex = tilemap[newY][newX];

                // Check for trainer collision
                const trainer = TRAINERS.find(t => t.x === newX && t.y === newY);
                if (trainer) {
                    interactWithTrainer(trainer);
                    return; // Prevent movement into trainer
                }

                // Check for gate collision
                if ([TILES.GATE_FOREST, TILES.GATE_DESERT, TILES.GATE_MOUNTAIN, TILES.GATE_CAVE].includes(tileIndex)) {
                    const bypassCheat = document.getElementById('cheat-bypass-gates') && document.getElementById('cheat-bypass-gates').checked;
                    const currentBiomeNum = Math.floor(player.y / 30) + 1;
                    const trainersInBiome = TRAINERS.filter(t => t.biomeId === currentBiomeNum);
                    const allDefeated = trainersInBiome.length > 0 && trainersInBiome.every(t => t.defeated);

                    // If NOT defeated and NOT bypassing via cheat, block movement
                    if (!allDefeated && !bypassCheat) {
                        if (gameState !== 'DIALOGUE') {
                            gameState = 'DIALOGUE';
                            showOverworldDialogue(`You must defeat all trainers in Biome ${currentBiomeNum} to pass!`);
                        }
                        return; // Prevent movement
                    }
                    // Otherwise, they ARE defeated (or bypassed), so they can walk through the gate's tile space
                }

                // HARD BOUNDARY: block any move that crosses a biome row except through a gate tile, OR if the biome is cleared
                const currentBiomeRow = Math.floor(player.y / 30);
                const nextBiomeRow = Math.floor(newY / 30);
                if (nextBiomeRow !== currentBiomeRow) {
                    const gateTiles = [TILES.GATE_FOREST, TILES.GATE_DESERT, TILES.GATE_MOUNTAIN, TILES.GATE_CAVE];
                    const bypassCheat = document.getElementById('cheat-bypass-gates') && document.getElementById('cheat-bypass-gates').checked;

                    const currentBiomeNum = currentBiomeRow + 1;
                    const trainersInBiome = TRAINERS.filter(t => t.biomeId === currentBiomeNum);
                    const allDefeated = trainersInBiome.length > 0 && trainersInBiome.every(t => t.defeated);

                    if (!bypassCheat && !allDefeated && !gateTiles.includes(tileIndex)) {
                        return; // Not a gate, not bypassed, and not defeated — hard block
                    }
                }

                // Check for Healing Center (LAB)
                if (tileIndex === TILES.LAB) {
                    if (gameState !== 'DIALOGUE') {
                        gameState = 'DIALOGUE';

                        if (!player.canHeal) {
                            showOverworldDialogue("The Restoration Center is recharging. Come back after a battle.");
                        } else {
                            document.getElementById('overworld-text').innerText = "Select ONE monster to fully restore:";
                            document.getElementById('overworld-ui').style.display = 'block';

                            const healingMenu = document.getElementById('healing-menu');
                            healingMenu.style.display = 'flex';
                            healingMenu.innerHTML = ''; // clear

                            player.party.forEach(monster => {
                                const btn = document.createElement('button');
                                btn.className = 'party-btn';
                                btn.innerText = `Lv.${monster.level || 1} ${monster.name} ${monster.hp}/${monster.maxHp}`;

                                if (monster.hp === monster.maxHp && monster.energy === monster.maxEnergy && !monster.isStunned) {
                                    btn.style.opacity = '0.7';
                                }

                                btn.onclick = () => {
                                    monster.hp = monster.maxHp;
                                    monster.energy = monster.maxEnergy;
                                    monster.isStunned = false;
                                    monster.nextAttackMultiplier = 1.0;

                                    player.canHeal = false;
                                    healingMenu.style.display = 'none';

                                    document.getElementById('overworld-text').innerText = `${monster.name} was fully restored!`;
                                    setTimeout(() => {
                                        document.getElementById('overworld-ui').style.display = 'none';
                                        gameState = 'EXPLORE';
                                    }, 2000);
                                };
                                healingMenu.appendChild(btn);
                            });

                            // Add CANCEL button
                            const cancelBtn = document.createElement('button');
                            cancelBtn.className = 'party-btn cancel-btn';
                            cancelBtn.innerText = "CANCEL";
                            cancelBtn.onclick = () => {
                                healingMenu.style.display = 'none';
                                document.getElementById('overworld-ui').style.display = 'none';
                                gameState = 'EXPLORE';
                            };
                            healingMenu.appendChild(cancelBtn);
                        }
                    }
                    return; // Prevent movement onto building
                }

                if (!isSolid(tileIndex)) {
                    player.targetX = newX;
                    player.targetY = newY;
                    player.isMoving = true;
                }
            }
        }
    }

    // IF moving towards a target (which could have just been set above)
    if (player.isMoving || player.pixelX !== player.targetX * TILE_SIZE || player.pixelY !== player.targetY * TILE_SIZE) {
        const tPixelX = player.targetX * TILE_SIZE;
        const tPixelY = player.targetY * TILE_SIZE;

        if (player.pixelX < tPixelX) player.pixelX += player.moveSpeed;
        else if (player.pixelX > tPixelX) player.pixelX -= player.moveSpeed;

        if (player.pixelY < tPixelY) player.pixelY += player.moveSpeed;
        else if (player.pixelY > tPixelY) player.pixelY -= player.moveSpeed;

        // Correct overshoot
        if (Math.abs(player.pixelX - tPixelX) < player.moveSpeed) player.pixelX = tPixelX;
        if (Math.abs(player.pixelY - tPixelY) < player.moveSpeed) player.pixelY = tPixelY;
    }
}

let overworldDialogueTimeout = null;

function showOverworldDialogue(text) {
    if (gameState === 'BATTLE') return; // Safety check: never show overworld dialogue during a battle

    const ui = document.getElementById('overworld-ui');
    const textBox = document.getElementById('overworld-text');
    textBox.innerText = text;
    ui.style.display = 'block';

    if (overworldDialogueTimeout) clearTimeout(overworldDialogueTimeout);

    overworldDialogueTimeout = setTimeout(() => {
        ui.style.display = 'none';
        if (gameState === 'DIALOGUE') gameState = 'EXPLORE';
    }, 3000);
}

function interactWithTrainer(trainer) {
    player.isMoving = false;

    if (trainer.defeated) {
        if (gameState !== 'DIALOGUE') {
            gameState = 'DIALOGUE';
            showOverworldDialogue(`${trainer.name}: I already lost, leave me alone...`);
        }
        return;
    }

    gameState = 'DIALOGUE'; // pause explore
    showOverworldDialogue(`${trainer.name} wants to battle!`);

    if (overworldDialogueTimeout) clearTimeout(overworldDialogueTimeout);
    setTimeout(() => {
        document.getElementById('overworld-ui').style.display = 'none';
        startTrainerBattle(trainer); // Calls to battle.js
    }, 2000);
}
