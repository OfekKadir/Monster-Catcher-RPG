const TILE_SIZE = 32;

// Map dimensions logic
const MAP_WIDTH = 50;
const MAP_HEIGHT = 150;

const TILES = {
    GRASS: 0,
    TREE: 1,
    DIRT: 2,
    HOUSE: 3,
    LAB: 4,
    TALL_GRASS: 5,
    SAND: 6,
    CACTUS: 7,
    ROCK: 8,
    CLIFF: 9,
    CAVE_DIRT: 10,
    STALAGMITE: 11,
    WATER: 12,
    DEEP_WATER: 13,
    GATE_FOREST: 14,
    GATE_DESERT: 15,
    GATE_MOUNTAIN: 16,
    GATE_CAVE: 17,
    TRAINER: 18
};

// Procedurally generate 5 biomes
const tilemap = Array(MAP_HEIGHT).fill(0).map((_, r) => {
    return Array(MAP_WIDTH).fill(0).map((_, c) => {
        // Vertical Borders
        if (c === 0 || c === MAP_WIDTH - 1) return TILES.TREE;

        const biome = Math.floor(r / 30) + 1; // 1 to 5

        // Define Gates separating biomes
        if (r > 0 && r % 30 === 0 && r < 150) {
            // It's a border row between biomes
            if (c >= 22 && c <= 26) {
                if (biome === 2) return TILES.GATE_FOREST;
                if (biome === 3) return TILES.GATE_DESERT;
                if (biome === 4) return TILES.GATE_MOUNTAIN;
                if (biome === 5) return TILES.GATE_CAVE;
            }
            if (biome === 2) return TILES.ROCK;
            if (biome === 3) return TILES.CLIFF;
            if (biome === 4) return TILES.STALAGMITE;
            if (biome === 5) return TILES.DEEP_WATER;
            return TILES.TREE;
        }

        // BIOME 1: Lush Plains (r=0 to 29)
        if (biome === 1) {
            if (r === 0) return TILES.TREE; // top border
            // Town Area (Top Leftish)
            if (r >= 2 && r <= 6 && c >= 2 && c <= 12) {
                if (r === 6 && c === 9) return TILES.LAB;
                return TILES.GRASS;
            }
            // Tall Grass Patches
            if ((r >= 10 && r <= 15 && c >= 5 && c <= 15) ||
                (r >= 20 && r <= 28 && c >= 30 && c <= 45)) {
                return TILES.TALL_GRASS;
            }
            // Central Dirt Path leading down
            if (c >= 23 && c <= 25 && r > 6) return TILES.DIRT;
            if (Math.random() < 0.05) return TILES.TREE;
            return TILES.GRASS;
        }

        // BIOME 2: Arid Desert (r=30 to 59)
        if (biome === 2) {
            // Restoration Center
            if (c === 20 && r === 35) return TILES.LAB;
            if (r === 36 && c >= 21 && c <= 22) return TILES.SAND;

            // Main Path
            if (c >= 23 && c <= 25) return TILES.DIRT;
            if (Math.random() < 0.1) return TILES.CACTUS;
            if (Math.random() < 0.05) return TILES.ROCK;
            return TILES.SAND;
        }

        // BIOME 3: High Mountains (r=60 to 89)
        if (biome === 3) {
            // Restoration Center
            if (c === 20 && r === 65) return TILES.LAB;
            if (r === 66 && c >= 21 && c <= 22) return TILES.DIRT;

            // Main Path
            if (c >= 23 && c <= 25) return TILES.DIRT;
            if (Math.random() < 0.15) return TILES.CLIFF;
            if (Math.random() < 0.05) return TILES.ROCK;
            return (Math.random() < 0.5) ? TILES.DIRT : TILES.ROCK; // Rocky ground
        }

        // BIOME 4: Deep Caves (r=90 to 119)
        if (biome === 4) {
            // Restoration Center
            if (c === 20 && r === 95) return TILES.LAB;
            if (r === 96 && c >= 21 && c <= 22) return TILES.CAVE_DIRT;

            // Main Path
            if (c >= 23 && c <= 25) return TILES.DIRT;
            if (Math.random() < 0.15) return TILES.STALAGMITE;
            return TILES.CAVE_DIRT;
        }

        // BIOME 5: Ocean (r=120 to 149)
        if (biome === 5) {
            if (r === MAP_HEIGHT - 1) return TILES.DEEP_WATER; // bottom border

            // Restoration Center Island
            if (c === 20 && r === 125) return TILES.LAB;
            if (r === 126 && c >= 21 && c <= 22) return TILES.SAND;

            // Main Path (Wooden bridge / shallows)
            if (c >= 23 && c <= 25) return TILES.WATER; // we will let player walk on deep water? Wait, let's make a dirt path acting as sandbar
            if (c >= 23 && c <= 25) return TILES.SAND;

            // Random islands
            if (Math.random() < 0.1) return TILES.SAND;
            return TILES.DEEP_WATER;
        }

        return TILES.GRASS;
    });
});

