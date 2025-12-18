<?php
/**
 * Global Tabs Template
 *
 * Contains the Subscriber Options, Oracle, and Dice tabs that appear on all HexGrinder pages.
 * This template is included via wp_footer hook on pages with HexGrinder shortcodes.
 *
 * Variables that can be set before including:
 * - $show_save_buttons (bool) - Whether to show Save/Save As buttons in the menu
 * - $map_data (object) - Map data object for pre-filling save form
 */

if (!defined('ABSPATH')) {
    exit;
}

$is_logged_in = is_user_logged_in();
$show_save_buttons = isset($show_save_buttons) ? $show_save_buttons : false;
?>

<!-- Menu Tab (Slide-out Panel) -->
<div class="menu-tab" id="menuTab">
    <div class="menu-handle" onclick="toggleMenu()">
        📂 Subscriber Options
    </div>
    <div class="menu-panel">
        <div class="menu-title">
            <span>📂</span>
            <span>Subscriber Options</span>
        </div>
        <?php if ($is_logged_in) : ?>
            <div class="menu-section">
                <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-explorer-dashboard'))); ?>" class="menu-btn">
                    📁 My Maps
                </a>
                <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-encounter-tables'))); ?>" class="menu-btn">
                    📖 Encounter Tables
                </a>
                <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-description-tables'))); ?>" class="menu-btn">
                    🏞️ Hex Descriptions
                </a>
                <?php if ($show_save_buttons) : ?>
                    <button type="button" class="menu-btn primary" id="saveMapBtn">
                        💾 Save
                    </button>
                    <button type="button" class="menu-btn" id="saveAsBtn">
                        Save As...
                    </button>
                <?php endif; ?>
            </div>
        <?php else : ?>
            <div class="menu-section">
                <p style="color: var(--text-secondary); text-align: center; margin-bottom: 1rem;">Log in to access subscriber features</p>
                <a href="<?php echo esc_url(wp_login_url(get_permalink())); ?>" class="menu-btn primary">
                    Log In
                </a>
            </div>
        <?php endif; ?>
    </div>
</div>

<!-- Oracle Tab (Slide-out Panel - Left Side) -->
<div class="oracle-tab" id="oracleTab">
    <div class="oracle-handle" onclick="toggleOracle()">
        🔮 Oracle
    </div>
    <div class="oracle-panel">
        <div class="oracle-title">
            <span>🔮</span>
            <span>Mythic Oracle</span>
        </div>

        <!-- Chaos Factor -->
        <div class="oracle-section">
            <div class="oracle-section-title">Chaos Factor</div>
            <div class="chaos-control">
                <button class="meaning-btn" onclick="adjustChaos(-1)" style="padding:0.4rem 0.6rem;min-width:32px;">−</button>
                <span class="chaos-value" id="chaosValue">5</span>
                <input type="range" class="chaos-slider" id="chaosSlider"
                       min="1" max="9" value="5" oninput="updateChaosDisplay()">
                <button class="meaning-btn" onclick="adjustChaos(1)" style="padding:0.4rem 0.6rem;min-width:32px;">+</button>
            </div>
            <div class="chaos-hint">Higher chaos = more likely "Yes" answers and random events</div>
        </div>

        <!-- Odds Selection -->
        <div class="oracle-section">
            <div class="oracle-section-title">Odds</div>
            <select class="odds-select" id="oddsSelect">
                <option value="0">Impossible</option>
                <option value="1">No Way</option>
                <option value="2">Very Unlikely</option>
                <option value="3">Unlikely</option>
                <option value="4" selected>50/50</option>
                <option value="5">Likely</option>
                <option value="6">Very Likely</option>
                <option value="7">Near Sure Thing</option>
                <option value="8">A Sure Thing</option>
            </select>
            <button class="oracle-ask-btn" onclick="askOracle()">
                🎲 Ask the Oracle
            </button>
        </div>

        <!-- Result Display -->
        <div class="oracle-result-box" id="oracleResultBox" style="display: none;">
            <div class="oracle-result-label">The Oracle Speaks</div>
            <div class="oracle-result-value" id="oracleResultValue">Yes</div>
            <div class="oracle-result-details" id="oracleResultDetails"></div>
            <div class="oracle-result-roll" id="oracleResultRoll"></div>
        </div>

        <!-- Random Event Box -->
        <div class="oracle-event-box" id="oracleEventBox" style="display: none;">
            <div class="oracle-event-label">⚡ Random Event!</div>
            <div class="oracle-event-text" id="oracleEventText"></div>
        </div>

        <!-- Meaning Tables -->
        <div class="oracle-section">
            <div class="oracle-section-title">Meaning Tables</div>
            <div class="meaning-grid">
                <button class="meaning-btn" onclick="rollMeaning('action')">Action</button>
                <button class="meaning-btn" onclick="rollMeaning('subject')">Subject</button>
                <button class="meaning-btn" onclick="rollMeaning('both')">Action + Subject</button>
                <button class="meaning-btn" onclick="rollMeaning('event')">Random Event</button>
            </div>
            <div class="meaning-result" id="meaningResult" style="display: none;">
                <div class="meaning-result-words" id="meaningResultWords"></div>
            </div>
        </div>

        <!-- History -->
        <div class="oracle-section">
            <div class="oracle-section-title">History</div>
            <div class="oracle-history" id="oracleHistory">
                <div class="empty-state">No questions yet</div>
            </div>
            <button class="clear-oracle-btn" onclick="clearOracleHistory()">Clear History</button>
        </div>
    </div>
