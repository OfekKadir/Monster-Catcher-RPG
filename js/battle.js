let playerCreature = null;
let enemyCreature = null;
let currentTrainer = null;

const battleUI = document.getElementById('battle-ui');
const flashOverlay = document.getElementById('battle-flash');
const dialogueText = document.getElementById('dialogue-text');
const actionMenu = document.getElementById('action-menu');

function startBattle() {
    gameState = 'BATTLE';

    // Trigger transition flash
    flashOverlay.style.display = 'block';

    // restart animation
    flashOverlay.classList.remove('flash-anim');
    void flashOverlay.offsetWidth; // trigger reflow
    flashOverlay.classList.add('flash-anim');

    setTimeout(() => {
        battleUI.style.display = 'flex';
        initBattle3D(); // <--- Initialize 3D Arena

        // Reset and animate panels
        document.getElementById('enemy-panel').classList.remove('animated-slide-down');
        document.getElementById('player-panel').classList.remove('animated-slide-up');
        void document.getElementById('enemy-panel').offsetWidth; // trigger reflow
        document.getElementById('enemy-panel').classList.add('animated-slide-down');
        document.getElementById('player-panel').classList.add('animated-slide-up');

        setupBattleStats();
    }, 750); // Show UI halfway through the flash

    setTimeout(() => {
        flashOverlay.style.display = 'none';
        flashOverlay.classList.remove('flash-anim');
    }, 1500);
}

function setupBattleStats() {
    // Generate random wild monster
    enemyCreature = generateWildMonster();
    playerCreature = null; // Do not select yet

    updateBattleUI();

    dialogueText.innerText = `A wild ${enemyCreature.name} appeared!`;
    actionMenu.style.display = 'none';
    document.getElementById('party-menu').style.display = 'none';

    drawBattleSprites();

    setTimeout(() => {
        showSwitchMenu(true, (selectedMonster) => {
            playerCreature = selectedMonster;
            updateBattleUI();
            drawBattleSprites();
            setTimeout(() => {
                playerTurnStart();
            }, 1000);
        });
    }, 2000);
}

function startTrainerBattle(trainer) {
    gameState = 'BATTLE';
    currentTrainer = trainer;

    // Fully heal trainer team
    currentTrainer.team.forEach(m => {
        m.hp = m.maxHp;
        m.energy = 20; // reset to 20
        m.isStunned = false;
        m.nextAttackMultiplier = 1.0;
    });

    flashOverlay.style.display = 'block';
    flashOverlay.classList.remove('flash-anim');
    void flashOverlay.offsetWidth;
    flashOverlay.classList.add('flash-anim');

    setTimeout(() => {
        battleUI.style.display = 'flex';
        initBattle3D(); // <--- Initialize 3D Arena

        document.getElementById('enemy-panel').classList.remove('animated-slide-down');
        document.getElementById('player-panel').classList.remove('animated-slide-up');
        void document.getElementById('enemy-panel').offsetWidth;
        document.getElementById('enemy-panel').classList.add('animated-slide-down');
        document.getElementById('player-panel').classList.add('animated-slide-up');

        setupTrainerBattleStats();
    }, 750);

    setTimeout(() => {
        flashOverlay.style.display = 'none';
        flashOverlay.classList.remove('flash-anim');
    }, 1500);
}

function setupTrainerBattleStats() {
    enemyCreature = currentTrainer.team.find(m => m.hp > 0);
    playerCreature = null;

    // Disable Catch
    document.getElementById('btn-catch').disabled = true;
    document.getElementById('btn-catch').style.opacity = '0.5';

    updateBattleUI();

    dialogueText.innerText = `${currentTrainer.name} sent out ${enemyCreature.name}!`;
    actionMenu.style.display = 'none';
    document.getElementById('party-menu').style.display = 'none';
    document.getElementById('move-menu').style.display = 'none';

    drawBattleSprites();

    setTimeout(() => {
        showSwitchMenu(true, (selectedMonster) => {
            playerCreature = selectedMonster;
            updateBattleUI();
            drawBattleSprites();
            setTimeout(() => {
                playerTurnStart();
            }, 1000);
        });
    }, 2000);
}

function renderSpriteHtml(creature, isPlayer) {
    if (!creature) return "";
    let borderRadius = "10px";
    if (creature.shape === "circle") borderRadius = "50%";
    if (creature.shape === "square") borderRadius = "4px";

    let width = isPlayer ? "80%" : "100%";
    let height = isPlayer ? "80%" : "100%";

    if (creature.shape === "tall") {
        width = isPlayer ? "50%" : "60%";
        height = isPlayer ? "90%" : "110%";
    } else if (creature.shape === "wide") {
        width = isPlayer ? "100%" : "120%";
        height = isPlayer ? "50%" : "60%";
    }

    // Scale down/up
    const scale = creature.sizeScale || 1;

    let innerHtml = "";
    if (!isPlayer) {
        // Front facing eyes
        innerHtml = `
            <div style="position:absolute; top:20%; left:20%; width:20%; height:20%; background:#fff; border-radius:50%;"></div>
            <div style="position:absolute; top:20%; right:20%; width:20%; height:20%; background:#fff; border-radius:50%;"></div>
        `;
    } else {
        // Back facing shadow
        innerHtml = `<div style="position:absolute; top:10%; left:10%; width:80%; height:40%; background:rgba(0,0,0,0.2); border-radius:5px;"></div>`;
    }

    return `<div style="width:${width}; height:${height}; background-color:${creature.color}; border-radius:${borderRadius}; border:4px solid #fff; position:relative; overflow:hidden; transform:scale(${scale}); margin: 0 auto; top: ${isPlayer ? '20%' : '0'}">
        ${innerHtml}
    </div>`;
}

function drawBattleSprites() {
    // Hide HTML sprite containers but optionally keep them for overlay effects
    const enemyContainer = document.getElementById('enemy-sprite-container');
    enemyContainer.innerHTML = '';

    const playerContainer = document.getElementById('player-sprite-container');
    playerContainer.innerHTML = '';

    // Delegate to Three.js engine
    updateBattleSprites3D(playerCreature, enemyCreature);
}

function getXpPercentage(creature) {
    if (!creature || creature.level === undefined) return 0;
    const currentKills = creature.kills || 0;
    const level = creature.level;

    let baseKills = 0;
    if (level > 1) {
        baseKills = ((level - 1) * (level - 1)) + 1;
    }

    const nextLevelKills = (level * level) + 1;
    const killsNeeded = nextLevelKills - baseKills;
    const killsEarned = currentKills - baseKills;

    return Math.max(0, Math.min(100, (killsEarned / killsNeeded) * 100));
}

function getXpText(creature) {
    if (!creature || creature.level === undefined) return "0/2 XP";
    const currentKills = creature.kills || 0;
    const level = creature.level;

    let baseKills = 0;
    if (level > 1) {
        baseKills = ((level - 1) * (level - 1)) + 1;
    }

    const nextLevelKills = (level * level) + 1;
    const killsNeeded = nextLevelKills - baseKills;
    const killsEarned = currentKills - baseKills;

    return `${killsEarned}/${killsNeeded} XP`;
}