// Helper to determine if tile is solid
function isSolid(tileIndex) {
    return [TILES.TREE, TILES.HOUSE, TILES.LAB, TILES.CACTUS, TILES.CLIFF, TILES.STALAGMITE].includes(tileIndex);
}

// Helper to determine if tile is an encounter zone
function isEncounterZone(tileIndex) {
    return [TILES.TALL_GRASS, TILES.SAND, TILES.CAVE_DIRT, TILES.DEEP_WATER, TILES.ROCK].includes(tileIndex);
}

// Elemental Advantages System (Perfectly Balanced 5-Way Cycle)
// Desert > Grass > Water > Rock > Electric > Desert
const TYPE_EFFECTIVENESS = {
    desert: { strongAgainst: ['grass', 'leaf', 'pollen', 'electric'], weakTo: ['water', 'rock'] },
    grass: { strongAgainst: ['water', 'rock'], weakTo: ['desert', 'electric'] },
    leaf: { strongAgainst: ['water', 'rock'], weakTo: ['desert', 'electric'] },
    pollen: { strongAgainst: ['water', 'rock'], weakTo: ['desert', 'electric'] },
    water: { strongAgainst: ['rock', 'desert'], weakTo: ['grass', 'leaf', 'pollen', 'electric'] },
    rock: { strongAgainst: ['electric', 'desert'], weakTo: ['water', 'grass', 'leaf', 'pollen'] },
    electric: { strongAgainst: ['water', 'grass', 'leaf', 'pollen'], weakTo: ['rock', 'desert'] },
    normal: { strongAgainst: [], weakTo: [] } // Normal is purely neutral
};

const MOVES = {
    TACKLE: { name: "Tackle", type: "normal", power: 4, energyCost: 2, effect: null },
    FOCUS: { name: "Focus", type: "normal", power: 0, energyCost: 5, effect: "buff" },
    SOOTHING_SCENT: { name: "Soothing Scent", type: "leaf", power: 2, energyCost: 4, effect: "debuff_energy" },
    AROMA_SLEEP: { name: "Aroma Sleep", type: "pollen", power: 0, energyCost: 6, effect: "sleep" },
    BONE_CRUNCH: { name: "Bone Crunch", type: "desert", power: 7, energyCost: 6, effect: "debuff_defense" },
    SANDSTORM: { name: "Sandstorm", type: "desert", power: 5, energyCost: 5, effect: "blind" },
    ORE_SHIELD: { name: "Ore Shield", type: "rock", power: 0, energyCost: 5, effect: "buff_defense" },
    BINARY_STRIKE: { name: "Binary Strike", type: "electric", power: 6, energyCost: 4, effect: "binary" },
    COMPOUND_SURGE: { name: "Compound Surge", type: "water", power: 5, energyCost: 4, effect: "compound" },
    MARKET_CRASH: { name: "Market Crash", type: "water", power: 0, energyCost: 0, effect: "crash" },
    // Evolution moves
    SOLAR_BURST: { name: "Solar Burst", type: "leaf", power: 9, energyCost: 7, effect: null },
    TIDAL_WAVE: { name: "Tidal Wave", type: "water", power: 10, energyCost: 8, effect: "debuff_defense" },
    IRON_FORTRESS: { name: "Iron Fortress", type: "rock", power: 0, energyCost: 6, effect: "buff_defense" },
    OVERLOAD: { name: "Overload", type: "electric", power: 10, energyCost: 7, effect: null },
    DUST_STORM: { name: "Dust Storm", type: "desert", power: 8, energyCost: 6, effect: "debuff_energy" }
};

