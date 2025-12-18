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
                <button class="dice-btn" onclick="rollDice(4)">d4</button>
                <button class="dice-btn" onclick="rollDice(6)">d6</button>
                <button class="dice-btn" onclick="rollDice(8)">d8</button>
                <button class="dice-btn" onclick="rollDice(10)">d10</button>
                <button class="dice-btn" onclick="rollDice(12)">d12</button>
                <button class="dice-btn" onclick="rollDice(20)">d20</button>
                <button class="dice-btn" onclick="rollDice(100)" style="grid-column: span 3;">d100</button>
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
