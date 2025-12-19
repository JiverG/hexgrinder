/**
 * Dice Roller JavaScript
 * Functionality for the HexGrinder dice roller component
 * Version: 1.0
 * Last Updated: November 29, 2025
 */

// =====================
// DICE ROLLER STATE
// =====================
let diceRollerOpen = true;
let diceHistory = [];
let currentModifier = 0;

// =====================
// DICE ROLLER FUNCTIONS
// =====================

/**
 * Toggle the dice roller panel open/closed
 */
function toggleDiceRoller() {
    const tab = document.getElementById('diceRollerTab');
    diceRollerOpen = !diceRollerOpen;
    if (diceRollerOpen) {
        tab.classList.add('open');
    } else {
        tab.classList.remove('open');
    }
}

/**
 * Roll a single die or multiple dice
 * @param {number} sides - Number of sides on the die
 * @param {number} count - Number of dice to roll (default: 1)
 * @returns {number} Final result including modifiers
 */
function rollDice(sides, count = 1) {
    const rolls = [];
    let total = 0;
    
    // Roll each die
    for (let i = 0; i < count; i++) {
        const roll = Math.floor(Math.random() * sides) + 1;
        rolls.push(roll);
        total += roll;
    }
    
    // Apply modifier
    const finalResult = total + currentModifier;
    
    // Display result
    displayDiceResult(finalResult, rolls, sides, count, currentModifier);
    
    // Add to history
    addToHistory(rolls, sides, count, currentModifier, finalResult);
    
    return finalResult;
}

/**
 * Roll a dice pool based on user input
 */
function rollDicePool() {
    const count = parseInt(document.getElementById('dicePoolCount').value);
    const sides = parseInt(document.getElementById('dicePoolType').value);
    
    // Validate input
    if (count < 1 || count > 99) {
        alert('Please enter a number between 1 and 99');
        return;
    }
    
    rollDice(sides, count);
}

/**
 * Apply a modifier to all rolls
 * @param {string} operation - 'add' or 'subtract'
 */
function applyModifier(operation) {
    if (operation === 'add') {
        currentModifier += 1;
    } else if (operation === 'subtract') {
        currentModifier -= 1;
    }
    
    updateModifierDisplay();
}

/**
 * Clear the current modifier
 */
function clearModifier() {
    currentModifier = 0;
    updateModifierDisplay();
}

/**
 * Update the modifier input to show current modifier
 */
function updateModifierDisplay() {
    const input = document.getElementById('modifierValue');
    input.value = currentModifier;
}

/**
 * Handle manual input changes to the modifier
 */
function onModifierInputChange() {
    const input = document.getElementById('modifierValue');
    const newValue = parseInt(input.value) || 0;
    currentModifier = newValue;
}

/**
 * Display the dice roll result in the UI
 * @param {number} result - Final result
 * @param {Array} rolls - Individual die results
 * @param {number} sides - Die type
 * @param {number} count - Number of dice rolled
 * @param {number} modifier - Applied modifier
 */
function displayDiceResult(result, rolls, sides, count, modifier) {
    const resultBox = document.getElementById('diceResultBox');
    const resultValue = document.getElementById('diceResultValue');
    const resultDetails = document.getElementById('diceResultDetails');
    
    resultBox.style.display = 'block';
    resultValue.textContent = result;
    
    // Build details string
    let details = '';
    if (count === 1) {
        details = `1d${sides}`;
    } else {
        details = `${count}d${sides}: [${rolls.join(', ')}] = ${rolls.reduce((a, b) => a + b, 0)}`;
    }
    
    // Add modifier to details if present
    if (modifier !== 0) {
        details += modifier >= 0 ? ` + ${modifier}` : ` - ${Math.abs(modifier)}`;
    }
    
    resultDetails.textContent = details;
}

/**
 * Add a roll to the history
 * @param {Array} rolls - Individual die results
 * @param {number} sides - Die type
 * @param {number} count - Number of dice rolled
 * @param {number} modifier - Applied modifier
 * @param {number} finalResult - Final result
 */
function addToHistory(rolls, sides, count, modifier, finalResult) {
    // Build roll text
    let rollText = '';
    if (count === 1) {
        rollText = `1d${sides}`;
    } else {
        rollText = `${count}d${sides}`;
    }
    
    // Add modifier to roll text if present
    if (modifier !== 0) {
        rollText += modifier >= 0 ? ` +${modifier}` : ` ${modifier}`;
    }
    
    // Add to history array (newest first)
    diceHistory.unshift({
        roll: rollText,
        result: finalResult,
        timestamp: new Date()
    });
    
    // Keep only last 20 rolls
    if (diceHistory.length > 20) {
        diceHistory = diceHistory.slice(0, 20);
    }
    
    renderDiceHistory();
}

/**
 * Render the dice history list in the UI
 */
function renderDiceHistory() {
    const historyEl = document.getElementById('diceHistory');
    
    if (diceHistory.length === 0) {
        historyEl.innerHTML = '<div class="empty-state">No rolls yet</div>';
        return;
    }
    
    historyEl.innerHTML = diceHistory.map(entry => `
        <div class="dice-history-entry">
            <span class="dice-history-roll">${entry.roll}</span>
            <span class="dice-history-result">${entry.result}</span>
        </div>
    `).join('');
}

/**
 * Clear all dice roll history
 */
function clearDiceHistory() {
    if (diceHistory.length === 0) return;
    
    if (confirm('Clear all roll history?')) {
        diceHistory = [];
        renderDiceHistory();
    }
}

// =====================
// INITIALIZATION
// =====================

/**
 * Initialize dice roller when DOM is ready
 * This is called automatically when the page loads
 */
function initializeDiceRoller() {
    console.log('Dice Roller initialized successfully');

    // Open the dice roller on page load
    const tab = document.getElementById('diceRollerTab');
    if (tab && diceRollerOpen) {
        tab.classList.add('open');
    }
}

// Auto-initialize when included in a page with DOMContentLoaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeDiceRoller);
} else {
    // DOM already loaded
    initializeDiceRoller();
}