const MONSTER_SPECIES = [
    // World 1
    { name: "Melissa", type: "grass", color: "#90ee90", shape: "tall", baseHp: 17, attack: 6, sizeScale: 1.2, passive: null, image: "assets/textures/sprite_melissa_front.png", backImage: "assets/textures/sprite_melissa_back.png", moves: [MOVES.TACKLE, MOVES.SOOTHING_SCENT], evolution: { level: 16, into: "Verdantis" } },
    { name: "Lavender", type: "grass", color: "#9370db", shape: "wide", baseHp: 28, attack: 3, sizeScale: 1.1, passive: null, image: "assets/textures/sprite_lavender_front.png", backImage: "assets/textures/sprite_lavender_back.png", moves: [MOVES.TACKLE, MOVES.AROMA_SLEEP], evolution: { level: 16, into: "Verdantis" } },
    // World 1 – EVOLVED
    { name: "Verdantis", type: "grass", color: "#228b22", shape: "tall", baseHp: 36, attack: 14, sizeScale: 1.5, passive: "Regen", image: "assets/textures/sprite_verdantis_front.png", backImage: "assets/textures/sprite_verdantis_back.png", moves: [MOVES.SOOTHING_SCENT, MOVES.SOLAR_BURST, MOVES.AROMA_SLEEP, MOVES.FOCUS], evolution: null },
    // World 2
    { name: "Crucuta", type: "desert", color: "#c2b280", shape: "wide", baseHp: 22, attack: 8, sizeScale: 1.4, passive: null, image: "assets/textures/sprite_crucuta_front.png", backImage: "assets/textures/sprite_crucuta_back.png", moves: [MOVES.TACKLE, MOVES.BONE_CRUNCH, MOVES.SANDSTORM], evolution: { level: 16, into: "Duneking" } },
    // World 2 – EVOLVED
    { name: "Duneking", type: "desert", color: "#a0522d", shape: "wide", baseHp: 44, attack: 17, sizeScale: 1.7, passive: null, image: "assets/textures/sprite_duneking_front.png", backImage: "assets/textures/sprite_duneking_back.png", moves: [MOVES.BONE_CRUNCH, MOVES.DUST_STORM, MOVES.SANDSTORM, MOVES.FOCUS], evolution: null },
    // World 3
    { name: "Hexaram", type: "rock", color: "#8b7355", shape: "square", baseHp: 35, attack: 5, sizeScale: 1.3, passive: null, image: "assets/textures/sprite_hexaram_front.png", backImage: "assets/textures/sprite_hexaram_back.png", moves: [MOVES.TACKLE, MOVES.ORE_SHIELD], evolution: { level: 16, into: "Hexathorn" } },
    // World 3 – EVOLVED
    { name: "Hexathorn", type: "rock", color: "#4a3728", shape: "square", baseHp: 60, attack: 12, sizeScale: 1.7, passive: null, image: "assets/textures/sprite_hexathorn_front.png", backImage: "assets/textures/sprite_hexathorn_back.png", moves: [MOVES.ORE_SHIELD, MOVES.IRON_FORTRESS, MOVES.BONE_CRUNCH, MOVES.TACKLE], evolution: null },
    // World 4
    { name: "Qubyte", type: "electric", color: "#00ffff", shape: "tall", baseHp: 20, attack: 7, sizeScale: 1.0, passive: "Quantum Phase", image: "assets/textures/sprite_qubyte_front.png", backImage: "assets/textures/sprite_qubyte_back.png", moves: [MOVES.TACKLE, MOVES.BINARY_STRIKE], evolution: { level: 16, into: "Tessera" } },
    // World 4 – EVOLVED
    { name: "Tessera", type: "electric", color: "#00bfff", shape: "tall", baseHp: 38, attack: 16, sizeScale: 1.4, passive: "Quantum Phase", image: "assets/textures/sprite_tessera_front.png", backImage: "assets/textures/sprite_tessera_back.png", moves: [MOVES.BINARY_STRIKE, MOVES.OVERLOAD, MOVES.COMPOUND_SURGE, MOVES.FOCUS], evolution: null },
    // World 5
    { name: "Divi-Whale", type: "water", color: "#ffd700", shape: "wide", baseHp: 40, attack: 4, sizeScale: 2.0, passive: null, image: "assets/textures/sprite_divi_whale_front.png", backImage: "assets/textures/sprite_divi_whale_back.png", moves: [MOVES.TACKLE, MOVES.COMPOUND_SURGE, MOVES.MARKET_CRASH], evolution: { level: 16, into: "Giga-Whale" } },
    // World 5 – EVOLVED
    { name: "Giga-Whale", type: "water", color: "#00ced1", shape: "wide", baseHp: 75, attack: 12, sizeScale: 2.5, passive: null, image: "assets/textures/sprite_giga_whale_front.png", backImage: "assets/textures/sprite_giga_whale_back.png", moves: [MOVES.COMPOUND_SURGE, MOVES.TIDAL_WAVE, MOVES.MARKET_CRASH, MOVES.FOCUS], evolution: null }
];

