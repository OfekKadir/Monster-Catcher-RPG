const canvas = document.getElementById('game-canvas');

// --- THREE.JS SETUP ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB); // Sky blue background

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
// Clear color setup
renderer.setClearColor(0x000000, 0); // Fully transparent background


// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(20, 40, 20);
scene.add(dirLight);

// Groups for keeping the scene organized
const mapGroup = new THREE.Group();
scene.add(mapGroup);
const trainerGroup = new THREE.Group();
scene.add(trainerGroup);

// Battle Scene Group (Hidden by default)
const battleGroup = new THREE.Group();
battleGroup.visible = false;
scene.add(battleGroup);

let mapBuilt = false;
let playerMesh = null;
const trainerMeshes = {};
const gateSprites = [];

// Battle 3D elements
let battlePlayerMesh = null;
let battleEnemyMesh = null;
let battleArenaMesh = null;
let battleGridHelper = null;
let battleRotator = null; // for the cool background grid rotation
const healingCrosses = [];
const battleCameraPosition = new THREE.Vector3();
const exploreCameraPosition = new THREE.Vector3();

// ── WEATHER SYSTEM ───────────────────────────────────────────────────────
let weatherParticles = null;      // THREE.Points for current biome weather
let _weatherVelocities = null;    // Float32Array: [vx, vy, vz] per particle
let _lastWeatherBiome = -1;       // avoid recreating particles every frame

// Legacy aliases used by a few call sites (kept for compatibility)
Object.defineProperty(window, 'sandParticles', {
    get() { return weatherParticles; },
    set(v) { weatherParticles = v; }
});

// Resize handler
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

const textureLoader = new THREE.TextureLoader();

const texBgForest = textureLoader.load('assets/textures/bg_forest.png');
const texBgDesert = textureLoader.load('assets/textures/bg_desert.png');
const texBgMountain = textureLoader.load('assets/textures/bg_mountain.png');
const texBgCyber = textureLoader.load('assets/textures/bg_cyber.png');
const texBgOcean = textureLoader.load('assets/textures/bg_ocean.png');

// Floor textures cached globally
const texGrass = textureLoader.load('assets/textures/grass.png');
const texSand = textureLoader.load('assets/textures/sand.png');
const texDirt = textureLoader.load('assets/textures/dirt.png');
const texWater = textureLoader.load('assets/textures/water.png');

