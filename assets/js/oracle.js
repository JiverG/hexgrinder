/**
 * Oracle JavaScript
 * Mythic Oracle functionality for the HexGrinder application
 * Based on the Mythic Game Master Emulator fate chart system
 * Version: 1.0
 * Last Updated: December 18, 2025
 */

// =====================
// ORACLE STATE
// =====================
let oracleOpen = false;
let oracleHistory = [];
let currentChaosFactor = 5;

// Animation state
let oracleRolling = false;
const ORACLE_MIST_DURATION = 800;   // ms for mist animation
const ORACLE_REVEAL_DURATION = 600; // ms for reveal animation
const ORACLE_COOLDOWN = 300;        // ms after reveal completes

// =====================
// MYTHIC FATE CHART DATA
// =====================

/**
 * The Fate Chart - a 2D lookup table
 * Rows: Odds levels (0-8, from "Impossible" to "Certain")
 * Columns: Chaos Factor (1-9)
 * Values: [threshold for Yes, threshold for Extreme]
 * - Roll <= extreme threshold = Extreme Yes
 * - Roll <= yes threshold = Yes
 * - Roll > yes threshold but <= 100 - extreme threshold = No
 * - Roll > 100 - extreme threshold = Extreme No
 */
const FATE_CHART = {
    // Format: [yesThreshold, extremeThreshold] for each chaos factor 1-9
    // Odds index 0 = Impossible, 8 = Certain
    odds: [
        'Impossible',
        'No Way',
        'Very Unlikely',
        'Unlikely',
        '50/50',
        'Likely',
        'Very Likely',
        'Near Sure Thing',
        'A Sure Thing'
    ],
    // Chart data: odds level -> chaos factor -> [yes%, extreme%]
    chart: [
        // Impossible
        [[10, 0], [5, 0], [5, 0], [5, 1], [5, 1], [5, 2], [10, 2], [10, 3], [15, 4]],
        // No Way
        [[15, 1], [10, 1], [10, 1], [10, 2], [15, 2], [20, 3], [25, 4], [35, 5], [45, 7]],
        // Very Unlikely
        [[20, 2], [15, 2], [15, 2], [20, 3], [25, 4], [35, 5], [45, 6], [55, 8], [65, 10]],
        // Unlikely
        [[25, 3], [20, 3], [25, 4], [30, 5], [40, 6], [50, 7], [60, 9], [70, 11], [80, 13]],
        // 50/50
        [[50, 10], [45, 9], [50, 10], [55, 11], [65, 13], [75, 15], [85, 17], [90, 19], [95, 20]],
        // Likely
        [[75, 13], [70, 11], [75, 13], [80, 15], [85, 17], [90, 18], [95, 19], [95, 20], [100, 21]],
        // Very Likely
        [[85, 15], [80, 14], [85, 16], [90, 17], [95, 18], [95, 19], [100, 20], [100, 22], [105, 24]],
        // Near Sure Thing
        [[90, 17], [85, 16], [90, 18], [95, 19], [95, 20], [100, 21], [105, 23], [110, 25], [115, 27]],
        // A Sure Thing
        [[95, 19], [90, 18], [95, 19], [100, 20], [105, 22], [110, 24], [115, 26], [120, 28], [125, 30]]
    ]
};

/**
 * Meaning tables for generating descriptive word pairs
 */