function createMonsterInstance(speciesName, level = 1) {
    const species = MONSTER_SPECIES.find(s => s.name === speciesName) || MONSTER_SPECIES[0];

    // Retroactive Evolution: If spawning above evolution level, spawn evolved form instead
    if (species.evolution && level >= species.evolution.level) {
        return createMonsterInstance(species.evolution.into, level);
    }

    const variance = Math.floor(Math.random() * 3); // small base variance

    // Level Scaling
    const hp = Math.max(1, species.baseHp + variance + (level * 2));
    const attack = species.attack + Math.floor(variance / 2) + Math.floor(level * 1.5);

    // Calculate base kills needed for this level so XP bar starts at 0%
    let startingKills = 0;
    if (level > 1) {
        startingKills = ((level - 1) * (level - 1)) + 1;
    }

    return {
        id: Math.random().toString(36).substr(2, 9),
        name: species.name,
        type: species.type,
        level: level,
        kills: startingKills,
        hp: hp,
        maxHp: hp,
        energy: 20,
        maxEnergy: 20,
        attack: attack,
        color: species.color,
        shape: species.shape,
        sizeScale: species.sizeScale,
        passive: species.passive,
        image: species.image || null,
        backImage: species.backImage || null,
        moves: species.moves,
        isStunned: false,
        isBlinded: false, // For Sandstorm
        sleepTurns: 0,
        energyDebuffTurns: 0,
        nextAttackMultiplier: 1.0,
        defenseMultiplier: 1.0,      // Used by Ore Shield / Bone Crunch
        consecutiveMoveCount: 0,     // Used by Compound Surge
        lastMoveUsed: null,          // Used to track consecutive uses
        evolution: species.evolution || null  // Evolution metadata
    };
}

function generateWildMonster() {
    // Determine player biome to scale levels
    let biomeId = 1;
    if (typeof player !== 'undefined') {
        biomeId = Math.floor(player.y / 30) + 1;
    }

    // Scale level based on biome + random variance
    const minLevel = (biomeId * 3) - 2; // B1:1, B2:4, B3:7...
    const maxLevel = biomeId * 4;       // B1:4, B2:8, B3:12...
    const randomLevel = Math.floor(Math.random() * (maxLevel - minLevel + 1)) + minLevel;

    // Filter spawns strictly by Biome
    let spawnPool = [];
    if (biomeId === 1) {
        spawnPool = MONSTER_SPECIES.filter(s => s.name === "Melissa");
    } else if (biomeId === 2) {
        spawnPool = MONSTER_SPECIES.filter(s => s.name === "Crucuta");
    } else if (biomeId === 3) {
        spawnPool = MONSTER_SPECIES.filter(s => s.name === "Hexaram");
    } else if (biomeId === 4) {
        spawnPool = MONSTER_SPECIES.filter(s => s.name === "Qubyte");
    } else {
        spawnPool = MONSTER_SPECIES.filter(s => s.name === "Divi-Whale");
    }

    // Failsafe
    if (spawnPool.length === 0) spawnPool = [MONSTER_SPECIES[0]];

    const species = spawnPool[Math.floor(Math.random() * spawnPool.length)];
    return createMonsterInstance(species.name, randomLevel);
}