function updateBattleUI() {
    if (playerCreature) {
        document.getElementById('player-name').innerText = playerCreature.name;
        document.getElementById('player-level').innerText = `Lv.${playerCreature.level || 1}`;
        document.getElementById('player-hp-text').innerText = `${playerCreature.hp}/${playerCreature.maxHp}`;
        document.getElementById('player-ep-text').innerText = `${playerCreature.energy}/${playerCreature.maxEnergy} EP`;

        const playerHpPercent = Math.max(0, (playerCreature.hp / playerCreature.maxHp) * 100);
        const playerEpPercent = Math.max(0, (playerCreature.energy / playerCreature.maxEnergy) * 100);

        const playerBar = document.getElementById('player-hp');
        playerBar.style.width = `${playerHpPercent}%`;
        if (playerHpPercent < 25) playerBar.style.backgroundColor = '#f84848';
        else if (playerHpPercent < 50) playerBar.style.backgroundColor = '#f8d030';
        else playerBar.style.backgroundColor = '#48f848';

        document.getElementById('player-ep').style.width = `${playerEpPercent}%`;

        const playerXpPercent = getXpPercentage(playerCreature);
        document.getElementById('player-xp').style.width = `${playerXpPercent}%`;
        document.getElementById('player-xp-text').innerText = getXpText(playerCreature);

        document.getElementById('player-panel').style.visibility = 'visible';
    } else {
        document.getElementById('player-panel').style.visibility = 'hidden';
    }

    if (enemyCreature) {
        document.getElementById('enemy-name').innerText = enemyCreature.name;
        document.getElementById('enemy-level').innerText = `Lv.${enemyCreature.level || 1}`;
        document.getElementById('enemy-hp-text').innerText = `${enemyCreature.hp}/${enemyCreature.maxHp}`;
        document.getElementById('enemy-ep-text').innerText = `${enemyCreature.energy}/${enemyCreature.maxEnergy} EP`;

        const enemyHpPercent = Math.max(0, (enemyCreature.hp / enemyCreature.maxHp) * 100);
        const enemyEpPercent = Math.max(0, (enemyCreature.energy / enemyCreature.maxEnergy) * 100);

        const enemyBar = document.getElementById('enemy-hp');
        enemyBar.style.width = `${enemyHpPercent}%`;
        if (enemyHpPercent < 25) enemyBar.style.backgroundColor = '#f84848';
        else if (enemyHpPercent < 50) enemyBar.style.backgroundColor = '#f8d030';
        else enemyBar.style.backgroundColor = '#48f848';

        document.getElementById('enemy-ep').style.width = `${enemyEpPercent}%`;

        const enemyXpPercent = getXpPercentage(enemyCreature);
        document.getElementById('enemy-xp').style.width = `${enemyXpPercent}%`;
        document.getElementById('enemy-xp-text').innerText = getXpText(enemyCreature);

        document.getElementById('enemy-panel').style.visibility = 'visible';
    } else {
        document.getElementById('enemy-panel').style.visibility = 'hidden';
    }
}

// Elemental Advantage Helper
function getTypeMultiplier(moveType, defenderType) {
    if (!TYPE_EFFECTIVENESS[moveType]) return 1.0;

    let multiplier = 1.0;
    // Check if the move is strong against the defender
    if (TYPE_EFFECTIVENESS[moveType].strongAgainst && TYPE_EFFECTIVENESS[moveType].strongAgainst.includes(defenderType)) {
        multiplier *= 2.0;
    }
    // Check if the move is weak against the defender
    if (TYPE_EFFECTIVENESS[moveType].weakTo && TYPE_EFFECTIVENESS[moveType].weakTo.includes(defenderType)) {
        multiplier *= 0.5;
    }
    return multiplier;
}

// Battle Actions
function executePlayerMove(move) {
    if (gameState !== 'BATTLE') return;

    document.getElementById('move-menu').style.display = 'none';

    // Energy check (should already be handled by button disable, but double check)
    if (playerCreature.energy < move.energyCost) return;

    // Deduct energy
    playerCreature.energy -= move.energyCost;
    updateBattleUI();

    dialogueText.innerText = `${playerCreature.name} used ${move.name}!`;

    // Small animation effect
    triggerCameraZoom('player');
    animateAttack3D('player', move.name);

    setTimeout(() => {
        const vfxTarget = (move.effect === "buff" || move.effect === "buff_defense") ? 'player' : 'enemy';
        playVfx(move.name, vfxTarget);
    }, 300); // Wait for camera zoom slightly

    setTimeout(() => {
        // Passives: Quantum Phase
        if (enemyCreature.passive === "Quantum Phase" && move.power > 0) {
            if (Math.random() < 0.20) {
                dialogueText.innerText = `Wild ${enemyCreature.name} phased through the attack using Quantum Phase!`;
                updateBattleUI();

                setTimeout(() => {
                    setTimeout(enemyTurn, 1500);
                }, 1000);
                return; // Early exit, no damage applied
            }
        }

        // Handle Blindness Miss Chance early exit for the player
        if (playerCreature.isBlinded && Math.random() < 0.5) {
            dialogueText.innerText = `${playerCreature.name} missed due to being blinded!`;
            updateBattleUI();
            setTimeout(() => {
                setTimeout(enemyTurn, 1500);
            }, 1000);
            return;
        }

        // Execute move logic
        if (move.effect === "buff") {
            playerCreature.nextAttackMultiplier = 1.5;
            dialogueText.innerText = `${playerCreature.name}'s next attack will be stronger!`;
        } else if (move.effect === "buff_defense") {
            playerCreature.defenseMultiplier = Math.max(0.5, playerCreature.defenseMultiplier - 0.5); // Lower multiplier means taking less damage
            dialogueText.innerText = `${playerCreature.name} massively increased its defense!`;
        } else {
            // Apply damage
            let damage = move.power + playerCreature.attack + Math.floor(Math.random() * 2);

            // Type Advantage Check
            const typeMod = getTypeMultiplier(move.type, enemyCreature.type);
            damage = Math.floor(damage * typeMod);

            let effectivenessText = "";
            if (typeMod > 1.0 && move.power > 0) effectivenessText = "\nIt's super effective!";
            if (typeMod < 1.0 && move.power > 0) effectivenessText = "\nIt's not very effective...";

            // Special Move Damages
            if (move.effect === "binary") {
                if (playerCreature.energy % 2 === 0) {
                    damage = Math.floor(damage * 1.5);
                    console.log("Binary Strike (Even Energy): 1.5x damage!");
                } else {
                    damage = Math.floor(damage * 0.5);
                    console.log("Binary Strike (Odd Energy): 0.5x damage!");
                }
            } else if (move.effect === "compound") {
                if (playerCreature.lastMoveUsed === move.name) {
                    playerCreature.consecutiveMoveCount += 1;
                } else {
                    playerCreature.consecutiveMoveCount = 1;
                }
                const compoundMultiplier = 1 + (playerCreature.consecutiveMoveCount * 0.1); // +10% per consecutive hit
                damage = Math.floor(damage * compoundMultiplier);
                console.log(`Compound Surge multiplier: ${compoundMultiplier}x`);
            } else if (move.effect === "crash") {
                // Market Crash: drain all energy, scale damage
                damage = Math.floor(playerCreature.energy * 3);
                playerCreature.energy = 0; // complete drain happens here since base cost is 0
                console.log(`Market Crash scaled damage: ${damage}`);
            }

            // Record Last Move for next turn tracking
            playerCreature.lastMoveUsed = move.name;

            // Passives: Blaze
            if (playerCreature.passive === "Blaze" && move.type === "fire" && (playerCreature.hp / playerCreature.maxHp) <= 0.3) {
                damage = Math.floor(damage * 1.5);
                console.log("Blaze active!");
            }

            // Apply Buffs & Enemy Defense
            if (playerCreature.nextAttackMultiplier > 1.0) {
                damage = Math.floor(damage * playerCreature.nextAttackMultiplier);
                playerCreature.nextAttackMultiplier = 1.0; // reset
            }

            // Apply enemy defense multiplier (from Ore Shield or Bone Crunch)
            damage = Math.floor(damage * (enemyCreature.defenseMultiplier || 1.0));

            // Actually deal damage
            enemyCreature.hp = Math.max(0, enemyCreature.hp - damage);

            if (effectivenessText) {
                dialogueText.innerText += effectivenessText;
            }

            if (enemyCreature.hp === 0) {
                // track who killed it
                enemyCreature.killedBy = playerCreature.id;
            } else {
                // Apply Move Effects (Debuffs, Statuses)
                if (move.effect === "debuff_defense") {
                    enemyCreature.defenseMultiplier = Math.min(2.0, (enemyCreature.defenseMultiplier || 1.0) + 0.3); // +0.3 means they take 30% MORE damage
                    dialogueText.innerText = `Wild ${enemyCreature.name}'s defense crunched!`;
                } else if (move.effect === "debuff_energy") {
                    enemyCreature.energyDebuffTurns = 2; // Soothing Scent effect
                    dialogueText.innerText = `Wild ${enemyCreature.name}'s energy regeneration slowed!`;
                } else if (move.effect === "sleep") {
                    // Aroma Sleep: 25% chance to sleep for 1 turn
                    if (Math.random() < 0.25) {
                        enemyCreature.sleepTurns = 1;
                        dialogueText.innerText = `Wild ${enemyCreature.name} fell asleep!`;
                    } else {
                        dialogueText.innerText = `But it failed to put Wild ${enemyCreature.name} to sleep!`;
                    }
                } else if (move.effect === "blind") {
                    // Sandstorm: 100% chance to blind for 2 turns
                    enemyCreature.isBlinded = true;
                    enemyCreature.blindTurns = 2; // track duration
                    dialogueText.innerText = `Wild ${enemyCreature.name} was blinded by the sand!`;
                }
            }

            // Passives: Static from Enemy
            if (enemyCreature.hp > 0 && enemyCreature.passive === "Static" && Math.random() < 0.1) {
                playerCreature.isStunned = true;
                dialogueText.innerText = `${playerCreature.name} was paralyzed by Static!`;
                // Add an extra delay here if paralyzed, or handle in next turn.
            }
        }

        updateBattleUI();

        setTimeout(() => {
            if (enemyCreature.hp === 0) {
                setTimeout(winBattle, 1500);
            } else {
                setTimeout(enemyTurn, 1500);
            }
        }, 1000);

    }, 1000);
}