const MEANING_TABLES = {
    action: [
        'Attainment', 'Starting', 'Neglect', 'Fight', 'Recruit', 'Triumph', 'Violate', 'Oppose',
        'Malice', 'Communicate', 'Persecute', 'Increase', 'Decrease', 'Abandon', 'Gratify', 'Inquire',
        'Antagonize', 'Move', 'Waste', 'Truce', 'Release', 'Befriend', 'Judge', 'Desert',
        'Dominate', 'Procrastinate', 'Praise', 'Separate', 'Take', 'Break', 'Heal', 'Delay',
        'Stop', 'Lie', 'Return', 'Immitate', 'Struggle', 'Inform', 'Bestow', 'Postpone',
        'Expose', 'Haggle', 'Imprison', 'Release', 'Celebrate', 'Develop', 'Travel', 'Block',
        'Harm', 'Debase', 'Overindulge', 'Adjourn', 'Adversity', 'Kill', 'Disrupt', 'Usurp',
        'Create', 'Betray', 'Agree', 'Abuse', 'Oppress', 'Inspect', 'Ambush', 'Spy',
        'Attach', 'Carry', 'Open', 'Carelessness', 'Ruin', 'Extravagance', 'Trick', 'Arrive',
        'Propose', 'Divide', 'Refuse', 'Mistrust', 'Deceive', 'Cruelty', 'Intolerance', 'Trust',
        'Excitement', 'Activity', 'Assist', 'Care', 'Negligence', 'Passion', 'Work', 'Control',
        'Attract', 'Failure', 'Pursue', 'Vengeance', 'Proceedings', 'Dispute', 'Punish', 'Guide',
        'Transform', 'Overthrow', 'Oppress', 'Change'
    ],
    subject: [
        'Goals', 'Dreams', 'Environment', 'Outside', 'Inside', 'Reality', 'Allies', 'Enemies',
        'Evil', 'Good', 'Emotions', 'Opposition', 'War', 'Peace', 'The innocent', 'Love',
        'The spiritual', 'The intellectual', 'New ideas', 'Joy', 'Messages', 'Energy', 'Balance', 'Tension',
        'Friendship', 'The physical', 'A project', 'Pleasures', 'Pain', 'Possessions', 'Benefits', 'Plans',
        'Lies', 'Expectations', 'Legal matters', 'Bureaucracy', 'Business', 'A path', 'News', 'Exterior factors',
        'Advice', 'A plot', 'Competition', 'Prison', 'Illness', 'Food', 'Attention', 'Success',
        'Failure', 'Travel', 'Jealousy', 'Dispute', 'Home', 'Investment', 'Suffering', 'Wishes',
        'Tactics', 'Stalemate', 'Randomness', 'Misfortune', 'Death', 'Disruption', 'Power', 'A burden',
        'Intrigues', 'Fears', 'Ambush', 'Rumor', 'Wounds', 'Extravagance', 'A representative', 'Adversities',
        'Opulence', 'Liberty', 'Military', 'The mundane', 'Trials', 'Masses', 'Vehicle', 'Art',
        'Victory', 'Dispute', 'Riches', 'Status quo', 'Technology', 'Hope', 'Magic', 'Illusions',
        'Portals', 'Danger', 'Weapons', 'Animals', 'Weather', 'Elements', 'Nature', 'The public',
        'Leadership', 'Fame', 'Anger', 'Information'
    ]
};

/**
 * Random event focus table
 */
const EVENT_FOCUS = [
    'Remote event',
    'NPC action',
    'Introduce a new NPC',
    'Move toward a thread',
    'Move away from a thread',
    'Close a thread',
    'PC negative',
    'PC positive',
    'Ambiguous event',
    'NPC negative',
    'NPC positive'
];

// =====================
// ORACLE FUNCTIONS
// =====================

/**
 * Toggle the oracle panel open/closed
 */
function toggleOracle() {
    const tab = document.getElementById('oracleTab');
    oracleOpen = !oracleOpen;
    if (oracleOpen) {
        tab.classList.add('open');
    } else {
        tab.classList.remove('open');
    }
}

/**
 * Update the chaos factor display
 */
function updateChaosDisplay() {
    const slider = document.getElementById('chaosSlider');
    const display = document.getElementById('chaosValue');
    currentChaosFactor = parseInt(slider.value);
    display.textContent = currentChaosFactor;
}

/**
 * Disable/enable all oracle buttons
 * @param {boolean} disabled - Whether to disable buttons
 */