</div>

<!-- Dice Roller Tab (Slide-out Panel) -->
<div class="dice-roller-tab" id="diceRollerTab">
    <div class="dice-roller-handle" onclick="toggleDiceRoller()">
        🎲 Dice
    </div>
    <div class="dice-roller-panel">
        <div class="dice-roller-title">
            <span>🎲</span>
            <span>Dice Roller</span>
        </div>

        <!-- Quick Roll Dice -->
        <div class="dice-section">
            <div class="dice-section-title">Quick Roll</div>
            <div class="dice-grid">
                <!-- d4: Tetrahedron (triangle) -->
                <button class="dice-btn dice-shape" onclick="rollDice(4)" title="d4 - Tetrahedron">
                    <svg class="dice-icon" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
                        <polygon points="20,4 36,34 4,34" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                        <text x="20" y="26" text-anchor="middle" fill="currentColor" font-size="11" font-weight="bold">4</text>
                    </svg>
                    <span class="dice-label">d4</span>
                </button>
                <!-- d6: Cube (hexahedron) -->
                <button class="dice-btn dice-shape" onclick="rollDice(6)" title="d6 - Cube">
                    <svg class="dice-icon" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
                        <polygon points="8,12 20,6 32,12 32,28 20,34 8,28" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                        <line x1="20" y1="6" x2="20" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="8" y1="12" x2="20" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="32" y1="12" x2="20" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <text x="20" y="30" text-anchor="middle" fill="currentColor" font-size="11" font-weight="bold">6</text>
                    </svg>
                    <span class="dice-label">d6</span>
                </button>
                <!-- d8: Octahedron (diamond) -->
                <button class="dice-btn dice-shape" onclick="rollDice(8)" title="d8 - Octahedron">
                    <svg class="dice-icon" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
                        <polygon points="20,2 36,20 20,38 4,20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                        <line x1="4" y1="20" x2="36" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <text x="20" y="24" text-anchor="middle" fill="currentColor" font-size="11" font-weight="bold">8</text>
                    </svg>
                    <span class="dice-label">d8</span>
                </button>
                <!-- d10: Pentagonal trapezohedron -->
                <button class="dice-btn dice-shape" onclick="rollDice(10)" title="d10 - Pentagonal Trapezohedron">
                    <svg class="dice-icon" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
                        <polygon points="20,2 34,14 30,34 10,34 6,14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                        <line x1="20" y1="2" x2="20" y2="18" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="6" y1="14" x2="20" y2="18" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="34" y1="14" x2="20" y2="18" stroke="currentColor" stroke-width="1.5"/>
                        <text x="20" y="30" text-anchor="middle" fill="currentColor" font-size="10" font-weight="bold">10</text>
                    </svg>
                    <span class="dice-label">d10</span>
                </button>
                <!-- d12: Dodecahedron (pentagon) -->
                <button class="dice-btn dice-shape" onclick="rollDice(12)" title="d12 - Dodecahedron">
                    <svg class="dice-icon" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
                        <polygon points="20,3 37,15 31,35 9,35 3,15" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                        <text x="20" y="24" text-anchor="middle" fill="currentColor" font-size="10" font-weight="bold">12</text>
                    </svg>
                    <span class="dice-label">d12</span>
                </button>
                <!-- d20: Icosahedron (triangle with facets) -->
                <button class="dice-btn dice-shape" onclick="rollDice(20)" title="d20 - Icosahedron">
                    <svg class="dice-icon" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
                        <polygon points="20,2 38,34 2,34" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                        <line x1="20" y1="2" x2="11" y2="34" stroke="currentColor" stroke-width="1"/>
                        <line x1="20" y1="2" x2="29" y2="34" stroke="currentColor" stroke-width="1"/>
                        <line x1="11" y1="34" x2="29" y2="34" stroke="currentColor" stroke-width="1"/>
                        <line x1="6.5" y1="18" x2="33.5" y2="18" stroke="currentColor" stroke-width="1"/>
                        <text x="20" y="30" text-anchor="middle" fill="currentColor" font-size="10" font-weight="bold">20</text>
                    </svg>
                    <span class="dice-label">d20</span>
                </button>
                <!-- d100: Percentile (two d10s) -->
                <button class="dice-btn dice-shape dice-d100" onclick="rollDice(100)" title="d100 - Percentile">
                    <svg class="dice-icon" viewBox="0 0 60 40" xmlns="http://www.w3.org/2000/svg">
                        <polygon points="15,2 27,12 24,32 6,32 3,12" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                        <polygon points="45,2 57,12 54,32 36,32 33,12" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                        <text x="15" y="24" text-anchor="middle" fill="currentColor" font-size="9" font-weight="bold">00</text>
                        <text x="45" y="24" text-anchor="middle" fill="currentColor" font-size="9" font-weight="bold">0</text>
                    </svg>
                    <span class="dice-label">d100</span>
                </button>
            </div>
        </div>

        <!-- Dice Pool -->
        <div class="dice-section">
            <div class="dice-section-title">Dice Pool</div>
            <div class="dice-pool-controls">
                <input type="number" id="dicePoolCount" class="dice-pool-input" value="1" min="1" max="99">
                <select id="dicePoolType" class="dice-pool-select">
                    <option value="4">d4</option>
                    <option value="6" selected>d6</option>
                    <option value="8">d8</option>
                    <option value="10">d10</option>
                    <option value="12">d12</option>
                    <option value="20">d20</option>
                    <option value="100">d100</option>
                </select>
                <button class="dice-btn" onclick="rollDicePool()" style="padding: 0.5rem;">Roll</button>
            </div>
        </div>

        <!-- Modifiers -->
        <div class="dice-section">
            <div class="dice-section-title">Modifier</div>
            <div class="modifier-controls">
                <button class="modifier-btn negative" onclick="applyModifier('subtract')">−</button>
                <input type="number" id="modifierValue" class="modifier-input" value="0" placeholder="Current: 0" onchange="onModifierInputChange()">
                <button class="modifier-btn positive" onclick="applyModifier('add')">+</button>
            </div>
        </div>

        <!-- Result Display -->
        <div class="dice-result-box" id="diceResultBox" style="display: none;">
            <div class="dice-result-label">Result</div>
            <div class="dice-result-value" id="diceResultValue">0</div>
            <div class="dice-result-details" id="diceResultDetails"></div>
        </div>

        <!-- Roll History -->
        <div class="dice-section">
            <div class="dice-section-title">History</div>
            <div class="dice-history" id="diceHistory">
                <div class="empty-state">No rolls yet</div>
            </div>
            <button class="clear-history-btn" onclick="clearDiceHistory()">Clear History</button>
        </div>
    </div>
</div>