document.getElementById('btn-fight').addEventListener('click', () => {
    if (gameState !== 'BATTLE') return;
    actionMenu.style.display = 'none';

    dialogueText.innerText = "Select a move:";

    const moveMenu = document.getElementById('move-menu');
    moveMenu.style.display = 'flex';
    moveMenu.innerHTML = ''; // clear previous

    // Populate moves
    if (playerCreature.moves) {
        playerCreature.moves.forEach(move => {
            const btnContainer = document.createElement('div');
            btnContainer.style.position = 'relative';
            btnContainer.style.display = 'flex';
            btnContainer.style.alignItems = 'center';
            btnContainer.style.width = '100%';

            const btn = document.createElement('button');
            btn.className = 'party-btn';
            btn.style.flexGrow = '1';

            // Crucuta pack mechanic
            let currentEnergyCost = move.energyCost;
            if (playerCreature.name === 'Crucuta') {
                const hasPackMembers = player.party.filter(m => m.name === 'Crucuta' && m.hp > 0 && m.id !== playerCreature.id).length > 0;
                if (hasPackMembers) {
                    currentEnergyCost = Math.max(0, Math.floor(currentEnergyCost * 0.8)); // 20% discount
                }
            }

            btn.innerText = `${move.name} [${currentEnergyCost} EP]`;

            if (playerCreature.energy < currentEnergyCost) {
                btn.disabled = true;
                btn.style.opacity = '0.5';
                btn.style.cursor = 'not-allowed';
            } else {
                btn.onclick = () => {
                    const dynamicMove = { ...move, energyCost: currentEnergyCost };
                    executePlayerMove(dynamicMove);
                };
            }

            // Info Icon
            const infoIcon = document.createElement('span');
            infoIcon.className = 'move-info-icon';
            infoIcon.innerText = 'i';

            // Tooltip
            const tooltip = document.createElement('div');
            tooltip.className = 'move-tooltip';

            const effectText = move.effect ? move.effect.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase()) : "Damage";
            tooltip.innerHTML = `
                <strong>Type:</strong> ${move.type.toUpperCase()}<br>
                <strong>Power:</strong> ${move.power}<br>
                <strong>Cost:</strong> ${currentEnergyCost} EP<br>
                <strong>Effect:</strong> ${effectText}
            `;

            infoIcon.appendChild(tooltip);

            btnContainer.appendChild(btn);
            btnContainer.appendChild(infoIcon);
            moveMenu.appendChild(btnContainer);
        });
    } else {
        // Fallback basics if no moves defined
        const btn = document.createElement('button');
        btn.className = 'party-btn';
        btn.innerText = `Tackle [2 EP]`;
        btn.onclick = () => executePlayerMove({ name: "Tackle", power: 4, energyCost: 2 });
        moveMenu.appendChild(btn);
    }

    // Add CANCEL button
    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'party-btn cancel-btn';
    cancelBtn.innerText = "CANCEL";
    cancelBtn.onclick = () => {
        moveMenu.style.display = 'none';
        dialogueText.innerText = "What will you do?";
        actionMenu.style.display = 'flex';
    };
    moveMenu.appendChild(cancelBtn);
});