function setOracleButtonsDisabled(disabled) {
    const askBtn = document.querySelector('.oracle-ask-btn');
    const meaningBtns = document.querySelectorAll('.meaning-btn');

    [askBtn, ...meaningBtns].forEach(btn => {
        if (btn) {
            if (disabled) {
                btn.classList.add('disabled');
            } else {
                btn.classList.remove('disabled');
            }
        }
    });
}

/**
 * Ask the oracle a yes/no question with misty reveal animation
 */
function askOracle() {
    // Prevent rolling if already rolling
    if (oracleRolling) {
        console.log('Oracle blocked - cooldown active');
        return;
    }

    oracleRolling = true;
    setOracleButtonsDisabled(true);

    const askBtn = document.querySelector('.oracle-ask-btn');
    const resultBox = document.getElementById('oracleResultBox');
    const resultValue = document.getElementById('oracleResultValue');
    const resultDetails = document.getElementById('oracleResultDetails');
    const resultRoll = document.getElementById('oracleResultRoll');
    const eventBox = document.getElementById('oracleEventBox');

    // Start misting animation
    askBtn.classList.add('rolling');
    resultBox.style.display = 'block';
    resultBox.classList.remove('revealing');
    resultBox.classList.add('misting');
    resultValue.classList.remove('revealed');
    resultValue.textContent = '?';
    resultValue.className = 'oracle-result-value';
    resultDetails.textContent = '';
    resultRoll.textContent = '';
    eventBox.style.display = 'none';

    // After mist builds, reveal the answer
    setTimeout(() => {
        // Perform the actual oracle calculation
        askOracleInternal();

        // Transition from misting to revealing
        resultBox.classList.remove('misting');
        resultBox.classList.add('revealing');
        resultValue.classList.add('revealed');

        askBtn.classList.remove('rolling');

        // Clean up classes after reveal animation
        setTimeout(() => {
            resultBox.classList.remove('revealing');
            resultValue.classList.remove('revealed');
        }, ORACLE_REVEAL_DURATION);

        // Re-enable buttons after cooldown
        setTimeout(() => {
            oracleRolling = false;
            setOracleButtonsDisabled(false);
        }, ORACLE_COOLDOWN);

    }, ORACLE_MIST_DURATION);
}

/**
 * Internal oracle calculation (called after animation)
 */
function askOracleInternal() {
    const oddsSelect = document.getElementById('oddsSelect');
    const oddsIndex = parseInt(oddsSelect.value);
    const oddsName = FATE_CHART.odds[oddsIndex];

    // Get the chart values for this odds/chaos combination
    const chartRow = FATE_CHART.chart[oddsIndex];
    const [yesThreshold, extremeThreshold] = chartRow[currentChaosFactor - 1];

    // Roll d100
    const roll = Math.floor(Math.random() * 100) + 1;

    // Determine result
    let result, resultClass;
    if (roll <= extremeThreshold) {
        result = 'Extreme Yes';
        resultClass = 'extreme-yes';
    } else if (roll <= yesThreshold) {
        result = 'Yes';
        resultClass = 'yes';
    } else if (roll > 100 - extremeThreshold) {
        result = 'Extreme No';
        resultClass = 'extreme-no';
    } else {
        result = 'No';
        resultClass = 'no';
    }

    // Check for random event (doubles and within range)
    let randomEvent = null;
    const tensDigit = Math.floor(roll / 10);
    const onesDigit = roll % 10;
    if (tensDigit === onesDigit && roll <= currentChaosFactor * 11) {
        randomEvent = generateRandomEvent();
    }

    // Display result
    displayOracleResult(result, resultClass, roll, oddsName, randomEvent);

    // Add to history
    addToOracleHistory(oddsName, result, resultClass, roll, randomEvent);
}

/**
 * Generate a random event
 * @returns {object} Random event with focus and meaning
 */