// Helper to convert #RRGGBB to 0xRRGGBB
function getColorHex(hexString) {
    if (!hexString) return 0x000000;
    return parseInt(hexString.replace(/^#/, ''), 16);
}

function build3DMap() {
    console.log("Building 3D Map...");

    // Geometries
    const geometryFloor = new THREE.PlaneGeometry(1, 1);
    geometryFloor.rotateX(-Math.PI / 2);

    const geometryBlock = new THREE.BoxGeometry(1, 1, 1);
    geometryBlock.translate(0, 0.5, 0); // Origin at bottom

    const geometryHalf = new THREE.BoxGeometry(1, 0.5, 1);
    geometryHalf.translate(0, 0.25, 0);

    const texGrass = textureLoader.load('assets/textures/grass.png');
    texGrass.magFilter = THREE.NearestFilter;
    const texDirt = textureLoader.load('assets/textures/dirt.png');
    texDirt.magFilter = THREE.NearestFilter;
    const texSand = textureLoader.load('assets/textures/sand.png');
    texSand.magFilter = THREE.NearestFilter;
    const texWater = textureLoader.load('assets/textures/water.png');
    texWater.magFilter = THREE.NearestFilter;

    const floorMats = {
        [TILES.GRASS]: new THREE.MeshLambertMaterial({ map: texGrass }),
        [TILES.DIRT]: new THREE.MeshLambertMaterial({ map: texDirt }),
        [TILES.SAND]: new THREE.MeshLambertMaterial({ map: texSand }),
        [TILES.WATER]: new THREE.MeshLambertMaterial({ map: texWater }),
        [TILES.DEEP_WATER]: new THREE.MeshLambertMaterial({ map: textureLoader.load('assets/textures/ocean_block.png') }), // Now a solid block
        [TILES.CAVE_DIRT]: new THREE.MeshLambertMaterial({ map: texDirt, color: 0x888888 })    // Tinted for cave
    };
    floorMats[TILES.DEEP_WATER].map.magFilter = THREE.NearestFilter;

    const spriteMats = {
        [TILES.TREE]: new THREE.SpriteMaterial({ map: (() => { const t = textureLoader.load('assets/textures/sprite_tree.png'); t.magFilter = THREE.NearestFilter; return t; })(), color: 0xffffff, transparent: true }),
        [TILES.ROCK]: new THREE.SpriteMaterial({ map: (() => { const t = textureLoader.load('assets/textures/sprite_rock.png'); t.magFilter = THREE.NearestFilter; return t; })(), color: 0xffffff, transparent: true }),
        [TILES.TALL_GRASS]: new THREE.SpriteMaterial({ map: (() => { const t = textureLoader.load('assets/textures/sprite_tall_grass.png'); t.magFilter = THREE.NearestFilter; return t; })(), color: 0xffffff, transparent: true }),
        [TILES.CACTUS]: new THREE.SpriteMaterial({ map: (() => { const t = textureLoader.load('assets/textures/sprite_cactus.png'); t.magFilter = THREE.NearestFilter; return t; })(), color: 0xffffff, transparent: true }),
        [TILES.GATE_FOREST]: new THREE.SpriteMaterial({ map: (() => { const t = textureLoader.load('assets/textures/sprite_gate.png?v=5'); t.magFilter = THREE.NearestFilter; return t; })(), color: 0xffffff, transparent: true }),
        [TILES.GATE_DESERT]: new THREE.SpriteMaterial({ map: (() => { const t = textureLoader.load('assets/textures/sprite_gate.png?v=5'); t.magFilter = THREE.NearestFilter; return t; })(), color: 0xffffff, transparent: true }),
        [TILES.GATE_MOUNTAIN]: new THREE.SpriteMaterial({ map: (() => { const t = textureLoader.load('assets/textures/sprite_gate.png?v=5'); t.magFilter = THREE.NearestFilter; return t; })(), color: 0xffffff, transparent: true }),
        [TILES.GATE_CAVE]: new THREE.SpriteMaterial({ map: (() => { const t = textureLoader.load('assets/textures/sprite_gate.png?v=5'); t.magFilter = THREE.NearestFilter; return t; })(), color: 0xffffff, transparent: true })
    };

    // Cache fallback color materials for obstacles/blocks that aren't 2D sprites yet
    const materials = {};
    for (const key in COLORS) {
        materials[COLORS[key]] = new THREE.MeshLambertMaterial({ color: getColorHex(COLORS[key]) });
    }
    const fallbackMat = new THREE.MeshLambertMaterial({ color: 0x000000 });

    // Custom textured block materials
    const matMountain = new THREE.MeshLambertMaterial({ map: textureLoader.load('assets/textures/mountain_block.png') });
    matMountain.map.magFilter = THREE.NearestFilter;
    const matCave = new THREE.MeshLambertMaterial({ map: textureLoader.load('assets/textures/cave_block.png') });
    matCave.map.magFilter = THREE.NearestFilter;
    const matOcean = floorMats[TILES.DEEP_WATER]; // We already loaded it in floorMats, but DEEP_WATER is a block now

    for (let r = 0; r < MAP_HEIGHT; r++) {
        for (let c = 0; c < MAP_WIDTH; c++) {
            const tileObj = tilemap[r][c];
            let colorHexStr = COLORS.GRASS;
            let isBlock = false;
            let isHalf = false;

            // Calculate default base floor for the biome
            let baseFloorMat = floorMats[TILES.GRASS];
            if (r >= 30 && r <= 59) baseFloorMat = floorMats[TILES.SAND]; // Desert
            else if (r >= 60 && r <= 89) baseFloorMat = floorMats[TILES.DIRT]; // Mountain
            else if (r >= 90 && r <= 119) baseFloorMat = floorMats[TILES.CAVE_DIRT]; // Cave

            if (spriteMats[tileObj]) {
                const isGate = [TILES.GATE_FOREST, TILES.GATE_DESERT, TILES.GATE_MOUNTAIN, TILES.GATE_CAVE].includes(tileObj);

                // For big gates, ONLY render the sprite on column 24
                if (!isGate || c === 24) {
                    const sprite = new THREE.Sprite(spriteMats[tileObj]);
                    sprite.position.set(c, 0.5, r);

                    // Scale adjustments for variety
                    if (tileObj === TILES.TREE || tileObj === TILES.CACTUS) {
                        sprite.scale.set(1.5, 1.5, 1);
                        sprite.position.y = 0.75;
                    } else if (tileObj === TILES.ROCK) {
                        sprite.scale.set(0.8, 0.8, 1);
                        sprite.position.y = 0.4;
                    } else if (tileObj === TILES.TALL_GRASS) {
                        sprite.scale.set(0.7, 0.7, 1);
                        sprite.position.y = 0.35;
                    } else if (isGate) {
                        sprite.scale.set(4.0, 3.0, 1); // making it tall and imposing
                        sprite.position.y = 1.5;
                        gateSprites.push({ mesh: sprite, y: r });
                    }

                    mapGroup.add(sprite);
                }

                // Render the flat floor texture UNDER the sprite so we don't see the sky
                const floorMesh = new THREE.Mesh(geometryFloor, baseFloorMat);
                floorMesh.position.set(c, 0, r);
                floorMesh.updateMatrix();
                floorMesh.matrixAutoUpdate = false;
                mapGroup.add(floorMesh);

                continue;
            }

            if (tileObj === TILES.LAB) {
                // Add flat floor beneath it
                const floorMesh = new THREE.Mesh(geometryFloor, baseFloorMat);
                floorMesh.position.set(c, 0, r);
                floorMesh.updateMatrix();
                floorMesh.matrixAutoUpdate = false;
                mapGroup.add(floorMesh);

                // Build floating red cross
                const crossGroup = new THREE.Group();
                const crossMat = new THREE.MeshLambertMaterial({ color: 0xff3333 });
                const vertM = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.2, 0.3), crossMat);
                const horzM = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 0.3), crossMat);
                crossGroup.add(vertM);
                crossGroup.add(horzM);

                crossGroup.position.set(c, 1.2, r); // Float above ground
                mapGroup.add(crossGroup);
                healingCrosses.push(crossGroup);
                continue;
            }

            switch (tileObj) {
                case TILES.GRASS: colorHexStr = COLORS.GRASS; break;
                case TILES.TREE: colorHexStr = COLORS.TREE; isBlock = true; break;
                case TILES.DIRT: colorHexStr = COLORS.DIRT; break;
                case TILES.HOUSE: colorHexStr = COLORS.HOUSE; isBlock = true; break;
                case TILES.LAB: colorHexStr = COLORS.LAB; isBlock = true; break;
                case TILES.TALL_GRASS: colorHexStr = COLORS.TALL_GRASS; isHalf = true; break;
                case TILES.SAND: colorHexStr = COLORS.SAND; break;
                case TILES.CACTUS: colorHexStr = COLORS.CACTUS; isBlock = true; break;
                case TILES.ROCK: colorHexStr = COLORS.ROCK; isBlock = true; break;
                case TILES.CLIFF: colorHexStr = COLORS.CLIFF; isBlock = true; break; // Will use matMountain
                case TILES.CAVE_DIRT: colorHexStr = COLORS.CAVE_DIRT; break;
                case TILES.STALAGMITE: colorHexStr = COLORS.STALAGMITE; isBlock = true; break; // Will use matCave
                case TILES.WATER: colorHexStr = COLORS.WATER; break;
                case TILES.DEEP_WATER: colorHexStr = COLORS.DEEP_WATER; isHalf = true; break; // Will use matOcean (half-block)
                case TILES.GATE_FOREST: colorHexStr = COLORS.GATE_FOREST; isBlock = true; break;
                case TILES.GATE_DESERT: colorHexStr = COLORS.GATE_DESERT; isBlock = true; break;
                case TILES.GATE_MOUNTAIN: colorHexStr = COLORS.GATE_MOUNTAIN; isBlock = true; break;
                case TILES.GATE_CAVE: colorHexStr = COLORS.GATE_CAVE; isBlock = true; break;
                default: colorHexStr = "#000000"; break;
            }

            let geo = geometryFloor;
            if (isBlock) geo = geometryBlock;
            else if (isHalf) geo = geometryHalf;

            // Use textured plane if floor, otherwise use geometry
            let mat = fallbackMat;

            if (tileObj === TILES.CLIFF) mat = matMountain;
            else if (tileObj === TILES.STALAGMITE) mat = matCave;
            else if (tileObj === TILES.DEEP_WATER) mat = matOcean;
            else if (!isBlock && !isHalf && floorMats[tileObj]) {
                mat = floorMats[tileObj];
            } else {
                mat = materials[colorHexStr] || fallbackMat;
            }
            const mesh = new THREE.Mesh(geo, mat);

            // Map 2D grid: (columns=x, rows=z)
            mesh.position.set(c, 0, r);

            // Optimization for static map meshes
            mesh.updateMatrix();
            mesh.matrixAutoUpdate = false;

            mapGroup.add(mesh);
        }
    }
}

// Player textures for each direction
const playerTextures = {};