document.getElementById('btn-catch').addEventListener('click', () => {
    if (gameState !== 'BATTLE') return;

    if (currentTrainer) {
        actionMenu.style.display = 'none';
        dialogueText.innerText = "You can't catch a trainer's monster!";
        setTimeout(() => {
            dialogueText.innerText = "What will you do?";
            actionMenu.style.display = 'flex';
        }, 1500);
        return;
    }

    actionMenu.style.display = 'none';

    if (player.party.length >= 6) {
        dialogueText.innerText = "Party is full! Can't catch more.";
        setTimeout(() => {
            dialogueText.innerText = "What will you do?";
            actionMenu.style.display = 'flex';
        }, 1500);
        return;
    }

    dialogueText.innerText = "You threw a Catch-Cube!";

    // Catch formula based on HP% and Level penalty
    const hpPercent = enemyCreature.hp / enemyCreature.maxHp;
    const levelPenalty = 1 - Math.min(0.9, (enemyCreature.level * 0.05)); // -5% per level, max 90% penalty
    const hpBonus = 1.5 * (1 - hpPercent);
    const catchRate = Math.min(1, (0.3 + hpBonus) * levelPenalty);

    const success = Math.random() < catchRate;

    if (typeof animateCatch3D === 'function') {
        animateCatch3D(success, () => {
            if (success) {
                dialogueText.innerText = `Gotcha! ${enemyCreature.name} was caught!`;
                player.party.push({ ...enemyCreature, killedBy: null }); // Add to party

                setTimeout(() => {
                    endBattle();
                }, 2000);
            } else {
                dialogueText.innerText = `Oh no! ${enemyCreature.name} broke free!`;
                // Restore 3D mesh size. If it's a Sprite, we scaled it by 3x previously.
                if (typeof battleEnemyMesh !== 'undefined' && battleEnemyMesh) {
                    if (battleEnemyMesh.isSprite) {
                        battleEnemyMesh.scale.set(3 * enemyCreature.sizeScale, 3 * enemyCreature.sizeScale, 1);
                    } else {
                        battleEnemyMesh.scale.set(1, 1, 1);
                    }
                }
                setTimeout(enemyTurn, 1500);
            }
        });
    } else {
        // Fallback or early return if 3D catching isn't defined
        setTimeout(enemyTurn, 1500);
    }
});

function showSwitchMenu(isForced, onSelectCallback) {
    actionMenu.style.display = 'none';
    if (isForced) {
        dialogueText.innerText = "Choose a monster to send out!";
    } else {
        dialogueText.innerText = "Switch to which monster?";
    }

    const partyMenu = document.getElementById('party-menu');
    partyMenu.style.display = 'flex';
    partyMenu.innerHTML = ''; // clear previous

    // Populate party
    player.party.forEach(monster => {
        const btn = document.createElement('button');
        btn.className = 'party-btn';
        btn.innerText = `Lv.${monster.level || 1} ${monster.name} ${monster.hp}/${monster.maxHp}`;

        if ((playerCreature && monster.id === playerCreature.id) || monster.hp === 0) {
            btn.disabled = true;
            btn.style.opacity = '0.5';
            btn.style.cursor = 'not-allowed';
            if (monster.hp === 0) btn.innerText += " (FNT)";
            else btn.innerText += " (OUT)";
        } else {
            btn.onclick = () => {
                partyMenu.style.display = 'none';
                if (playerCreature && playerCreature.hp > 0) {
                    dialogueText.innerText = `Come back, ${playerCreature.name}! Go, ${monster.name}!`;
                } else {
                    dialogueText.innerText = `Go, ${monster.name}!`;
                }

                // Slight pause before swap
                setTimeout(() => {
                    if (onSelectCallback) onSelectCallback(monster);
                }, 1000);
            };
        }
        partyMenu.appendChild(btn);
    });

    if (!isForced) {
        // Add CANCEL button
        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'party-btn cancel-btn';
        cancelBtn.innerText = "CANCEL";
        cancelBtn.onclick = () => {
            partyMenu.style.display = 'none';
            dialogueText.innerText = "What will you do?";
            actionMenu.style.display = 'flex';
        };
        partyMenu.appendChild(cancelBtn);
    }
}

document.getElementById('btn-switch').addEventListener('click', () => {
    if (gameState !== 'BATTLE') return;

    showSwitchMenu(false, (selectedMonster) => {
        playerCreature = selectedMonster;
        updateBattleUI();
        drawBattleSprites();
        setTimeout(enemyTurn, 1500); // Takes a turn to switch
    });
});

document.getElementById('btn-run').addEventListener('click', () => {
    if (gameState !== 'BATTLE') return;

    if (currentTrainer) {
        actionMenu.style.display = 'none';
        dialogueText.innerText = "You can't run from a trainer battle!";
        setTimeout(() => {
            dialogueText.innerText = "What will you do?";
            actionMenu.style.display = 'flex';
        }, 1500);
        return;
    }

    actionMenu.style.display = 'none';
    dialogueText.innerText = "Got away safely!";

    setTimeout(endBattle, 1500);
});

function handleTurnStartParameters(creature) {
    // Energy Regen (base 3)
    let regenAmount = 3;

    // Apply Energy Debuff if active
    if (creature.energyDebuffTurns > 0) {
        regenAmount -= 1; // Reduces regen by 1 point
        creature.energyDebuffTurns -= 1;
        console.log(`${creature.name} energy regen is debuffed! (${creature.energyDebuffTurns} turns left)`);
    }

    creature.energy = Math.min(creature.maxEnergy, creature.energy + regenAmount);

    // Sleep Status Check
    let isSleeping = false;
    if (creature.sleepTurns > 0) {
        isSleeping = true;
        creature.sleepTurns -= 1;
    }

    // Status clears (stunned wears off at start of turn)
    const wasStunned = creature.isStunned;
    creature.isStunned = false;

    // Blind Status Check
    let isBlinded = false;
    if (creature.blindTurns > 0) {
        isBlinded = true;
        creature.blindTurns -= 1;
        if (creature.blindTurns === 0) {
            creature.isBlinded = false;
        }
    }

    return { isStunned: wasStunned, isSleeping: isSleeping, isBlinded: isBlinded };
}

function handleTurnEndParameters(creature) {
    if (creature.hp > 0 && creature.passive === "Regen") {
        creature.hp = Math.min(creature.maxHp, creature.hp + 2);
        console.log(`${creature.name} regenerated health!`);
    }
}