function generateRandomEvent() {
    const focusRoll = Math.floor(Math.random() * 100) + 1;
    let focus;

    if (focusRoll <= 7) focus = EVENT_FOCUS[0];
    else if (focusRoll <= 28) focus = EVENT_FOCUS[1];
    else if (focusRoll <= 35) focus = EVENT_FOCUS[2];
    else if (focusRoll <= 45) focus = EVENT_FOCUS[3];
    else if (focusRoll <= 52) focus = EVENT_FOCUS[4];
    else if (focusRoll <= 55) focus = EVENT_FOCUS[5];
    else if (focusRoll <= 67) focus = EVENT_FOCUS[6];
    else if (focusRoll <= 75) focus = EVENT_FOCUS[7];
    else if (focusRoll <= 83) focus = EVENT_FOCUS[8];
    else if (focusRoll <= 92) focus = EVENT_FOCUS[9];
    else focus = EVENT_FOCUS[10];

    return {
        focus: focus,
        action: getRandomMeaning('action'),
        subject: getRandomMeaning('subject')
    };
}

/**
 * Get a random word from a meaning table
 * @param {string} table - 'action' or 'subject'
 * @returns {string} Random word
 */
function getRandomMeaning(table) {
    const words = MEANING_TABLES[table];
    return words[Math.floor(Math.random() * words.length)];
}

/**
 * Roll on meaning tables and display result with misty reveal animation
 * @param {string} tableType - 'action', 'subject', or 'both'
 */
function rollMeaning(tableType) {
    // Prevent rolling if already rolling
    if (oracleRolling) {
        console.log('Meaning roll blocked - cooldown active');
        return;
    }

    oracleRolling = true;
    setOracleButtonsDisabled(true);

    const clickedBtn = event?.target?.closest('.meaning-btn');
    const resultEl = document.getElementById('meaningResult');
    const wordsEl = document.getElementById('meaningResultWords');

    // Start misting animation
    resultEl.style.display = 'block';
    resultEl.classList.remove('revealing');
    resultEl.classList.add('misting');
    wordsEl.classList.remove('revealed');
    wordsEl.textContent = '...';

    if (clickedBtn) {
        clickedBtn.classList.add('rolling');
    }

    // After mist builds, reveal the result
    setTimeout(() => {
        // Calculate result
        let result = '';
        if (tableType === 'action') {
            result = getRandomMeaning('action');
        } else if (tableType === 'subject') {
            result = getRandomMeaning('subject');
        } else if (tableType === 'both') {
            result = getRandomMeaning('action') + ' + ' + getRandomMeaning('subject');
        } else if (tableType === 'event') {
            const event = generateRandomEvent();
            result = event.focus + ': ' + event.action + ' + ' + event.subject;
        }

        wordsEl.textContent = result;

        // Transition from misting to revealing
        resultEl.classList.remove('misting');
        resultEl.classList.add('revealing');
        wordsEl.classList.add('revealed');

        if (clickedBtn) {
            clickedBtn.classList.remove('rolling');
        }

        // Clean up classes after reveal animation
        setTimeout(() => {
            resultEl.classList.remove('revealing');
            wordsEl.classList.remove('revealed');
        }, 400);

        // Re-enable buttons after cooldown
        setTimeout(() => {
            oracleRolling = false;
            setOracleButtonsDisabled(false);
        }, ORACLE_COOLDOWN);

    }, ORACLE_MIST_DURATION - 200); // Slightly faster for meaning rolls
}

/**
 * Display the oracle result in the UI
 * @param {string} result - The result text
 * @param {string} resultClass - CSS class for styling
 * @param {number} roll - The d100 roll
 * @param {string} odds - The odds level used
 * @param {object|null} randomEvent - Random event if triggered
 */