function initPlayer3D() {
    // Load directional textures into arrays: [stand, walk1, walk2]
    const v = "?v=60"; // cache buster for fresh frames

    playerTextures['down'] = [
        textureLoader.load('assets/textures/player_voyager.png' + v),
        textureLoader.load('assets/textures/walk_front_blue_1772894485368.png' + v),
        textureLoader.load('assets/textures/walk_front_blue_1772894485368.png' + v)
    ];

    playerTextures['up'] = [
        textureLoader.load('assets/textures/back_stand_v2_1772960962530.png' + v),  // [0] standing
        textureLoader.load('assets/textures/back_walk_left_only.png' + v),           // [1] left leg
        textureLoader.load('assets/textures/back_walk_right_only.png' + v)           // [2] right leg
    ];

    playerTextures['left'] = [
        textureLoader.load('assets/textures/player_voyager_left.png' + v),
        textureLoader.load('assets/textures/walk_left_leg1_1772881940006.png' + v),
        textureLoader.load('assets/textures/walk_left_leg2_1772881952877.png' + v)
    ];

    // Note: The AI only generated distinct left-facing side profile walk frames.
    // So for the right side, we load the left frames again and flip them horizontally.
    const rightWalk1 = textureLoader.load('assets/textures/walk_left_leg1_1772881940006.png' + v);
    rightWalk1.wrapS = THREE.RepeatWrapping;
    rightWalk1.repeat.x = -1;

    const rightWalk2 = textureLoader.load('assets/textures/walk_left_leg2_1772881952877.png' + v);
    rightWalk2.wrapS = THREE.RepeatWrapping;
    rightWalk2.repeat.x = -1;

    playerTextures['right'] = [
        textureLoader.load('assets/textures/player_voyager_right.png' + v),
        rightWalk1,
        rightWalk2
    ];

    // Set NearestFilter for all frames
    for (const dir in playerTextures) {
        playerTextures[dir].forEach(tex => tex.magFilter = THREE.NearestFilter);
    }

    const mat = new THREE.SpriteMaterial({ map: playerTextures['down'][0], color: 0xffffff, transparent: true });
    playerMesh = new THREE.Sprite(mat);
    playerMesh.scale.set(1.5, 1.5, 1);
    scene.add(playerMesh);
}

let _lastPlayerDirection = null;
let _playerWalkDist = 0;
let _playerWalkFrame = 0; // 0 = stand, 1 = walk1, 2 = walk2
let _backWalkStep = 0;   // cycles 0→1→2→3→0 for the back (up) direction
// step→frame map for 'up': 0→1(left), 1→0(stand), 2→2(right), 3→0(stand)
const BACK_WALK_SEQUENCE = [1, 0, 2, 0];

function updatePlayer3D() {
    // player.pixelX and pixelY are (grid * TILE_SIZE) 
    const targetX = player.pixelX / TILE_SIZE;
    const targetZ = player.pixelY / TILE_SIZE;

    const dx = targetX - playerMesh.position.x;
    const dz = targetZ - playerMesh.position.z;
    const dist = Math.sqrt(dx * dx + dz * dz);

    // Interpolate (lerp) towards target
    playerMesh.position.x += dx * 0.3;
    playerMesh.position.z += dz * 0.3;

    // No bounce effect - smooth sliding
    playerMesh.position.y = 0.6; // Adjusted so the sprite base is on the floor

    const dir = player.direction || 'down';
    let frameChanged = false;

    if (dist > 0.01) {
        // Player is moving
        _playerWalkDist += dist;
        const walkThreshold = (dir === 'up') ? 0.8 : 2.0;
        if (_playerWalkDist > walkThreshold) {
            _playerWalkDist = 0;
            if (dir === 'up') {
                // 4-step cycle: left-leg → standing → right-leg → standing
                _backWalkStep = (_backWalkStep + 1) % 4;
                _playerWalkFrame = BACK_WALK_SEQUENCE[_backWalkStep];
            } else {
                // All other directions: alternate between standing (0) and walk frame (1)
                _playerWalkFrame = (_playerWalkFrame === 0) ? 1 : 0;
            }
            frameChanged = true;
        }
    } else {
        // Player is stopped — reset to standing frame
        if (_playerWalkFrame !== 0) {
            _playerWalkFrame = 0;
            _backWalkStep = 0;
            _playerWalkDist = 0;
            frameChanged = true;
        }
    }

    // Force update if direction changed OR if animation frame changed
    if (dir !== _lastPlayerDirection || frameChanged) {
        _lastPlayerDirection = dir;

        const texArray = playerTextures[dir] || playerTextures['down'];
        // texArray is [stand, walk1, walk2]
        const tex = texArray[_playerWalkFrame];

        if (tex && playerMesh.material.map !== tex) {
            playerMesh.material.map = tex;
            playerMesh.material.needsUpdate = true;
        }

        // Always keep scale uniform since we are physically loading a flipped right sprite
        playerMesh.scale.x = 1.5;
    }
}

function findSafeTile(startX, startY) {
    // Tiles that are NOT safe to stand on
    const solidTiles = new Set([
        TILES.TREE, TILES.HOUSE, TILES.LAB, TILES.CACTUS, TILES.CLIFF,
        TILES.STALAGMITE, TILES.GATE_FOREST, TILES.GATE_DESERT,
        TILES.GATE_MOUNTAIN, TILES.GATE_CAVE, TILES.DEEP_WATER, TILES.WATER
    ]);

    // Spiral search outward from (startX, startY)
    for (let radius = 0; radius <= 8; radius++) {
        for (let dx = -radius; dx <= radius; dx++) {
            for (let dy = -radius; dy <= radius; dy++) {
                if (Math.abs(dx) !== radius && Math.abs(dy) !== radius) continue; // only the ring
                const cx = startX + dx;
                const cy = startY + dy;
                if (cy < 0 || cy >= MAP_HEIGHT || cx < 0 || cx >= MAP_WIDTH) continue;
                const tileIdx = tilemap[cy][cx];
                if (!solidTiles.has(tileIdx)) {
                    return { x: cx, y: cy };
                }
            }
        }
    }
    return { x: startX, y: startY }; // fallback – shouldn't happen
}

function initTrainers3D() {
    TRAINERS.forEach(trainer => {
        // Snap trainer to nearest walkable tile
        const safe = findSafeTile(trainer.x, trainer.y);
        trainer.x = safe.x;
        trainer.y = safe.y;

        const imgPath = trainer.image || 'assets/textures/sprite_trainer.png';
        const tex = textureLoader.load(imgPath);
        tex.magFilter = THREE.NearestFilter;

        let color = trainer.defeated ? 0x888888 : 0xffffff;

        const mat = new THREE.SpriteMaterial({ map: tex, color: color, transparent: true });
        const mesh = new THREE.Sprite(mat);

        // Bosses get a slightly larger scale to look more imposing
        let scale = trainer.image ? 1.5 : 1.2;
        if (trainer.isSubBoss) {
            scale = 1.35; // Sub-bosses are smaller than bosses but bigger than normal trainers
        }

        mesh.scale.set(scale, scale, 1);
        mesh.position.set(trainer.x, scale / 2, trainer.y);

        trainerGroup.add(mesh);
        trainerMeshes[trainer.id] = mesh;
    });
}

function updateTrainers3D() {
    TRAINERS.forEach(trainer => {
        const mesh = trainerMeshes[trainer.id];
        if (mesh) {
            let color = trainer.defeated ? 0x888888 : 0xffffff;
            // Update color if their defeated status changed
            mesh.material.color.setHex(color);
        }
    });
}

function updateGates3D() {
    gateSprites.forEach(gate => {
        const currentBiome = Math.floor(gate.y / 30) + 1;
        const trainersInBiome = TRAINERS.filter(t => t.biomeId === currentBiome);
        const allDefeated = trainersInBiome.every(t => t.defeated);

        // Hide the gate if all trainers in the biome are defeated
        gate.mesh.visible = !allDefeated;
    });
}