function enemyTurn() {
    handleTurnEndParameters(playerCreature); // End of player's turn logic

    // Start of enemy turn logic
    const status = handleTurnStartParameters(enemyCreature);
    updateBattleUI();

    if (status.isSleeping) {
        dialogueText.innerText = `Wild ${enemyCreature.name} is fast asleep...`;
        setTimeout(() => {
            handleTurnEndParameters(enemyCreature);
            playerTurnStart();
        }, 1500);
        return;
    }

    if (status.isStunned) {
        dialogueText.innerText = `Wild ${enemyCreature.name} is paralyzed and can't move!`;
        setTimeout(() => {
            handleTurnEndParameters(enemyCreature);
            playerTurnStart();
        }, 1500);
        return;
    }

    // AI Move Selection
    let chosenMove = { name: "Tackle", power: 4, energyCost: 2, effect: null };

    // Handle Blindness Miss Chance early exit for the enemy
    if (status.isBlinded && Math.random() < 0.5) {
        dialogueText.innerText = `Wild ${enemyCreature.name} missed due to being blinded!`;
        updateBattleUI();
        setTimeout(() => {
            handleTurnEndParameters(enemyCreature);
            playerTurnStart();
        }, 1500);
        return;
    }

    if (enemyCreature.moves) {
        // Filter moves the enemy can afford
        const affordableMoves = enemyCreature.moves.filter(m => enemyCreature.energy >= m.energyCost);
        if (affordableMoves.length > 0) {
            chosenMove = affordableMoves[Math.floor(Math.random() * affordableMoves.length)];
        }
    }

    // Enemy rests if no energy for any move
    if (enemyCreature.energy < chosenMove.energyCost) {
        dialogueText.innerText = `Wild ${enemyCreature.name} is resting to regain energy!`;
        setTimeout(() => {
            handleTurnEndParameters(enemyCreature);
            playerTurnStart();
        }, 1500);
        return;
    }

    updateBattleUI();
    dialogueText.innerText = `Wild ${enemyCreature.name} used ${chosenMove.name}!`;

    triggerCameraZoom('enemy');
    animateAttack3D('enemy', chosenMove.name);

    setTimeout(() => {
        const vfxTarget = (chosenMove.effect === "buff" || chosenMove.effect === "buff_defense") ? 'enemy' : 'player';
        playVfx(chosenMove.name, vfxTarget);
    }, 300);

    setTimeout(() => {
        // Passives: Quantum Phase from Player
        if (playerCreature.passive === "Quantum Phase" && chosenMove.power > 0) {
            if (Math.random() < 0.20) {
                dialogueText.innerText = `${playerCreature.name} phased through the attack using Quantum Phase!`;
                updateBattleUI();

                setTimeout(() => {
                    handleTurnEndParameters(enemyCreature);
                    playerTurnStart();
                }, 1000);
                return; // Early exit
            }
        }

        if (chosenMove.effect === "buff") {
            enemyCreature.nextAttackMultiplier = 1.5;
            dialogueText.innerText = `Wild ${enemyCreature.name}'s next attack will be stronger!`;
        } else if (chosenMove.effect === "buff_defense") {
            enemyCreature.defenseMultiplier = Math.max(0.5, (enemyCreature.defenseMultiplier || 1.0) - 0.5);
            dialogueText.innerText = `Wild ${enemyCreature.name} massively increased its defense!`;
        } else {
            let damage = chosenMove.power + enemyCreature.attack + Math.floor(Math.random() * 2);

            // Type Advantage Check
            const typeMod = getTypeMultiplier(chosenMove.type, playerCreature.type);
            damage = Math.floor(damage * typeMod);

            let effectivenessText = "";
            if (typeMod > 1.0 && chosenMove.power > 0) effectivenessText = "\nIt's super effective!";
            if (typeMod < 1.0 && chosenMove.power > 0) effectivenessText = "\nIt's not very effective...";

            // Special Move Damages
            if (chosenMove.effect === "binary") {
                if (enemyCreature.energy % 2 === 0) {
                    damage = Math.floor(damage * 1.5);
                } else {
                    damage = Math.floor(damage * 0.5);
                }
            } else if (chosenMove.effect === "compound") {
                if (enemyCreature.lastMoveUsed === chosenMove.name) {
                    enemyCreature.consecutiveMoveCount += 1;
                } else {
                    enemyCreature.consecutiveMoveCount = 1;
                }
                const compoundMultiplier = 1 + (enemyCreature.consecutiveMoveCount * 0.1);
                damage = Math.floor(damage * compoundMultiplier);
            } else if (chosenMove.effect === "crash") {
                damage = Math.floor(enemyCreature.energy * 3);
                enemyCreature.energy = 0;
            }

            enemyCreature.lastMoveUsed = chosenMove.name;

            // Passives: Blaze
            if (enemyCreature.passive === "Blaze" && chosenMove.type === "fire" && (enemyCreature.hp / enemyCreature.maxHp) <= 0.3) {
                damage = Math.floor(damage * 1.5);
            }

            // Apply Buffs & Player Defense
            if (enemyCreature.nextAttackMultiplier > 1.0) {
                damage = Math.floor(damage * enemyCreature.nextAttackMultiplier);
                enemyCreature.nextAttackMultiplier = 1.0;
            }

            damage = Math.floor(damage * (playerCreature.defenseMultiplier || 1.0));

            playerCreature.hp = Math.max(0, playerCreature.hp - damage);

            if (effectivenessText) {
                dialogueText.innerText += effectivenessText;
            }

            // Apply Move Effects (Debuffs, Statuses)
            if (playerCreature.hp > 0) {
                if (chosenMove.effect === "debuff_defense") {
                    playerCreature.defenseMultiplier = Math.min(2.0, (playerCreature.defenseMultiplier || 1.0) + 0.3);
                    dialogueText.innerText = `${playerCreature.name}'s defense crunched!`;
                } else if (chosenMove.effect === "debuff_energy") {
                    playerCreature.energyDebuffTurns = 2;
                    dialogueText.innerText = `${playerCreature.name}'s energy regeneration slowed!`;
                } else if (chosenMove.effect === "sleep") {
                    if (Math.random() < 0.25) {
                        playerCreature.sleepTurns = 1;
                        dialogueText.innerText = `${playerCreature.name} fell asleep!`;
                    } else {
                        dialogueText.innerText = `But it failed to put ${playerCreature.name} to sleep!`;
                    }
                } else if (chosenMove.effect === "blind") {
                    playerCreature.isBlinded = true;
                    playerCreature.blindTurns = 2;
                    dialogueText.innerText = `${playerCreature.name} was blinded by the sand!`;
                }
            }

            // Passives: Static from Player
            if (playerCreature.passive === "Static" && Math.random() < 0.1) {
                enemyCreature.isStunned = true;
                dialogueText.innerText = `Wild ${enemyCreature.name} was paralyzed by Static!`;
            }
        }

        updateBattleUI();

        if (playerCreature.hp === 0) {
            setTimeout(loseBattle, 1500);
        } else {
            setTimeout(() => {
                handleTurnEndParameters(enemyCreature);
                playerTurnStart();
            }, 1000);
        }
    }, 1000);
}

function playerTurnStart() {
    const status = handleTurnStartParameters(playerCreature);
    updateBattleUI();

    if (status.isSleeping) {
        dialogueText.innerText = `${playerCreature.name} is fast asleep...`;
        setTimeout(() => {
            handleTurnEndParameters(playerCreature);
            enemyTurn(); // passes turn back to enemy
        }, 1500);
        return;
    }

    if (status.isStunned) {
        dialogueText.innerText = `${playerCreature.name} is paralyzed and can't move!`;
        setTimeout(() => {
            handleTurnEndParameters(playerCreature);
            enemyTurn(); // passes turn back to enemy
        }, 1500);
        return;
    }

    dialogueText.innerText = `${playerCreature.name} Lv.${playerCreature.level || 1}, what will you do?`;
    actionMenu.style.display = 'flex';
}


