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
        <div class="menu-section">
            <?php if ($is_logged_in) : ?>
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
            <?php else : ?>
                <span class="menu-btn disabled">
                    📁 My Maps
                </span>
                <span class="menu-btn disabled">
                    📖 Encounter Tables
                </span>
                <span class="menu-btn disabled">
                    🏞️ Hex Descriptions
                </span>
                <?php if ($show_save_buttons) : ?>
                    <span class="menu-btn disabled">
                        💾 Save
                    </span>
                    <span class="menu-btn disabled">
                        Save As...
                    </span>
                <?php endif; ?>
                <a href="<?php echo esc_url(wp_login_url(get_permalink())); ?>" class="menu-btn primary">
                    Log In
                </a>
            <?php endif; ?>
        </div>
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
        <div class="oracle-attribution">Based on Mythic Game Master Emulator 2nd Edition by Tana Pigeon</div>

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

        <!-- Result Display (moved to top) -->
        <div class="dice-result-box" id="diceResultBox">
            <div class="dice-result-label">Result</div>
            <div class="dice-result-value" id="diceResultValue">0</div>
            <div class="dice-result-details" id="diceResultDetails"></div>
        </div>

        <!-- Quick Roll Dice -->
        <div class="dice-section">
            <div class="dice-section-title">Quick Roll</div>
            <div class="dice-grid">
                <!-- d4: Tetrahedron - triangular pyramid -->
                <button class="dice-btn dice-shape" onclick="rollDice(4)" title="d4 - Tetrahedron">
                    <svg class="dice-icon" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
                        <polygon points="20,2 38,36 2,36" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
                        <line x1="20" y1="2" x2="20" y2="26" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="20" y1="26" x2="2" y2="36" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="20" y1="26" x2="38" y2="36" stroke="currentColor" stroke-width="1.5"/>
                    </svg>
                    <span class="dice-label">d4</span>
                </button>
                <!-- d6: Cube - 3D cube view -->
                <button class="dice-btn dice-shape" onclick="rollDice(6)" title="d6 - Cube">
                    <svg class="dice-icon" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
                        <polygon points="6,14 20,22 20,38 6,30" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
                        <polygon points="20,22 34,14 34,30 20,38" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
                        <polygon points="6,14 20,6 34,14 20,22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
                    </svg>
                    <span class="dice-label">d6</span>
                </button>
                <!-- d8: Octahedron - diamond with center vertex -->
                <button class="dice-btn dice-shape" onclick="rollDice(8)" title="d8 - Octahedron">
                    <svg class="dice-icon" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
                        <polygon points="20,2 36,20 20,38 4,20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
                        <line x1="20" y1="20" x2="20" y2="2" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="20" y1="20" x2="36" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="20" y1="20" x2="20" y2="38" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="20" y1="20" x2="4" y2="20" stroke="currentColor" stroke-width="1.5"/>
                    </svg>
                    <span class="dice-label">d8</span>
                </button>
                <!-- d10: Pentagonal trapezohedron - kite with pointed top -->
                <button class="dice-btn dice-shape" onclick="rollDice(10)" title="d10 - Pentagonal Trapezohedron">
                    <svg class="dice-icon" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
                        <polygon points="20,2 35,16 28,38 12,38 5,16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
                        <line x1="20" y1="2" x2="20" y2="22" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="5" y1="16" x2="20" y2="22" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="35" y1="16" x2="20" y2="22" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="12" y1="38" x2="20" y2="22" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="28" y1="38" x2="20" y2="22" stroke="currentColor" stroke-width="1.5"/>
                    </svg>
                    <span class="dice-label">d10</span>
                </button>
                <!-- d12: Dodecahedron - pentagon with inner pentagon -->
                <button class="dice-btn dice-shape" onclick="rollDice(12)" title="d12 - Dodecahedron">
                    <svg class="dice-icon" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
                        <polygon points="20,2 38,14 32,36 8,36 2,14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
                        <polygon points="20,10 30,18 26,30 14,30 10,18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
                        <line x1="20" y1="2" x2="20" y2="10" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="38" y1="14" x2="30" y2="18" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="32" y1="36" x2="26" y2="30" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="8" y1="36" x2="14" y2="30" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="2" y1="14" x2="10" y2="18" stroke="currentColor" stroke-width="1.5"/>
                    </svg>
                    <span class="dice-label">d12</span>
                </button>
                <!-- d20: Icosahedron - triangular with multiple facets -->
                <button class="dice-btn dice-shape" onclick="rollDice(20)" title="d20 - Icosahedron">
                    <svg class="dice-icon" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
                        <polygon points="20,2 36,10 38,26 28,38 12,38 2,26 4,10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
                        <line x1="20" y1="2" x2="12" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="20" y1="2" x2="28" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="4" y1="10" x2="12" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="36" y1="10" x2="28" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="2" y1="26" x2="12" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="38" y1="26" x2="28" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="12" y1="38" x2="12" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="28" y1="38" x2="28" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="12" y1="20" x2="28" y2="20" stroke="currentColor" stroke-width="1.5"/>
                    </svg>
                    <span class="dice-label">d20</span>
                </button>
                <!-- d100: Percentile (two d10s) -->
                <button class="dice-btn dice-shape dice-d100" onclick="rollDice(100)" title="d100 - Percentile">
                    <svg class="dice-icon" viewBox="0 0 70 40" xmlns="http://www.w3.org/2000/svg">
                        <polygon points="17,2 30,14 24,38 10,38 4,14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
                        <line x1="17" y1="2" x2="17" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="4" y1="14" x2="17" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="30" y1="14" x2="17" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="10" y1="38" x2="17" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="24" y1="38" x2="17" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <polygon points="53,2 66,14 60,38 46,38 40,14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
                        <line x1="53" y1="2" x2="53" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="40" y1="14" x2="53" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="66" y1="14" x2="53" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="46" y1="38" x2="53" y2="20" stroke="currentColor" stroke-width="1.5"/>
                        <line x1="60" y1="38" x2="53" y2="20" stroke="currentColor" stroke-width="1.5"/>
                    </svg>
                    <span class="dice-label">d100</span>
                </button>
            </div>
        </div>

        <!-- Modifiers (moved above Dice Pool) -->
        <div class="dice-section">
            <div class="dice-section-title">Modifier</div>
            <div class="modifier-controls">
                <button class="modifier-btn negative" onclick="applyModifier('subtract')">−</button>
                <input type="number" id="modifierValue" class="modifier-input" value="0" placeholder="Current: 0" onchange="onModifierInputChange()">
                <button class="modifier-btn positive" onclick="applyModifier('add')">+</button>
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