// --- BATTLE 3D LOGIC ---
function buildCreatureGeometry(shape, sizeScale) {
    let geo;
    if (shape === "circle") {
        geo = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
    } else if (shape === "tall") {
        geo = new THREE.BoxGeometry(0.5, 1.5, 0.5);
    } else if (shape === "wide") {
        geo = new THREE.BoxGeometry(1.5, 0.5, 0.8);
    } else {
        // default square
        geo = new THREE.BoxGeometry(1, 1, 1);
    }

    // Scale it
    geo.scale(sizeScale, sizeScale, sizeScale);

    // Translate so bottom is at Y=0
    geo.computeBoundingBox();
    const height = geo.boundingBox.max.y - geo.boundingBox.min.y;
    geo.translate(0, height / 2, 0);

    return geo;
}

function initBattle3D() {
    // Clear previous battle meshes if they exist
    while (battleGroup.children.length > 0) {
        battleGroup.remove(battleGroup.children[0]);
    }

    // Change background to cool dark space
    scene.background = new THREE.Color(0x111122);

    // Group for rotating background elements
    battleRotator = new THREE.Group();
    battleGroup.add(battleRotator);

    // Battle Arena Base (Dark Metallic with Wireframe)
    const arenaGeo = new THREE.CylinderGeometry(5, 5, 0.5, 32);
    const arenaMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.2, metalness: 0.8 });
    battleArenaMesh = new THREE.Mesh(arenaGeo, arenaMat);
    battleArenaMesh.position.set(0, -0.25, 0);
    battleGroup.add(battleArenaMesh);

    // Glowing wireframe rim
    const edgeGeo = new THREE.EdgesGeometry(arenaGeo);
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x00ffff, linewidth: 2 });
    const wireframe = new THREE.LineSegments(edgeGeo, edgeMat);
    battleArenaMesh.add(wireframe);

    // Cool digital grid below the arena
    battleGridHelper = new THREE.GridHelper(50, 50, 0x00ffff, 0x004444);
    battleGridHelper.position.y = -2;
    battleRotator.add(battleGridHelper);

    // Spotlight hovering over the arena for dramatic effect
    const spotLightSafe = new THREE.SpotLight(0xffffff, 2);
    spotLightSafe.position.set(0, 10, 0);
    spotLightSafe.angle = Math.PI / 3;
    spotLightSafe.penumbra = 0.5;
    battleGroup.add(spotLightSafe);

    // Ambient light just for the battle group to make colors pop
    const battleAmbient = new THREE.AmbientLight(0x404040, 1);
    battleGroup.add(battleAmbient);

    // Save current camera so we can return
    exploreCameraPosition.copy(camera.position);

    // Set camera for battle
    camera.position.set(0, 4, 10);
    camera.lookAt(0, 1, 0);

    // Hide exploring groups, show battle group
    mapGroup.visible = false;
    trainerGroup.visible = false;
    playerMesh.visible = false;
    battleGroup.visible = true;

    // Ensure the overworld UI is hidden
    document.getElementById('overworld-ui').style.display = 'none';

    // Weather visual effect for current biome during battle
    const currentBiome = typeof player !== 'undefined' ? Math.floor(player.y / 30) + 1 : 0;
    if (currentBiome >= 1 && currentBiome <= 5) {
        if (!weatherParticles) createWeatherParticles(currentBiome);
    }
}

function updateBattleSprites3D(playerData, enemyData) {
    // Remove old meshes
    if (battlePlayerMesh) battleGroup.remove(battlePlayerMesh);
    if (battleEnemyMesh) battleGroup.remove(battleEnemyMesh);
    battlePlayerMesh = null;
    battleEnemyMesh = null;

    let bgName = 'forest'; // Default
    let playerPos = { x: -5.5, z: 1.5, yOffset: -2.5 };
    let enemyPos = { x: 2.2, z: -1.5, yOffset: -0.5 };

    // --- Step 1: Determine biome / background so we can pick correct positions ---
    if (enemyData) {
        const eSpecies = MONSTER_SPECIES.find(s => s.name === enemyData.name) || enemyData;

        // Hide 3D plate meshes so the 2D CSS art shows through
        battleArenaMesh.visible = false;
        battleGridHelper.visible = false;

        const bgLayer = document.getElementById('battle-bg-layer');
        bgLayer.classList.add('active');
        scene.background = null;

        if (enemyData.isSubBoss || enemyData.image) {
            const currentBiome = Math.floor(player.y / 30) + 1;
            if (currentBiome === 1) bgName = 'forest';
            else if (currentBiome === 2) bgName = 'desert';
            else if (currentBiome === 3) bgName = 'mountain';
            else if (currentBiome === 4) bgName = 'cyber';
            else bgName = 'ocean';
        } else {
            const eType = eSpecies.type;
            if (eType === 'grass') bgName = 'forest';
            else if (eType === 'desert' || eType === 'normal') bgName = 'desert';
            else if (eType === 'rock') bgName = 'mountain';
            else if (eType === 'water') bgName = 'ocean';
            else bgName = 'cyber';
        }

        // Apply the CSS background image
        if (bgName === 'forest') bgLayer.style.backgroundImage = "url('assets/textures/bg_forest_clear.png')";
        else if (bgName === 'desert') bgLayer.style.backgroundImage = "url('assets/textures/bg_desert.png')";
        else if (bgName === 'mountain') bgLayer.style.backgroundImage = "url('assets/textures/bg_mountain.png')";
        else if (bgName === 'ocean') bgLayer.style.backgroundImage = "url('assets/textures/bg_ocean.png')";
        else bgLayer.style.backgroundImage = "url('assets/textures/bg_cyber.png')";

        // Per-arena sprite coordinates
        if (bgName === 'forest') {
            playerPos = { x: -5.5, z: 1.5, yOffset: -2.5 };
            enemyPos = { x: 2.2, z: -1.5, yOffset: -0.5 };
        } else if (bgName === 'desert') {
            playerPos = { x: -3.0, z: 1.5, yOffset: -1.8 };
            enemyPos = { x: 2.5, z: -1.5, yOffset: 0.8 };
        } else if (bgName === 'mountain') {
            playerPos = { x: -4.0, z: 1.5, yOffset: -1.2 };
            enemyPos = { x: 3.5, z: -1.5, yOffset: 0.8 };
        } else if (bgName === 'ocean') {
            // Ocean arena: circular island - keep both sprites inside the stone platform
            playerPos = { x: -2.2, z: 1.0, yOffset: -0.8 };
            enemyPos = { x: 2.2, z: -1.0, yOffset: 0.5 };
        } else {
            // Cyber / default
            playerPos = { x: -4.0, z: 1.5, yOffset: -1.5 };
            enemyPos = { x: 3.0, z: -1.5, yOffset: 0.0 };
        }
    }

    // --- Step 2: Build Player sprite ---
    if (playerData) {
        const pSpecies = MONSTER_SPECIES.find(s => s.name === playerData.name) || playerData;
        const pArt = pSpecies.backImage || pSpecies.image || playerData.backImage || playerData.image;
        const pScale = pSpecies.sizeScale || 1;

        if (pArt) {
            const map = textureLoader.load(pArt);
            const mat = new THREE.SpriteMaterial({ map: map, color: 0xffffff, transparent: true });
            battlePlayerMesh = new THREE.Sprite(mat);
            const adjustedScale = 2.5 * pScale;
            battlePlayerMesh.scale.set(adjustedScale, adjustedScale, 1);
            battlePlayerMesh.position.set(playerPos.x, (adjustedScale / 2) + playerPos.yOffset, playerPos.z);
            battleGroup.add(battlePlayerMesh);
        } else {
            const geo = buildCreatureGeometry(pSpecies.shape || "square", pScale);
            const mat = new THREE.MeshLambertMaterial({ color: getColorHex(pSpecies.color || "#000000") });
            battlePlayerMesh = new THREE.Mesh(geo, mat);
            battlePlayerMesh.position.set(playerPos.x, playerPos.yOffset, playerPos.z);
            battleGroup.add(battlePlayerMesh);
        }
    }

    // --- Step 3: Build Enemy sprite ---
    if (enemyData) {
        const eSpecies = MONSTER_SPECIES.find(s => s.name === enemyData.name) || enemyData;
        const eArt = eSpecies.image || enemyData.image;
        const eScale = eSpecies.sizeScale || 1;

        if (eArt) {
            const map = textureLoader.load(eArt);
            const mat = new THREE.SpriteMaterial({ map: map, color: 0xffffff, transparent: true });
            battleEnemyMesh = new THREE.Sprite(mat);
            const adjustedScale = 2.5 * eScale;
            battleEnemyMesh.scale.set(adjustedScale, adjustedScale, 1);
            battleEnemyMesh.position.set(enemyPos.x, (adjustedScale / 2) + enemyPos.yOffset, enemyPos.z);
            battleGroup.add(battleEnemyMesh);
        } else {
            const geo = buildCreatureGeometry(eSpecies.shape || "square", eScale);
            const mat = new THREE.MeshLambertMaterial({ color: getColorHex(eSpecies.color || "#000000") });
            battleEnemyMesh = new THREE.Mesh(geo, mat);
            battleEnemyMesh.position.set(enemyPos.x, enemyPos.yOffset, enemyPos.z);
            battleGroup.add(battleEnemyMesh);
        }
    }
}