function triggerEvolution(monster) {
    const evolvedSpecies = MONSTER_SPECIES.find(s => s.name === monster.evolution.into);
    if (!evolvedSpecies) return; // Safety: unknown evolved species

    const oldName = monster.name;
    const evolvedName = evolvedSpecies.name;

    dialogueText.innerText = `What?! ${oldName} is evolving!`;
    actionMenu.style.display = 'none';

    // Flash animation: alternate white and original on the player sprite
    let flashes = 0;
    const totalFlashes = 8;
    const flashInterval = setInterval(() => {
        flashPlayerSprite3D(flashes % 2 === 0); // true = flash white, false = restore
        flashes++;
        if (flashes >= totalFlashes) {
            clearInterval(flashInterval);
            flashPlayerSprite3D(false); // restore

            // --- Mutate the live monster in-place ---
            const hpPercent = monster.hp / monster.maxHp;

            monster.name = evolvedSpecies.name;
            monster.type = evolvedSpecies.type;
            monster.color = evolvedSpecies.color;
            monster.shape = evolvedSpecies.shape;
            monster.sizeScale = evolvedSpecies.sizeScale;
            monster.passive = evolvedSpecies.passive;
            monster.image = evolvedSpecies.image || monster.image;
            monster.backImage = evolvedSpecies.backImage || monster.backImage;
            monster.moves = evolvedSpecies.moves;
            monster.evolution = evolvedSpecies.evolution || null;

            // Stat upgrade: use evolved baseHp/attack as a new floor
            monster.maxHp = evolvedSpecies.baseHp + Math.floor(monster.level * 2);
            monster.attack = evolvedSpecies.attack + Math.floor(monster.level * 1.5);
            monster.hp = Math.max(1, Math.round(monster.maxHp * hpPercent)); // keep HP %

            // Refresh the battle sprite and UI
            if (monster.id === playerCreature.id) {
                playerCreature = monster;
                if (typeof updateBattleSprites3D === 'function') {
                    updateBattleSprites3D(playerCreature, enemyCreature);
                }
                updateBattleUI();
            }

            dialogueText.innerText = `${oldName} evolved into ${evolvedName}! 🌟`;
            setTimeout(() => showOverworldDialogue(`${oldName} has evolved into ${evolvedName}!`), 3000);
        }
    }, 300);
}

function winBattle() {
    dialogueText.innerText = `${currentTrainer ? currentTrainer.name + "'s " : "Wild "}${enemyCreature.name} fainted!`;

    let pendingEvolution = null;

    // Grant XP (Kill) to the monster that dealt finishing blow
    if (enemyCreature.killedBy) {
        const killer = player.party.find(m => m.id === enemyCreature.killedBy);
        if (killer && killer.hp > 0) { // must survive
            killer.kills += 1;

            // If the killer is the active creature, update the UI to show the XP bar filling!
            if (killer.id === playerCreature.id) {
                updateBattleUI();
            }

            const requiredKillsForNextLevel = (killer.level * killer.level) + 1;

            if (killer.kills >= requiredKillsForNextLevel) {
                killer.level += 1;
                const hpGain = 3 + Math.floor(Math.random() * 2);
                const atkGain = 2;
                killer.maxHp += hpGain;
                killer.hp += hpGain; // heal slightly on level up
                killer.attack += atkGain;
                console.log(`${killer.name} leveled up to ${killer.level}!`);

                // If it leveled up, wait for the bar to fill before resetting to 0 for the next level
                setTimeout(() => {
                    if (killer.id === playerCreature.id && gameState === 'BATTLE') {
                        updateBattleUI();
                    }
                }, 1000);

                // CHECK EVOLUTION
                if (killer.evolution && killer.level >= killer.evolution.level) {
                    pendingEvolution = killer;
                }
            }
        }
    }

    setTimeout(() => {
        if (currentTrainer) {
            const nextEnemy = currentTrainer.team.find(m => m.hp > 0);
            if (nextEnemy) {
                dialogueText.innerText = `${currentTrainer.name} sent out ${nextEnemy.name}!`;
                enemyCreature = nextEnemy;
                updateBattleUI();
                drawBattleSprites();
                setTimeout(playerTurnStart, 2000);
            } else {
                dialogueText.innerText = `You defeated ${currentTrainer.name}!`;
                currentTrainer.defeated = true;
                if (pendingEvolution) {
                    setTimeout(() => evolveMonster(pendingEvolution, endBattle), 2000);
                } else {
                    setTimeout(endBattle, 2000);
                }
            }
        } else {
            dialogueText.innerText = "You won!";
            if (pendingEvolution) {
                setTimeout(() => evolveMonster(pendingEvolution, endBattle), 2000);
            } else {
                setTimeout(endBattle, 2000);
            }
        }
    }, 1500);
}

function loseBattle() {
    dialogueText.innerText = `${playerCreature.name} fainted!`;
    playerCreature = null; // Target is gone
    updateBattleUI();
    drawBattleSprites();

    setTimeout(() => {
        // Check if party wipe
        const aliveMonsters = player.party.filter(m => m.hp > 0);
        if (aliveMonsters.length === 0) {
            dialogueText.innerText = "You have no more monsters! You blacked out...";
            setTimeout(() => {
                // Reset player to house and heal party
                player.targetX = 8;
                player.targetY = 10;
                player.x = 8;
                player.y = 10;
                player.pixelX = 8 * TILE_SIZE;
                player.pixelY = 10 * TILE_SIZE;
                player.party.forEach(m => m.hp = m.maxHp);
                endBattle();
            }, 2500);
        } else {
            // Forced switch
            showSwitchMenu(true, (selectedMonster) => {
                playerCreature = selectedMonster;
                updateBattleUI();
                drawBattleSprites();

                setTimeout(() => {
                    dialogueText.innerText = `${playerCreature.name} Lv.${playerCreature.level || 1}, what will you do?`;
                    actionMenu.style.display = 'flex';
                }, 1000);
            });
        }
    }, 1500);
}

function endBattle() {
    // Re-enable catch
    document.getElementById('btn-catch').disabled = false;
    document.getElementById('btn-catch').style.opacity = '1';
    currentTrainer = null;

    // Enable Healing map zone
    player.canHeal = true;

    // Fade out effect
    flashOverlay.style.display = 'block';
    flashOverlay.classList.remove('flash-anim');
    void flashOverlay.offsetWidth;
    flashOverlay.classList.add('flash-anim');

    setTimeout(() => {
        battleUI.style.display = 'none';
        document.getElementById('party-menu').style.display = 'none';
    }, 750); // hide UI halfway

    setTimeout(() => {
        flashOverlay.style.display = 'none';
        flashOverlay.classList.remove('flash-anim');
        gameState = 'EXPLORE';
        teardownBattle3D(); // <--- Restore 3D Overworld

        // Clear inputs
        keys.ArrowUp = false;
        keys.ArrowDown = false;
        keys.ArrowLeft = false;
        keys.ArrowRight = false;
        keys.w = false;
        keys.a = false;
        keys.s = false;
        keys.d = false;
        player.isMoving = false;
    }, 1500);
}

/**
 * Spawn CSS VFX particles for a move.
 * @param {string} moveName  – exact move name from MOVES constant
 * @param {string} target    – 'player' | 'enemy'  (for future positional use)
 */