<!-- Weather Tab (Slide-out Panel - Right Side, below Dice) -->
<div class="weather-tab" id="weatherTab">
    <div class="weather-handle" onclick="toggleWeather()">
        🌦️ Weather
    </div>
    <div class="weather-panel">
        <div class="weather-title">
            <span>🌦️</span>
            <span>Weather</span>
        </div>

        <!-- Season Selector -->
        <div class="weather-section">
            <div class="weather-section-title">Season</div>
            <div class="season-grid">
                <button class="season-btn active" data-season="spring" onclick="setSeason('spring')">
                    <span class="season-icon">🌱</span>
                    <span>Spring</span>
                </button>
                <button class="season-btn" data-season="summer" onclick="setSeason('summer')">
                    <span class="season-icon">☀️</span>
                    <span>Summer</span>
                </button>
                <button class="season-btn" data-season="fall" onclick="setSeason('fall')">
                    <span class="season-icon">🍂</span>
                    <span>Fall</span>
                </button>
                <button class="season-btn" data-season="winter" onclick="setSeason('winter')">
                    <span class="season-icon">❄️</span>
                    <span>Winter</span>
                </button>
            </div>
            <div class="current-season-display" id="currentSeasonDisplay">🌱 Spring</div>
        </div>

        <!-- Weather Roll Buttons -->
        <div class="weather-section">
            <div class="weather-section-title">Roll Weather</div>
            <button class="weather-roll-btn" onclick="rollCurrentHexWeather()">
                <span>🎲</span>
                <span>Current Hex Weather</span>
            </button>
            <button class="weather-roll-btn secondary" onclick="rollGenericWeatherButton()">
                <span>🌤️</span>
                <span>Generic Weather</span>
            </button>
        </div>

        <!-- Result Display -->
        <div class="weather-result-box" id="weatherResultBox" style="display: none;">
            <div class="weather-result-label">Current Weather</div>
            <div class="weather-result-value" id="weatherResultValue">Clear</div>
            <div class="weather-result-description" id="weatherResultDescription"></div>
            <div class="weather-result-details" id="weatherResultDetails"></div>
        </div>

        <!-- History -->
        <div class="weather-section">
            <div class="weather-section-title">History</div>
            <div class="weather-history" id="weatherHistory">
                <div class="empty-state">No weather rolled yet</div>
            </div>
            <button class="clear-weather-btn" onclick="clearWeatherHistory()">Clear History</button>
        </div>
    </div>
</div>