// Flash player sprite white for evolution animation
function flashPlayerSprite3D(isWhite) {
    if (!battlePlayerMesh || !battlePlayerMesh.material) return;
    battlePlayerMesh.material.color.setHex(isWhite ? 0xffffff : 0xffffff);
    battlePlayerMesh.material.emissive = isWhite
        ? new THREE.Color(1, 1, 1)
        : new THREE.Color(0, 0, 0);
    battlePlayerMesh.material.needsUpdate = true;
    // Scale pulse
    const s = isWhite ? 1.25 : 1.0;
    if (battlePlayerMesh.scale) {
        const base = battlePlayerMesh.scale.y;
        battlePlayerMesh.scale.set(base * s, base * s, 1);
    }
}

function animateAttack3D(attackerStr, moveName = 'Tackle') {
    const mesh = attackerStr === 'player' ? battlePlayerMesh : battleEnemyMesh;
    if (!mesh) return;

    // Save origin properties
    const originX = mesh.position.x;
    const originY = mesh.position.y;
    const originZ = mesh.position.z;
    const originRotX = mesh.rotation.x;
    const originRotY = mesh.rotation.y;
    const originRotZ = mesh.rotation.z;
    const originScaleX = mesh.scale.x;
    const originScaleY = mesh.scale.y;
    const originScaleZ = mesh.scale.z;

    // Target (move towards center)
    const targetX = attackerStr === 'player' ? -0.5 : 0.5;
    const targetZ = attackerStr === 'player' ? 0.5 : -0.5;

    let frame = 0;
    const maxFrames = 30; // 0.5 seconds at 60fps

    function resetMesh() {
        mesh.position.set(originX, originY, originZ);
        mesh.rotation.set(originRotX, originRotY, originRotZ);
        mesh.scale.set(originScaleX, originScaleY, originScaleZ);
    }

    function strikeAnim() {
        if (gameState !== 'BATTLE') {
            resetMesh();
            return;
        }

        frame++;
        const progress = frame / maxFrames; // 0.0 to 1.0

        if (moveName === 'Focus') {
            // Rapidly spin 360 and pulse
            mesh.rotation.y = originRotY + (progress * Math.PI * 4); // 2 full spins
            const scalePulse = 1 + Math.sin(progress * Math.PI * 2) * 0.3;
            mesh.scale.set(originScaleX * scalePulse, originScaleY * scalePulse, originScaleZ * scalePulse);
        } else if (moveName === 'Soothing Scent') {
            // Shake side-to-side and slight scale down (spore release)
            mesh.position.x = originX + Math.sin(progress * Math.PI * 8) * 0.2;
            mesh.scale.set(originScaleX * 0.9, originScaleY * 0.9, originScaleZ * 0.9);
        } else if (moveName === 'Aroma Sleep') {
            // Lazy wobble and slow rotation
            mesh.rotation.y = originRotY + Math.sin(progress * Math.PI) * 0.5;
            mesh.rotation.z = originRotZ + Math.sin(progress * Math.PI * 2) * 0.2;
            mesh.position.y = originY + Math.sin(progress * Math.PI * 2) * 0.1;
        } else if (moveName === 'Bone Crunch') {
            // Jump high, slam down
            if (progress < 0.6) {
                // Going up
                mesh.position.y = originY + Math.sin((progress / 0.6) * Math.PI * 0.5) * 4;
            } else {
                // Slamming down fast
                const downProgress = (progress - 0.6) / 0.4;
                mesh.position.y = originY + 4 - (downProgress * 4);
                mesh.position.x = originX + (targetX - originX) * downProgress;
                mesh.position.z = originZ + (targetZ - originZ) * downProgress;
            }
        } else if (moveName === 'Ore Shield') {
            // Rapid expand and contract, hardening shell
            const scalePulse = 1 + Math.abs(Math.sin(progress * Math.PI * 6)) * 0.5;
            mesh.scale.set(originScaleX * scalePulse, originScaleY * scalePulse, originScaleZ * scalePulse);
            mesh.rotation.y = originRotY + (progress * Math.PI * 2);
        } else if (moveName === 'Binary Strike') {
            // Dash back, instant teleport forward, return
            if (progress < 0.3) {
                mesh.position.x = originX - (targetX - originX) * 0.5; // step back
                mesh.position.z = originZ - (targetZ - originZ) * 0.5;
            } else if (progress >= 0.3 && progress < 0.6) {
                mesh.position.x = originX + (targetX - originX) * 1.5; // dash way forward
                mesh.position.z = originZ + (targetZ - originZ) * 1.5;
                mesh.scale.z = originScaleZ * 2; // stretch
            } else {
                mesh.position.set(originX, originY, originZ);
                mesh.scale.z = originScaleZ;
            }
        } else if (moveName === 'Compound Surge') {
            // Jump and 360 front-flip slam
            mesh.position.y = originY + Math.sin(progress * Math.PI) * 3;
            mesh.rotation.x = originRotX + (progress * Math.PI * 2); // flip
            if (progress > 0.5) {
                const p2 = (progress - 0.5) * 2;
                mesh.position.x = originX + (targetX - originX) * Math.sin(p2 * Math.PI * 0.5);
                mesh.position.z = originZ + (targetZ - originZ) * Math.sin(p2 * Math.PI * 0.5);
            }
        } else if (moveName === 'Market Crash') {
            // Jump out of frame, wait, crash down
            if (progress < 0.4) {
                mesh.position.y = originY + (progress / 0.4) * 15; // Shoot up out of view
            } else if (progress >= 0.4 && progress < 0.8) {
                mesh.position.y = originY + 15; // hang time
                mesh.position.x = targetX;
                mesh.position.z = targetZ;
            } else {
                const crashP = (progress - 0.8) / 0.2; // very fast drop
                mesh.position.y = originY + 15 - (crashP * 15);
            }
        } else {
            // Default Tackle / Bump
            if (progress < 0.5) {
                const p = progress * 2;
                mesh.position.x = originX + (targetX - originX) * p;
                mesh.position.z = originZ + (targetZ - originZ) * p;
                mesh.rotation.y = originRotY + p * 0.2;
            } else {
                const p = (progress - 0.5) * 2;
                mesh.position.x = originX + (targetX - originX) * (1 - p);
                mesh.position.z = originZ + (targetZ - originZ) * (1 - p);
                mesh.rotation.y = originRotY + (1 - p) * 0.2;
            }
        }

        if (frame < maxFrames) {
            requestAnimationFrame(strikeAnim);
        } else {
            resetMesh();
        }
    }
    strikeAnim();
}