function playVfx(moveName, target) {
    const layer = document.getElementById('vfx-layer');
    if (!layer) return;

    // Target screen position: 'enemy' = top-right, 'player' = bottom-left
    const posX = target === 'enemy' ? '62%' : '23%';
    const posY = target === 'enemy' ? '56%' : '68%';

    // Helper: add a particle div and auto-remove it
    function spawnParticle(className, animName, duration, styles = {}) {
        const el = document.createElement('div');
        el.className = 'vfx-particle ' + className;
        el.style.left = posX;
        el.style.top = posY;
        el.style.position = 'absolute';
        el.style.transform = 'translate(-50%, -50%)';
        Object.assign(el.style, styles);
        el.style.animation = `${animName} ${duration}ms ease-out forwards`;
        layer.appendChild(el);
        setTimeout(() => el.remove(), duration + 100);
    }

    // Helper: full-layer overlay div
    function spawnOverlay(className, animName, duration) {
        const el = document.createElement('div');
        el.className = className;
        el.style.animation = `${animName} ${duration}ms ease-out forwards`;
        layer.appendChild(el);
        setTimeout(() => el.remove(), duration + 100);
    }

    // Helper: screen shake
    function screenShake(dur = 450) {
        const ui = document.getElementById('battle-ui');
        if (!ui) return;
        ui.classList.remove('screen-shake');
        void ui.offsetWidth;
        ui.classList.add('screen-shake');
        setTimeout(() => ui.classList.remove('screen-shake'), dur);
    }

    const mn = moveName; // shorthand

    // ── TACKLE ────────────────────────────────────────────────────────────
    if (mn === 'Tackle') {
        for (let i = 0; i < 4; i++) {
            const angle = -60 + i * 40;
            spawnParticle('vfx-tackle', 'vfx-tackle-anim', 500, {
                marginLeft: `${(i - 1.5) * 18}px`,
                marginTop: `${(i % 2 === 0 ? -16 : 10)}px`,
                '--angle': `${angle}deg`
            });
        }
        setTimeout(() => screenShake(300), 150);
    }

    // ── FOCUS ─────────────────────────────────────────────────────────────
    else if (mn === 'Focus') {
        for (let i = 0; i < 3; i++) {
            spawnParticle('vfx-focus', 'vfx-focus-anim', 800 + i * 200, {
                marginLeft: `${(i - 1) * 10}px`,
                marginTop: `${(i - 1) * 10}px`
            });
        }
    }

    // ── SOOTHING SCENT ────────────────────────────────────────────────────
    else if (mn === 'Soothing Scent') {
        for (let i = 0; i < 14; i++) {
            spawnParticle('vfx-soothing-scent', 'vfx-soothing-scent-anim',
                900 + Math.random() * 500, {
                marginLeft: `${(Math.random() - 0.5) * 120}px`,
                marginTop: `${(Math.random() - 0.5) * 80}px`,
                animationDelay: `${Math.random() * 300}ms`
            });
        }
    }

    // ── AROMA SLEEP ───────────────────────────────────────────────────────
    else if (mn === 'Aroma Sleep') {
        for (let i = 0; i < 10; i++) {
            spawnParticle('vfx-aroma-sleep', 'vfx-aroma-sleep-anim',
                1000 + Math.random() * 400, {
                marginLeft: `${(Math.random() - 0.5) * 100}px`,
                marginTop: `${(Math.random() - 0.5) * 60}px`,
                animationDelay: `${Math.random() * 300}ms`
            });
        }
        // ZZZ text glyphs
        ['Z', 'ZZ', 'ZZZ'].forEach((z, i) => {
            const el = document.createElement('div');
            el.className = 'vfx-particle vfx-zzz';
            el.innerText = z;
            el.style.left = '50%';
            el.style.top = '35%';
            el.style.transform = 'translate(-50%,-50%)';
            el.style.animationDelay = `${i * 250}ms`;
            el.style.animation = `vfx-zzz-anim ${900 + i * 200}ms ease-out forwards`;
            layer.appendChild(el);
            setTimeout(() => el.remove(), 1400 + i * 200);
        });
    }

    // ── BONE CRUNCH ───────────────────────────────────────────────────────
    else if (mn === 'Bone Crunch') {
        const dirs = [[30, -40, 60, 20, -15, 180, 360], [-30, -50, -60, 30, 15, 200, 380], [10, -60, 20, 40, -20, 160, 320], [0, -45, 40, 10, 8, 200, 400]];
        dirs.forEach(([ax, ay, bx, by, cx, r1, r2], i) => {
            spawnParticle('vfx-bone-crunch', 'vfx-bone-crunch-anim', 700, {
                '--tx': `${ax}px`, '--ty': `${ay}px`,
                '--tx2': `${bx}px`, '--ty2': `${by}px`,
                '--rot': `${r1}deg`, '--rot2': `${r2}deg`,
                marginLeft: `${cx}px`
            });
        });
        setTimeout(() => screenShake(400), 200);
    }

    // ── SANDSTORM ─────────────────────────────────────────────────────────
    else if (mn === 'Sandstorm') {
        spawnOverlay('vfx-sand-wall', 'vfx-sand-wall-anim', 1100);
        for (let i = 0; i < 22; i++) {
            const dx = 40 + Math.random() * 80;
            const dy = (Math.random() - 0.5) * 60;
            spawnParticle('vfx-sandstorm', 'vfx-sandstorm-anim', 900, {
                marginLeft: `${(Math.random() - 0.5) * 200}px`,
                marginTop: `${(Math.random() - 0.5) * 100}px`,
                '--dx': `${dx}px`, '--dy': `${dy}px`,
                '--dx2': `${dx * 2}px`, '--dy2': `${dy + 20}px`,
                animationDelay: `${Math.random() * 200}ms`
            });
        }
    }

    // ── ORE SHIELD ────────────────────────────────────────────────────────
    else if (mn === 'Ore Shield') {
        const offsets = [[0, -70], [50, -50], [70, 0], [50, 50], [0, 70], [-50, 50], [-70, 0], [-50, -50]];
        offsets.forEach(([ox, oy], i) => {
            spawnParticle('vfx-ore-shield', 'vfx-ore-shield-anim', 900, {
                '--ox': `${ox}px`, '--oy': `${oy}px`,
                '--ox2': `${ox * 0.4}px`, '--oy2': `${oy * 0.4}px`,
                animationDelay: `${i * 60}ms`
            });
        });
    }

    // ── BINARY STRIKE ─────────────────────────────────────────────────────
    else if (mn === 'Binary Strike') {
        spawnOverlay('vfx-cyber-flash', 'vfx-cyber-flash-anim', 700);
        const angles = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
        angles.forEach((angle, i) => {
            spawnParticle('vfx-binary-strike', 'vfx-binary-strike-anim', 700, {
                '--angle': `${angle}deg`,
                animationDelay: `${i * 20}ms`,
                marginLeft: `${Math.cos(angle * Math.PI / 180) * 30}px`,
                marginTop: `${Math.sin(angle * Math.PI / 180) * 30}px`
            });
        });
        setTimeout(() => screenShake(450), 100);
    }

    // ── COMPOUND SURGE ────────────────────────────────────────────────────
    else if (mn === 'Compound Surge') {
        for (let i = 0; i < 5; i++) {
            spawnParticle('vfx-compound-surge', 'vfx-compound-surge-anim', 800, {
                '--wy': `${-20 - i * 20}px`,
                '--wy2': `${-50 - i * 20}px`,
                marginTop: `${i * 18 - 30}px`,
                animationDelay: `${i * 120}ms`
            });
        }
    }

    // ── MARKET CRASH ──────────────────────────────────────────────────────
    else if (mn === 'Market Crash') {
        // Dollar sign falls in
        spawnParticle('vfx-market-crash', 'vfx-market-crash-anim', 1200, {});
        const el2 = document.createElement('div');
        el2.className = 'vfx-particle vfx-market-crash';
        el2.innerText = '$';
        el2.style.cssText = 'position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);';
        el2.style.animation = 'vfx-market-crash-anim 1200ms ease-out forwards';
        layer.appendChild(el2);
        setTimeout(() => el2.remove(), 1300);

        // Red arrows
        for (let i = 0; i < 5; i++) {
            spawnParticle('vfx-crash-arrow', 'vfx-crash-arrow-anim', 900, {
                marginLeft: `${(i - 2) * 35}px`,
                animationDelay: `${i * 100}ms`
            });
        }
        setTimeout(() => screenShake(500), 300);
    }

    // ── SOLAR BURST ───────────────────────────────────────────────────────
    else if (mn === 'Solar Burst') {
        const angles = [0, 45, 90, 135, 180, 225, 270, 315];
        angles.forEach((angle, i) => {
            spawnParticle('vfx-solar-burst', 'vfx-solar-burst-anim', 1000, {
                '--angle': `${angle}deg`,
                marginLeft: `${Math.cos(angle * Math.PI / 180) * 20}px`,
                marginTop: `${Math.sin(angle * Math.PI / 180) * 20}px`,
                animationDelay: `${i * 50}ms`
            });
        });
        // Central flash
        spawnParticle('vfx-focus', 'vfx-focus-anim', 700, {
            borderColor: '#ffe060',
            boxShadow: '0 0 40px #ffe060, 0 0 80px #ff8000'
        });
    }

    // ── TIDAL WAVE ────────────────────────────────────────────────────────
    else if (mn === 'Tidal Wave') {
        for (let i = 0; i < 4; i++) {
            spawnParticle('vfx-tidal-wave', 'vfx-tidal-wave-anim', 900, {
                marginTop: `${(i - 1.5) * 30}px`,
                animationDelay: `${i * 120}ms`
            });
        }
        setTimeout(() => screenShake(500), 200);
    }

    // ── IRON FORTRESS ─────────────────────────────────────────────────────
    else if (mn === 'Iron Fortress') {
        const xs = [-60, -30, 0, 30, 60, -45, 45];
        xs.forEach((fx, i) => {
            spawnParticle('vfx-iron-fortress', 'vfx-iron-fortress-anim', 900, {
                '--fx': `${fx}px`,
                animationDelay: `${i * 70}ms`
            });
        });
    }

    // ── OVERLOAD ──────────────────────────────────────────────────────────
    else if (mn === 'Overload') {
        spawnOverlay('vfx-cyber-flash', 'vfx-cyber-flash-anim', 800);
        // Radial burst orbs
        for (let i = 0; i < 12; i++) {
            const angle = i * 30;
            spawnParticle('vfx-overload', 'vfx-overload-anim', 900, {
                '--angle': `${angle}deg`,
                marginLeft: `${Math.cos(angle * Math.PI / 180) * 15}px`,
                marginTop: `${Math.sin(angle * Math.PI / 180) * 15}px`,
                animationDelay: `${i * 30}ms`
            });
        }
        // Lightning bolts
        for (let i = 0; i < 8; i++) {
            const angle = i * 45;
            spawnParticle('vfx-bolt', 'vfx-bolt-anim', 700, {
                '--angle': `${angle}deg`,
                transformOrigin: 'center bottom',
                animationDelay: `${i * 40}ms`
            });
        }
        setTimeout(() => screenShake(500), 100);
    }

    // ── DUST STORM ────────────────────────────────────────────────────────
    else if (mn === 'Dust Storm') {
        spawnOverlay('vfx-dust-wall', 'vfx-dust-wall-anim', 1000);
        for (let i = 0; i < 20; i++) {
            const dy = (Math.random() - 0.5) * 120;
            spawnParticle('vfx-dust-storm', 'vfx-dust-storm-anim', 900, {
                '--dy': `${dy}px`,
                '--endx': `${60 + Math.random() * 60}px`,
                '--endx2': `${140 + Math.random() * 80}px`,
                '--dy2': `${dy + (Math.random() - 0.5) * 30}px`,
                marginTop: `${dy}px`,
                animationDelay: `${Math.random() * 250}ms`
            });
        }
        setTimeout(() => screenShake(450), 150);
    }

    // ── FALLBACK (type-based, for any future moves) ────────────────────────
    else {
        for (let i = 0; i < 8; i++) {
            spawnParticle('vfx-tackle', 'vfx-tackle-anim', 500, {
                marginLeft: `${(i - 3.5) * 14}px`,
                marginTop: `${(i % 2 === 0 ? -10 : 10)}px`,
            });
        }
    }
}

