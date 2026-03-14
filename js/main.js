// Global State
let gameState = 'EXPLORE'; // 'EXPLORE' or 'BATTLE'

// Start the game
function init() {
    // Hide battle UI initially
    document.getElementById('battle-ui').style.display = 'none';

    // Start game loop
    requestAnimationFrame(gameLoop);
}

// Ensure fonts and images (if any) are loaded before starting
window.onload = init;