function animateCatch3D(success, callback) {
    if (!battleEnemyMesh) {
        if (callback) callback();
        return;
    }

    // Capture original mesh properties to restore later if it breaks out
    const origScaleX = battleEnemyMesh.scale.x;
    const origScaleY = battleEnemyMesh.scale.y;
    const origScaleZ = battleEnemyMesh.scale.z;
    const origY = battleEnemyMesh.position.y;

    // Save emissive color if material allows
    let origEmissive = 0x000000;
    if (battleEnemyMesh.material && battleEnemyMesh.material.emissive) {
        origEmissive = battleEnemyMesh.material.emissive.getHex();
    }

    // 1. Create a sleek Sci-Fi Capsule
    const capsuleGroup = new THREE.Group();

    // Top half (Red)
    const topGeo = new THREE.SphereGeometry(0.3, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    const topMat = new THREE.MeshStandardMaterial({ color: 0xcc0000, roughness: 0.1, metalness: 0.6 });
    const top = new THREE.Mesh(topGeo, topMat);
    top.position.y = 0.05;
    capsuleGroup.add(top);

    // Bottom half (White)
    const botGeo = new THREE.SphereGeometry(0.3, 16, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    const botMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, metalness: 0.6 });
    const bot = new THREE.Mesh(botGeo, botMat);
    bot.position.y = -0.05;
    capsuleGroup.add(bot);

    // Glowing Center Band
    const bandGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.1, 16);
    const bandMat = new THREE.MeshBasicMaterial({ color: 0x00ffff }); // Cyan glow
    const band = new THREE.Mesh(bandGeo, bandMat);
    capsuleGroup.add(band);

    capsuleGroup.position.set(-2, 3, 2);
    battleGroup.add(capsuleGroup);

    // Prepare Laser Beam (hidden initially)
    const laserGeo = new THREE.CylinderGeometry(0.4, 0.6, 2, 16);
    const laserMat = new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending });
    const laser = new THREE.Mesh(laserGeo, laserMat);
    laser.visible = false;
    battleGroup.add(laser);

    // Target positions
    const startX = -2;
    const startY = 3;
    const startZ = 2;
    const targetX = battleEnemyMesh.position.x;
    const targetY = battleEnemyMesh.position.y || 1;
    const targetZ = battleEnemyMesh.position.z;

    let frame = 0;
    const throwFrames = 30; // Faster throw
    const digitizeFrames = 15;
    const shakeFrames = 90;

    function anim() {
        frame++;

        // --- PHASE 1: ARC THROW ---
        if (frame <= throwFrames) {
            const p = frame / throwFrames;
            capsuleGroup.position.x = startX + (targetX - startX) * p;
            capsuleGroup.position.z = startZ + (targetZ - startZ) * p;

            // Fast parabolic arc ending *above* the enemy
            capsuleGroup.position.y = startY + Math.sin(p * Math.PI) * 3 - (p * (startY - (targetY + 2)));
            capsuleGroup.rotation.x -= 0.4;

            requestAnimationFrame(anim);
        }

        // --- PHASE 2: DIGITIZE (LASER SHOT) ---
        else if (frame <= throwFrames + digitizeFrames) {
            const p = (frame - throwFrames) / digitizeFrames;

            if (frame === throwFrames + 1) {
                capsuleGroup.rotation.set(0, 0, 0); // Stop spinning, point down
                laser.visible = true;
                if (battleEnemyMesh.material && typeof battleEnemyMesh.material.emissive !== 'undefined') {
                    battleEnemyMesh.material.emissive.setHex(0xaaaaaa); // Flash white
                }
            }

            // Laser placement
            laser.position.set(targetX, targetY + 1, targetZ);
            laser.scale.set(1 - p, 1, 1 - p); // Narrows

            // Shrink enemy
            const s = Math.max(0.01, 1 - p);
            battleEnemyMesh.scale.set(origScaleX * s, origScaleY * s, origScaleZ * s);
            battleEnemyMesh.position.y = origY + (p * 2); // Sucked upwards

            requestAnimationFrame(anim);
        }

        // --- PHASE 3: DROP & SHAKE ---
        else if (frame <= throwFrames + digitizeFrames + shakeFrames) {
            if (frame === throwFrames + digitizeFrames + 1) {
                laser.visible = false;
                battleEnemyMesh.visible = false; // Fully inside
            }

            // Drop to floor quickly
            if (capsuleGroup.position.y > origY - 0.2) {
                capsuleGroup.position.y -= 0.2;
            } else {
                capsuleGroup.position.y = origY - 0.2; // Floor resting pos
            }

            // Shake logic
            const shakeP = (frame - throwFrames - digitizeFrames) % 30;
            if (shakeP === 0) {
                bandMat.color.setHex(0xff0000); // Red pulse
            } else if (shakeP > 10 && bandMat.color.getHex() === 0xff0000) {
                bandMat.color.setHex(0xaaaaaa); // Dim
            }

            if (shakeP > 15 && shakeP < 20) {
                capsuleGroup.rotation.z = 0.3;
                capsuleGroup.position.x = targetX + 0.1;
            } else if (shakeP >= 20 && shakeP < 25) {
                capsuleGroup.rotation.z = -0.3;
                capsuleGroup.position.x = targetX - 0.1;
            } else {
                capsuleGroup.rotation.z = 0;
                capsuleGroup.position.x = targetX;
            }

            requestAnimationFrame(anim);
        }

        // --- PHASE 4: RESOLUTION ---
        else {
            if (success) {
                // Success: Green glow, star burst
                bandMat.color.setHex(0x00ff00);
                topMat.color.setHex(0x00aa00);
                capsuleGroup.position.y += 0.3; // little jump

                // Gold Stars Particle explosion
                const starGeo = new THREE.BufferGeometry();
                const starVerts = [];
                for (let i = 0; i < 20; i++) {
                    starVerts.push(targetX, origY, targetZ);
                }
                starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starVerts, 3));
                const starMat = new THREE.PointsMaterial({ color: 0xffff00, size: 0.3, transparent: true });
                const stars = new THREE.Points(starGeo, starMat);
                battleGroup.add(stars);

                let sf = 0;
                function starAnim() {
                    sf++;
                    const pos = stars.geometry.attributes.position.array;
                    for (let i = 0; i < 20; i++) {
                        pos[i * 3] += (Math.random() - 0.5) * 0.4;
                        pos[i * 3 + 1] += Math.random() * 0.4;
                        pos[i * 3 + 2] += (Math.random() - 0.5) * 0.4;
                    }
                    stars.geometry.attributes.position.needsUpdate = true;
                    if (sf < 40) {
                        starMat.opacity = 1 - (sf / 40);
                        requestAnimationFrame(starAnim);
                    } else {
                        battleGroup.remove(stars);
                        starGeo.dispose();
                        starMat.dispose();
                    }
                }
                starAnim();

                setTimeout(() => {
                    battleGroup.remove(capsuleGroup);
                    if (callback) callback();
                }, 1500);

            } else {
                // Breakout: Shatter capsule, restore enemy
                battleEnemyMesh.visible = true;

                // Pop back out
                battleEnemyMesh.position.y = origY;
                let burst = 0;
                function breakoutAnim() {
                    burst++;
                    const bp = burst / 15;
                    battleEnemyMesh.scale.set(origScaleX * bp, origScaleY * bp, origScaleZ * bp);
                    capsuleGroup.scale.setScalar(1 + bp * 2); // Capsule expands and vanishes
                    capsuleGroup.children.forEach(c => {
                        if (c.material) {
                            c.material.transparent = true;
                            c.material.opacity = 1 - bp;
                        }
                    });

                    if (burst < 15) {
                        requestAnimationFrame(breakoutAnim);
                    } else {
                        battleGroup.remove(capsuleGroup);
                        if (battleEnemyMesh.material && typeof battleEnemyMesh.material.emissive !== 'undefined') {
                            battleEnemyMesh.material.emissive.setHex(origEmissive); // restore color
                        }
                        // Guarantee absolute reset scale
                        battleEnemyMesh.scale.set(origScaleX, origScaleY, origScaleZ);
                        if (callback) callback();
                    }
                }
                breakoutAnim();
            }
        }
    }
    anim();
}