function triggerCameraZoom(attacker) {
    // Zoom removed per user request
}

function evolveMonster(monster, callback) {
    const oldName = monster.name;
    const newSpecies = MONSTER_SPECIES.find(s => s.name === monster.evolution.into);
    if (!newSpecies) {
        callback();
        return;
    }

    dialogueText.innerText = `What? ${oldName} is evolving!`;

    // Play evolution flashing animation (from engine.js)
    let isWhite = false;
    const flashInterval = setInterval(() => {
        isWhite = !isWhite;
        if (monster.id === playerCreature.id) {
            flashPlayerSprite3D(isWhite);
        }
    }, 200);

    setTimeout(() => {
        clearInterval(flashInterval);
        if (monster.id === playerCreature.id) {
            flashPlayerSprite3D(false); // reset
        }

        // Mutate monster data
        monster.name = newSpecies.name;
        // Adjust stats slightly to match base values of new form, preserving current HP percentage
        const hpPercent = monster.hp / monster.maxHp;
        monster.maxHp = Math.floor(newSpecies.baseHp + (monster.level * 2.5));
        monster.hp = Math.max(1, Math.floor(monster.maxHp * hpPercent));
        monster.hp += 5; // Heal slightly on evo
        if (monster.hp > monster.maxHp) monster.hp = monster.maxHp;

        monster.attack = Math.floor(newSpecies.attack + (monster.level * 1.8));
        monster.color = newSpecies.color;
        monster.shape = newSpecies.shape;
        monster.sizeScale = newSpecies.sizeScale;
        monster.passive = newSpecies.passive;
        monster.image = newSpecies.image;
        monster.backImage = newSpecies.backImage;
        monster.moves = [...newSpecies.moves]; // Get new moveset
        monster.evolution = newSpecies.evolution || null;

        // If it was active on the field, update 3D immediately
        if (monster.id === playerCreature.id) {
            drawBattleSprites();
            updateBattleUI();
        }

        dialogueText.innerText = `Congratulations! Your ${oldName} evolved into ${monster.name}!`;

        setTimeout(() => {
            callback();
        }, 3000);

    }, 3000);
}