function displayOracleResult(result, resultClass, roll, odds, randomEvent) {
    const resultBox = document.getElementById('oracleResultBox');
    const resultValue = document.getElementById('oracleResultValue');
    const resultDetails = document.getElementById('oracleResultDetails');
    const resultRoll = document.getElementById('oracleResultRoll');
    const eventBox = document.getElementById('oracleEventBox');
    const eventText = document.getElementById('oracleEventText');

    // Show result box
    resultBox.style.display = 'block';

    // Set result value and class
    resultValue.textContent = result;
    resultValue.className = 'oracle-result-value ' + resultClass;

    // Set details
    resultDetails.textContent = odds + ' at Chaos ' + currentChaosFactor;
    resultRoll.textContent = 'd100: ' + roll;

    // Handle random event
    if (randomEvent) {
        eventBox.style.display = 'block';
        eventText.textContent = randomEvent.focus + ': ' + randomEvent.action + ' + ' + randomEvent.subject;
    } else {
        eventBox.style.display = 'none';
    }
}

/**
 * Add a result to the oracle history
 * @param {string} odds - The odds level
 * @param {string} result - The result
 * @param {string} resultClass - CSS class
 * @param {number} roll - The roll value
 * @param {object|null} randomEvent - Random event if any
 */
function addToOracleHistory(odds, result, resultClass, roll, randomEvent) {
    oracleHistory.unshift({
        odds: odds,
        chaos: currentChaosFactor,
        result: result,
        resultClass: resultClass,
        roll: roll,
        randomEvent: randomEvent,
        timestamp: new Date()
    });

    // Keep only last 20 entries
    if (oracleHistory.length > 20) {
        oracleHistory = oracleHistory.slice(0, 20);
    }

    renderOracleHistory();
}

/**
 * Render the oracle history list in the UI
 */
function renderOracleHistory() {
    const historyEl = document.getElementById('oracleHistory');

    if (oracleHistory.length === 0) {
        historyEl.innerHTML = '<div class="empty-state">No questions yet</div>';
        return;
    }

    historyEl.innerHTML = oracleHistory.map(entry => {
        let eventHtml = '';
        if (entry.randomEvent) {
            eventHtml = `<div style="font-size:0.75rem;color:var(--accent-gold);margin-top:0.25rem;">Event: ${entry.randomEvent.focus}</div>`;
        }
        return `
            <div class="oracle-history-entry">
                <div class="oracle-history-question">${entry.odds} (Chaos ${entry.chaos})</div>
                <div class="oracle-history-answer">
                    <span class="oracle-history-result ${entry.resultClass}">${entry.result}</span>
                    <span class="oracle-history-meta">d100: ${entry.roll}</span>
                </div>
                ${eventHtml}
            </div>
        `;
    }).join('');
}

/**
 * Clear all oracle history
 */
function clearOracleHistory() {
    if (oracleHistory.length === 0) return;

    if (confirm('Clear all oracle history?')) {
        oracleHistory = [];
        renderOracleHistory();

        // Also hide result boxes
        document.getElementById('oracleResultBox').style.display = 'none';
        document.getElementById('oracleEventBox').style.display = 'none';
        document.getElementById('meaningResult').style.display = 'none';
    }
}

/**
 * Adjust chaos factor up or down
 * @param {number} delta - Amount to change (+1 or -1)
 */
function adjustChaos(delta) {
    const slider = document.getElementById('chaosSlider');
    let newValue = currentChaosFactor + delta;
    newValue = Math.max(1, Math.min(9, newValue));
    slider.value = newValue;
    updateChaosDisplay();
}

// =====================
// INITIALIZATION
// =====================

/**
 * Initialize oracle when DOM is ready
 */
function initializeOracle() {
    console.log('Mythic Oracle initialized successfully');

    // Set initial chaos display
    const slider = document.getElementById('chaosSlider');
    if (slider) {
        updateChaosDisplay();
    }
}

// Auto-initialize when included in a page with DOMContentLoaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeOracle);
} else {
    // DOM already loaded
    initializeOracle();
}