function teardownBattle3D() {
    // Reset UI visibility
    document.getElementById('battle-ui').style.display = 'none';
    document.getElementById('overworld-ui').style.display = 'none';

    // Clear HTML background and remove blur effect filter
    const bgLayer = document.getElementById('battle-bg-layer');
    bgLayer.classList.remove('active');
    bgLayer.style.backgroundImage = 'none';

    // Restore sky
    scene.background = new THREE.Color(0x87CEEB);

    // Hide battle, show explore
    battleGroup.visible = false;
    mapGroup.visible = true;
    trainerGroup.visible = true;
    playerMesh.visible = true;

    // Immediately snap camera back to exploring so lerping isn't crazy
    camera.position.copy(exploreCameraPosition);

    // Remove weather particles (render loop will re-add them based on biome)
    removeWeatherParticles();
    _lastWeatherBiome = -1; // Force recreation so we don't skip re-init
}

// ── WEATHER PARTICLE SYSTEM ───────────────────────────────────────────────

/**
 * Spawn a particle cloud for the given biome.
 * Each biome defines: COUNT, spawn box, per-particle velocity, color, size, opacity.
 */
function createWeatherParticles(biomeId) {
    if (weatherParticles) removeWeatherParticles(); // safety

    // Per-biome config
    const cfg = _weatherConfig(biomeId);
    if (!cfg) return;

    const COUNT = cfg.count;
    const positions = new Float32Array(COUNT * 3);
    _weatherVelocities = new Float32Array(COUNT * 3);

    const cx = gameState === 'BATTLE' ? 0 : (playerMesh ? playerMesh.position.x : 0);
    const cz = gameState === 'BATTLE' ? 0 : (playerMesh ? playerMesh.position.z : 0);

    for (let i = 0; i < COUNT; i++) {
        // Initial scatter
        positions[i * 3] = cx + (Math.random() - 0.5) * cfg.spreadX;
        positions[i * 3 + 1] = Math.random() * cfg.heightMax;
        positions[i * 3 + 2] = cz + (Math.random() - 0.5) * cfg.spreadZ;

        // Velocity
        _weatherVelocities[i * 3] = cfg.vxBase + (Math.random() - 0.5) * cfg.vxRand;
        _weatherVelocities[i * 3 + 1] = -(cfg.vyBase + Math.random() * cfg.vyRand); // fall down
        _weatherVelocities[i * 3 + 2] = (Math.random() - 0.5) * cfg.vzRand;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
        color: cfg.color,
        size: cfg.size,
        sizeAttenuation: true,
        transparent: true,
        opacity: cfg.opacity,
        depthWrite: false
    });

    weatherParticles = new THREE.Points(geometry, material);
    scene.add(weatherParticles);
}

/** Per-biome particle configuration */
function _weatherConfig(biomeId) {
    switch (biomeId) {
        case 1: // Lush Plains – no weather particles
            return null;
        case 2: // Desert – blowing sandstorm
            return {
                count: 900,
                spreadX: 70, spreadZ: 70, heightMax: 12,
                vxBase: 0.05, vxRand: 0.06,    // strong rightward wind
                vyBase: 0.002, vyRand: 0.008,  // barely falls
                vzRand: 0.01,
                color: 0xd4a84b,   // sandy tan
                size: 0.14,
                opacity: 0.70
            };
        case 3: // Mountains – snowfall / blizzard
            return {
                count: 700,
                spreadX: 65, spreadZ: 65, heightMax: 18,
                vxBase: 0.008, vxRand: 0.012,  // gentle wind
                vyBase: 0.025, vyRand: 0.02,   // steady fall
                vzRand: 0.008,
                color: 0xdce9f5,   // icy white-blue
                size: 0.20,
                opacity: 0.85
            };
        case 4: // Deep Caves – dripping cave moisture
            return {
                count: 350,
                spreadX: 55, spreadZ: 55, heightMax: 10,
                vxBase: 0.0, vxRand: 0.003,  // nearly vertical
                vyBase: 0.06, vyRand: 0.04,   // medium-fast fall
                vzRand: 0.003,
                color: 0x4488aa,   // dark blue-green drip
                size: 0.12,
                opacity: 0.60
            };
        case 5: // Ocean – no weather particles
            return null;
        default: return null;
    }
}