// Player's starter logic
const STARTER_TEMPLATE = MONSTER_SPECIES[0]; // Melissa

const COLORS = {
    GRASS: "#78c850",
    TREE: "#389030",
    DIRT: "#d0b078",
    HOUSE: "#f87878",
    LAB: "#80c0f8",
    TALL_GRASS: "#48a048",
    SAND: "#f8e070",
    CACTUS: "#20a020",
    ROCK: "#b09060",
    CLIFF: "#808080",
    CAVE_DIRT: "#403020",
    STALAGMITE: "#606060",
    WATER: "#38b0f8",
    DEEP_WATER: "#106090",
    GATE_FOREST: "#20a020",
    GATE_DESERT: "#f8e070",
    GATE_MOUNTAIN: "#b09060",
    GATE_CAVE: "#808080",
    TRAINER: "#f888f8",
    PLAYER: "#f8d030" // Yellow
};

const TRAINERS = [
    // World 1
    {
        id: "t1", x: 20, y: 15, name: "Youngster Ben", biomeId: 1, difficulty: "Easy", defeated: false,
        image: "assets/textures/subboss_forest.png", isSubBoss: true,
        team: [createMonsterInstance("Melissa", 2)]
    },
    {
        id: "t2", x: 38, y: 25, name: "Boss Terry", biomeId: 1, difficulty: "Hard", defeated: false,
        image: "assets/textures/boss_forest.png",
        team: [createMonsterInstance("Melissa", 3), createMonsterInstance("Melissa", 4)]
    },
    // World 2
    {
        id: "t3", x: 15, y: 40, name: "Desert Dan", biomeId: 2, difficulty: "Medium", defeated: false,
        image: "assets/textures/subboss_desert.png", isSubBoss: true,
        team: [createMonsterInstance("Crucuta", 6)]
    },
    {
        id: "t4", x: 35, y: 55, name: "Pack Leader Sandy", biomeId: 2, difficulty: "Hard", defeated: false,
        image: "assets/textures/boss_desert.png",
        team: [createMonsterInstance("Crucuta", 7), createMonsterInstance("Crucuta", 8)]
    },
    // World 3
    {
        id: "t5", x: 10, y: 70, name: "Climber Alex", biomeId: 3, difficulty: "Medium", defeated: false,
        image: "assets/textures/subboss_mountain.png", isSubBoss: true,
        team: [createMonsterInstance("Hexaram", 10)]
    },
    {
        id: "t6", x: 40, y: 85, name: "Mountain Boss Cliff", biomeId: 3, difficulty: "Hard", defeated: false,
        image: "assets/textures/boss_mountain.png",
        team: [createMonsterInstance("Hexaram", 12), createMonsterInstance("Hexaram", 13)]
    },
    // World 4
    {
        id: "t7", x: 20, y: 100, name: "Hacker Max", biomeId: 4, difficulty: "Medium", defeated: false,
        image: "assets/textures/subboss_cave.png", isSubBoss: true,
        team: [createMonsterInstance("Qubyte", 15)]
    },
    {
        id: "t8", x: 30, y: 115, name: "Cave Boss Roxy", biomeId: 4, difficulty: "Hard", defeated: false,
        image: "assets/textures/boss_cave.png",
        team: [createMonsterInstance("Qubyte", 15), createMonsterInstance("Qubyte", 16)]
    },
    // World 5
    {
        id: "t9", x: 15, y: 130, name: "Broker Joy", biomeId: 5, difficulty: "Medium", defeated: false,
        image: "assets/textures/subboss_ocean.png", isSubBoss: true,
        team: [createMonsterInstance("Divi-Whale", 18)]
    },
    {
        id: "t10", x: 35, y: 145, name: "Ocean Boss Marina", biomeId: 5, difficulty: "Hard", defeated: false,
        image: "assets/textures/boss_ocean.png",
        team: [createMonsterInstance("Divi-Whale", 20), createMonsterInstance("Divi-Whale", 22)]
    }
];