/** Advance all weather particles and wrap them around the player. */
function updateWeatherParticles() {
    if (!weatherParticles) return;

    const pos = weatherParticles.geometry.attributes.position.array;
    const vel = _weatherVelocities;
    const COUNT = pos.length / 3;

    // Centre the cloud on camera/player
    const cx = gameState === 'BATTLE' ? 0 : (playerMesh ? playerMesh.position.x : 0);
    const cz = gameState === 'BATTLE' ? 0 : (playerMesh ? playerMesh.position.z : 0);
    const HALF_X = 32;
    const HALF_Z = 32;
    const HEIGHT = 20;

    // Get the config for wrapping behaviour
    const biome = _lastWeatherBiome;
    const isSandstorm = (biome === 2);

    for (let i = 0; i < COUNT; i++) {
        pos[i * 3] += vel[i * 3];
        pos[i * 3 + 1] += vel[i * 3 + 1];
        pos[i * 3 + 2] += vel[i * 3 + 2];

        if (isSandstorm) {
            // Sand wraps horizontally (wind blows right)
            if (pos[i * 3] > cx + HALF_X) {
                pos[i * 3] = cx - HALF_X;
                pos[i * 3 + 1] = Math.random() * 12;
                pos[i * 3 + 2] = cz + (Math.random() - 0.5) * HALF_Z * 2;
            }
            if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 10;
            if (pos[i * 3 + 1] > 12) pos[i * 3 + 1] = 0;
        } else {
            // All other weather falls downward – wrap at the bottom
            if (pos[i * 3 + 1] < 0) {
                // Reset to top, random x/z within cloud
                pos[i * 3] = cx + (Math.random() - 0.5) * HALF_X * 2;
                pos[i * 3 + 1] = HEIGHT;
                pos[i * 3 + 2] = cz + (Math.random() - 0.5) * HALF_Z * 2;
            }
            // Keep particles centred on the player horizontally
            if (pos[i * 3] < cx - HALF_X || pos[i * 3] > cx + HALF_X) {
                pos[i * 3] = cx + (Math.random() - 0.5) * HALF_X * 2;
                pos[i * 3 + 2] = cz + (Math.random() - 0.5) * HALF_Z * 2;
            }
            if (pos[i * 3 + 2] < cz - HALF_Z || pos[i * 3 + 2] > cz + HALF_Z) {
                pos[i * 3] = cx + (Math.random() - 0.5) * HALF_X * 2;
                pos[i * 3 + 2] = cz + (Math.random() - 0.5) * HALF_Z * 2;
            }
        }
    }

    weatherParticles.geometry.attributes.position.needsUpdate = true;
}

/** Dispose of the current weather particle system. */
function removeWeatherParticles() {
    if (!weatherParticles) return;
    scene.remove(weatherParticles);
    weatherParticles.geometry.dispose();
    weatherParticles.material.dispose();
    weatherParticles = null;
    _weatherVelocities = null;
}

/** Legacy alias so old call-sites in battle.js / etc. still compile. */
const removeSandstormParticles = removeWeatherParticles;

/** Update sky background colour and fog based on biome. */
function updateBiomeSky(biomeId) {
    // Remove any existing fog
    scene.fog = null;

    switch (biomeId) {
        case 1: // Lush Plains – bright cheerful blue
            scene.background = new THREE.Color(0x87CEEB);
            break;
        case 2: // Desert – hazy orange-yellow sky + warm fog
            scene.background = new THREE.Color(0xe8c97a);
            scene.fog = new THREE.FogExp2(0xd4a45a, 0.008);
            break;
        case 3: // Mountains – pale cold blue + light grey fog
            scene.background = new THREE.Color(0xc0d8ef);
            scene.fog = new THREE.FogExp2(0xd0dde8, 0.006);
            break;
        case 4: // Deep Caves – near-black + dense black fog
            scene.background = new THREE.Color(0x100c14);
            scene.fog = new THREE.FogExp2(0x080610, 0.05);
            break;
        case 5: // Ocean – stormy dark blue + grey-blue mist
            scene.background = new THREE.Color(0x3a6fa0);
            scene.fog = new THREE.FogExp2(0x4a7faa, 0.007);
            break;
        default:
            scene.background = new THREE.Color(0x87CEEB);
    }
}

function render() {
    if (!mapBuilt) {
        build3DMap();
        initPlayer3D();
        initTrainers3D();
        mapBuilt = true;

        // Immediately set camera position rather than smoothing from 0,0,0
        camera.position.set(
            playerMesh.position.x,
            8,
            playerMesh.position.z + 8
        );
    }

    updatePlayer3D();
    updateTrainers3D();
    updateGates3D();

    // Animate healing crosses
    const time = Date.now() * 0.002;
    healingCrosses.forEach(cross => {
        cross.rotation.y = time;
        cross.position.y = 1.2 + Math.sin(time) * 0.2; // Hover effect
    });

    if (gameState === 'EXPLORE') {
        // Smooth camera follow (Angled Top-Down View)
        const cameraOffsetZ = 8;
        const cameraOffsetY = 8;

        const targetCamX = playerMesh.position.x;
        const targetCamZ = playerMesh.position.z + cameraOffsetZ;
        const targetCamY = cameraOffsetY;

        camera.position.x += (targetCamX - camera.position.x) * 0.1;
        camera.position.z += (targetCamZ - camera.position.z) * 0.1;
        camera.position.y += (targetCamY - camera.position.y) * 0.1;

        camera.lookAt(playerMesh.position.x, 0, playerMesh.position.z);

        // Toggle weather particles based on biome
        const currentBiome = typeof player !== 'undefined' ? Math.floor(player.y / 30) + 1 : 0;
        if (currentBiome !== _lastWeatherBiome) {
            removeWeatherParticles();
            if (currentBiome >= 1 && currentBiome <= 5) {
                createWeatherParticles(currentBiome);
                updateBiomeSky(currentBiome);
            }
            _lastWeatherBiome = currentBiome;
        }
    } else if (gameState === 'BATTLE') {
        // Subtle camera pan in battle
        const targetCamX = 0;
        const targetCamY = 4;
        const targetCamZ = 10;

        // Very slow movement
        camera.position.x += (targetCamX - camera.position.x) * 0.05;
        camera.position.z += (targetCamZ - camera.position.z) * 0.05;
        camera.position.y += (targetCamY - camera.position.y) * 0.05;
        camera.lookAt(0, 1, 0);

        // Make meshes breathe
        if (battlePlayerMesh) battlePlayerMesh.position.y = Math.sin(Date.now() * 0.005) * 0.1;
        if (battleEnemyMesh) battleEnemyMesh.position.y = Math.sin((Date.now() + 500) * 0.005) * 0.1;

        // Rotate background grid slowly
        if (battleRotator) {
            battleRotator.rotation.y += 0.001;
        }
    }

    // Animate weather particles every frame regardless of state
    if (weatherParticles) updateWeatherParticles();

    renderer.render(scene, camera);
}

function gameLoop() {
    if (gameState === 'EXPLORE') {
        updatePlayer(); // Process 2D logic
        render();       // Draw 3D scene
    } else {
        // If in battle/dialogue, we might still want the background to render so it doesn't go black.
        // Usually, requestAnimationFrame keeps firing, and we just don't update player.
        // We will call renderer.render() even when paused on EXPLORE, just without updatePlayer()
        if (mapBuilt) {
            renderer.render(scene, camera);
        }
    }
    requestAnimationFrame(gameLoop);
}
