<?php
/**
 * HexGrinder Main Application Template
 * 
 * @package HexGrinder
 */

if (!defined('ABSPATH')) {
    exit;
}

$is_logged_in = is_user_logged_in();
$user_id = get_current_user_id();
$user_name = $is_logged_in ? wp_get_current_user()->display_name : '';
$is_guest = isset($_GET['guest']) && $_GET['guest'] == '1';

// Check if loading a specific map
$load_map_id = isset($_GET['map_id']) ? intval($_GET['map_id']) : 0;
$use_template = isset($_GET['use_template']) ? intval($_GET['use_template']) : 0;
$can_edit = false;
$map_data = null;
$is_template_mode = false;

// Check if using a template
if ($use_template && $is_logged_in) {
    $template = HexGrinder_DB::get_map($use_template);
    if ($template && $template->is_template && HexGrinder_DB::user_can_view_map($user_id, $use_template)) {
        $map_data = $template;
        $is_template_mode = true;
        $can_edit = false; // Cannot edit template directly in explorer
    }
} elseif ($load_map_id && $is_logged_in) {
    $map = HexGrinder_DB::get_map($load_map_id);
    if ($map && HexGrinder_DB::user_can_view_map($user_id, $load_map_id)) {
        $map_data = $map;
        $can_edit = HexGrinder_DB::user_can_edit_map($user_id, $load_map_id);
    }
}
?>

<div id="hexgrinder-app" class="hexgrinder-container" data-map-id="<?php echo esc_attr($load_map_id); ?>" data-can-edit="<?php echo $can_edit ? '1' : '0'; ?>">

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
                    <button type="button" class="menu-btn primary" id="saveMapBtn">
                        💾 Save
                    </button>
                    <button type="button" class="menu-btn" id="saveAsBtn">
                        Save As...
                    </button>
                </div>
            <?php else : ?>
                <div class="menu-section">
                    <p style="color: var(--text-secondary); text-align: center; margin-bottom: 1rem;">Log in to save maps</p>
                    <a href="<?php echo esc_url(wp_login_url(get_permalink())); ?>" class="menu-btn primary">
                        Log In to Save
                    </a>
                </div>
            <?php endif; ?>
        </div>
    </div>

    <div class="container">
        <!-- Main Grid -->
        <div class="main-grid">
            <!-- Maps Area -->
            <div class="maps-column">
                <!-- Hex Map -->
                <div class="card">
                    <h2 class="card-title">
                        <span class="icon">🗺️</span>
                        Wilderness Map
                        <span class="biome-indicator" id="biomeIndicator" style="display:none; margin-left:0.5rem; font-size:0.8rem; font-weight:normal; color:var(--text-secondary); font-family:'Cormorant Garamond',serif;">— <span id="currentBiomeName">Standard</span></span>
                        <span class="tooltip">
                            <span class="info-icon">?</span>
                            <span class="tooltip-text">
                                <strong>Navigation</strong><br><br>
                                • Click unrevealed hexes to reveal terrain<br>
                                • Click revealed hexes to move through them<br>
                                • Click "Explore" button to roll encounter<br>
                                • Drag empty space to pan map<br>
                                • Hold Shift or use middle-click to drag over hexes<br>
                                • +/- to zoom
                            </span>
                        </span>
                        <button class="help-btn" onclick="openInstructionsModal()" title="Open Instructions">
                            <span class="help-icon">📖</span>
                            <span>Help</span>
                        </button>
                    </h2>
                    <div class="hex-map-wrapper" id="mapWrapper">
                        <!-- Setup Card Overlay -->
                        <div class="card setup-card-overlay" id="setupCard" <?php echo $map_data ? 'style="display:none;"' : ''; ?>>
                            <h2 class="card-title">
                                <span class="icon">⚙️</span>
                                New Expedition
                            </h2>
                            <div class="starting-terrain" style="margin-bottom:1rem;">
                                <label class="meaning-label" style="display:block; margin-bottom:0.5rem; font-size:0.85rem; color:var(--text-secondary);">Biome</label>
                                <select class="terrain-select" id="biomeSetSelector">
                                    <option value="standard">🌍 Standard</option>
                                    <option value="frozen_north">❄️ Frozen North</option>
                                    <option value="deep_dark">🕳️ Deep Dark</option>
                                </select>
                            </div>
                            <div class="starting-terrain">
                                <label class="meaning-label" style="display:block; margin-bottom:0.5rem; font-size:0.85rem; color:var(--text-secondary);">Starting Terrain</label>
                                <select class="terrain-select" id="startingTerrain">
                                    <option value="plains">🌾 Plains</option>
                                    <option value="forest">🌲 Forest</option>
                                    <option value="hills">⛰️ Hills</option>
                                    <option value="mountains">🏔️ Mountains</option>
                                    <option value="swamp">🌿 Swamp</option>
                                    <option value="desert">🏜️ Desert</option>
                                    <option value="water">🌊 Water</option>
                                    <option value="tundra">❄️ Tundra</option>
                                    <option value="jungle">🌴 Jungle</option>
                                    <option value="wasteland">💀 Wasteland</option>
                                </select>
                            </div>
                            <button class="action-btn" onclick="startExpedition()">Begin Expedition</button>
                        </div>
                        
                        <div class="hex-map" id="hexMap"></div>
                        <div class="map-controls">
                            <button class="map-btn" onclick="zoomMap(1.2)" title="Zoom In">+</button>
                            <button class="map-btn" onclick="zoomMap(0.8)" title="Zoom Out">−</button>
                            <button class="map-btn" onclick="centerMap()" title="Center">⌖</button>
                        </div>
                    </div>
                </div>

                <!-- Dungeon Map -->
                <div class="card" id="dungeonMapCard">
                    <h2 class="card-title">
                        <span class="icon">🏰</span>
                        Dungeon Map
                        <span class="tooltip">
                            <span class="info-icon">?</span>
                            <span class="tooltip-text">
                                <strong>Dungeon Exploration</strong><br><br>
                                • Dungeon discovered in current hex<br>
                                • Explore rooms to reveal the layout<br>
                                • Click rooms to explore them
                            </span>
                        </span>
                    </h2>
                    <div id="dungeonInfo" style="margin-bottom:1rem; padding:0.75rem; background:var(--bg-elevated); border-radius:4px; text-align:center;">
                        <div style="font-family:'Cinzel',serif; color:var(--accent-gold); margin-bottom:0.5rem;" id="dungeonName">Ancient Crypt</div>
                        <div style="font-size:0.85rem; color:var(--text-secondary);" id="dungeonCoords">Hex (0, 0)</div>
                    </div>
                    <div class="hex-map-wrapper" id="dungeonMapWrapper">
                        <div class="hex-map" id="dungeonMap"></div>
                    </div>
                </div>
            </div><!-- End maps-column -->

            <!-- Sidebar -->
            <div class="sidebar">
                <!-- Current Position -->
                <div class="card collapsible">
                    <h2 class="card-title" onclick="toggleCard(this)">
                        <span class="icon">📍</span>
                        Current Position
                        <span class="collapse-icon">▼</span>
                    </h2>
                    <div class="card-body">
                        <div class="current-hex-display" id="currentHexDisplay">
                            <div class="current-terrain-icon" id="currentTerrainIcon">⬡</div>
                            <div class="current-terrain-name" id="currentTerrainName">Unexplored</div>
                            <div class="current-coords" id="currentCoords">—</div>
                        </div>
                        <div class="stats-grid">
                            <div class="stat-item">
                                <div class="stat-value" id="hexesRevealed">0</div>
                                <div class="stat-label">Revealed</div>
                            </div>
                            <div class="stat-item">
                                <div class="stat-value" id="hexesExplored">0</div>
                                <div class="stat-label">Explored</div>
                            </div>
                        </div>
                        
                        <!-- Locations Section -->
                        <div id="locationsContainer" style="margin-top: 1rem; display: none;">
                            <h3 style="font-family: 'Cinzel', serif; font-size: 1rem; font-weight: 600; margin-bottom: 0.75rem; color: var(--accent-gold);">
                                📍 Locations
                            </h3>
                            <div id="locationsList" style="display: flex; flex-direction: column; gap: 0.5rem;">
                            </div>
                        </div>
                        
                        <!-- Notes Button -->
                        <button class="current-position-button" id="currentPositionNotesBtn" style="margin-top: 1rem; width: 100%;">
                            📝 View Notes
                        </button>
                    </div>
                </div>

                <!-- Tile Set Selector -->
                <div class="card collapsible collapsed">
                    <h2 class="card-title" onclick="toggleCard(this)">
                        <span class="icon">🎨</span>
                        Visual Theme
                        <span class="collapse-icon">▼</span>
                    </h2>
                    <div class="card-body">
                        <div class="starting-terrain">
                            <label class="meaning-label" style="display:block; margin-bottom:0.5rem; font-size:0.85rem; color:var(--text-secondary);">
                                Tile Set
                            </label>
                            <select class="terrain-select" id="tileSetSelector" onchange="switchTileSet(this.value)">
                                <option value="-1">Loading...</option>
                            </select>
                        </div>
                        <div style="margin-top:0.5rem; font-size:0.85rem; color:var(--text-muted); font-style:italic;">
                            Change the visual appearance of terrain tiles
                        </div>
                    </div>
                </div>

                <!-- Settings -->
                <div class="card collapsible collapsed">
                    <h2 class="card-title" onclick="toggleCard(this)">
                        <span class="icon">⚙️</span>
                        Settings
                        <span class="collapse-icon">▼</span>
                    </h2>
                    <div class="card-body">
                        <!-- Use Chaos Factor -->
                        <div class="setting-control">
                            <div class="setting-row">
                                <div class="setting-label-group">
                                    <span class="setting-label" id="chaosFactorLabel">Use Chaos Factor</span>
                                    <span class="tooltip info-icon">?
                                        <span class="tooltip-text">When enabled, the Oracle's Chaos Factor (1-9) is added as a bonus to encounter rolls. Higher chaos means encounters skew toward later entries in the encounter table, typically yielding more intense or unusual results.</span>
                                    </span>
                                </div>
                                <label class="toggle-switch">
                                    <input type="checkbox" id="useChaosFactorToggle" onchange="updateChaosFactorSetting()">
                                    <span class="toggle-slider"></span>
                                </label>
                            </div>
                        </div>

                        <!-- Adjacency Weight -->
                        <div class="adjacency-control" style="margin-top: 1rem;">
                            <div class="adjacency-label">
                                <span>Adjacency Weight</span>
                                <span class="adjacency-value" id="adjacencyValue">3x</span>
                            </div>
                            <input type="range" class="adjacency-slider" id="adjacencySlider" 
                                   min="1" max="6" value="3" oninput="updateAdjacencyDisplay()">
                            <div class="adjacency-hint">Higher = terrain more likely to match neighbors</div>
                        </div>
                        
                        <!-- Max Sea Cluster -->
                        <div class="adjacency-control" style="margin-top: 1rem;">
                            <div class="adjacency-label">
                                <span>Max Sea Tiles</span>
                                <span class="adjacency-value" id="maxSeaClusterValue">5</span>
                            </div>
                            <input type="range" class="adjacency-slider" id="maxSeaClusterSlider" 
                                   min="1" max="20" value="5" oninput="updateMaxSeaClusterDisplay()">
                            <div class="adjacency-hint">Lower = more land, Higher = more water</div>
                        </div>
                        
                        <!-- Dungeon Chance -->
                        <div class="adjacency-control" style="margin-top: 1rem;">
                            <div class="adjacency-label">
                                <span>Dungeon Chance</span>
                                <span class="adjacency-value" id="dungeonChanceValue">5%</span>
                            </div>
                            <input type="range" class="adjacency-slider" id="dungeonChanceSlider" 
                                   min="5" max="95" step="5" value="5" oninput="updateDungeonChanceDisplay()">
                            <div class="adjacency-hint">Chance a hex contains a dungeon when explored</div>
                        </div>
                    </div>
                </div>

                <!-- Terrain Legend -->
                <div class="card collapsible collapsed">
                    <h2 class="card-title" onclick="toggleCard(this)">
                        <span class="icon">🗺️</span>
                        Terrain Types
                        <span class="collapse-icon">▼</span>
                    </h2>
                    <div class="card-body">
                        <div class="terrain-legend">
                            <div class="legend-item" data-terrain="plains" onclick="toggleTerrain('plains')" title="Click to toggle Plains">
                                <span class="legend-icon">🌾</span> Plains
                                <span class="terrain-status">✓</span>
                            </div>
                            <div class="legend-item" data-terrain="forest" onclick="toggleTerrain('forest')" title="Click to toggle Forest">
                                <span class="legend-icon">🌲</span> Forest
                                <span class="terrain-status">✓</span>
                            </div>
                            <div class="legend-item" data-terrain="hills" onclick="toggleTerrain('hills')" title="Click to toggle Hills">
                                <span class="legend-icon">⛰️</span> Hills
                                <span class="terrain-status">✓</span>
                            </div>
                            <div class="legend-item" data-terrain="mountains" onclick="toggleTerrain('mountains')" title="Click to toggle Mountains">
                                <span class="legend-icon">🏔️</span> Mountains
                                <span class="terrain-status">✓</span>
                            </div>
                            <div class="legend-item" data-terrain="swamp" onclick="toggleTerrain('swamp')" title="Click to toggle Swamp">
                                <span class="legend-icon">🌿</span> Swamp
                                <span class="terrain-status">✓</span>
                            </div>
                            <div class="legend-item" data-terrain="desert" onclick="toggleTerrain('desert')" title="Click to toggle Desert">
                                <span class="legend-icon">🏜️</span> Desert
                                <span class="terrain-status">✓</span>
                            </div>
                            <div class="legend-item" data-terrain="water" onclick="toggleTerrain('water')" title="Click to toggle Water">
                                <span class="legend-icon">🌊</span> Water
                                <span class="terrain-status">✓</span>
                            </div>
                            <div class="legend-item" data-terrain="tundra" onclick="toggleTerrain('tundra')" title="Click to toggle Tundra">
                                <span class="legend-icon">❄️</span> Tundra
                                <span class="terrain-status">✓</span>
                            </div>
                            <div class="legend-item" data-terrain="jungle" onclick="toggleTerrain('jungle')" title="Click to toggle Jungle">
                                <span class="legend-icon">🌴</span> Jungle
                                <span class="terrain-status">✓</span>
                            </div>
                            <div class="legend-item" data-terrain="wasteland" onclick="toggleTerrain('wasteland')" title="Click to toggle Wasteland">
                                <span class="legend-icon">💀</span> Wasteland
                                <span class="terrain-status">✓</span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Travel Log -->
                <div class="card collapsible">
                    <h2 class="card-title" onclick="toggleCard(this)">
                        <span class="icon">📜</span>
                        Travel Log
                        <span class="collapse-icon">▼</span>
                    </h2>
                    <div class="card-body">
                        <div class="travel-log" id="travelLog">
                            <div class="empty-state">No journey recorded yet...</div>
                        </div>
                    </div>
                </div>

                <!-- Party Notes -->
                <div class="card collapsible">
                    <h2 class="card-title" onclick="toggleCard(this)">
                        <span class="icon">📝</span>
                        Party Notes
                        <span class="collapse-icon">▼</span>
                    </h2>
                    <div class="card-body">
                        <button class="action-btn secondary" onclick="openPartyNotesModal()">
                            📝 Open Party Notes
                        </button>
                    </div>
                </div>

                <!-- Save/Load -->
                <div class="card collapsible collapsed">
                    <h2 class="card-title" onclick="toggleCard(this)">
                        <span class="icon">💾</span>
                        Save & Load
                        <span class="collapse-icon">▼</span>
                    </h2>
                    <div class="card-body">
                        <?php if ($is_logged_in) : ?>
                            <button class="action-btn" id="cloudSaveBtn" onclick="HexGrinderAPI.saveMap()">
                                ☁️ Save to Cloud
                            </button>
                        <?php else : ?>
                            <p style="text-align:center; color:var(--text-muted); margin-bottom:1rem; font-size:0.9rem;">
                                <a href="<?php echo esc_url(wp_login_url(get_permalink())); ?>">Log in</a> to save maps to the cloud
                            </p>
                        <?php endif; ?>
                        <button class="action-btn secondary" onclick="saveMapState()">
                            📥 Download JSON
                        </button>
                        <label class="action-btn secondary" style="display:block; text-align:center; cursor:pointer;">
                            📤 Load JSON
                            <input type="file" accept=".json" onchange="loadMapState(event)" style="display:none;">
                        </label>
                        <button class="action-btn danger" onclick="resetMap()">
                            🔄 New Map
                        </button>
                    </div>
                </div>

            </div><!-- End sidebar -->
        </div><!-- End main-grid -->
    </div><!-- End container -->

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

    <!-- Modals -->
    
    <!-- Save Map Modal -->
    <div class="modal" id="saveMapModal">
        <div class="modal-content">
            <div class="modal-header">
                <h3 class="modal-title">💾 Save Map</h3>
                <button class="modal-close" onclick="closeSaveModal()">&times;</button>
            </div>
            <div class="modal-body">
                <div class="form-group">
                    <label for="mapNameInput">Map Name</label>
                    <input type="text" id="mapNameInput" class="form-input" placeholder="My Adventure Map" value="<?php echo $map_data ? esc_attr($map_data->map_name) : ''; ?>">
                </div>
                <div class="form-group">
                    <label>
                        <input type="checkbox" id="mapPublicCheckbox" <?php echo ($map_data && $map_data->is_public) ? 'checked' : ''; ?>>
                        Make this map public (others can view)
                    </label>
                </div>
            </div>
            <div class="modal-footer">
                <button class="action-btn secondary" onclick="closeSaveModal()">Cancel</button>
                <button class="action-btn" onclick="HexGrinderAPI.confirmSave()">Save Map</button>
            </div>
        </div>
    </div>

    <!-- Notes Modal -->
    <div class="modal" id="noteModal">
        <div class="modal-content">
            <div class="modal-header">
                <h3 class="modal-title" id="noteModalTitle">📝 Hex Notes</h3>
                <button class="modal-close" onclick="closeNoteModal()">&times;</button>
            </div>
            <div class="modal-body">
                <textarea id="noteTextarea" class="note-textarea" placeholder="Add your notes here..."></textarea>
            </div>
            <div class="modal-footer">
                <button class="action-btn danger" onclick="deleteNote()">Delete</button>
                <button class="action-btn secondary" onclick="closeNoteModal()">Cancel</button>
                <button class="action-btn" onclick="saveNote()">Save Note</button>
            </div>
        </div>
    </div>

    <!-- Party Notes Modal -->
    <div class="modal" id="partyNotesModal">
        <div class="modal-content modal-large">
            <div class="modal-header">
                <h3 class="modal-title">📝 Party Notes</h3>
                <button class="modal-close" onclick="closePartyNotesModal()">&times;</button>
            </div>
            <div class="modal-body">
                <textarea id="partyNotesTextarea" class="note-textarea large" placeholder="Party notes, campaign journal, NPCs met, quests tracked..."></textarea>
            </div>
            <div class="modal-footer">
                <button class="action-btn danger" onclick="deletePartyNotes()">Delete All</button>
                <button class="action-btn secondary" onclick="closePartyNotesModal()">Cancel</button>
                <button class="action-btn" onclick="savePartyNotes()">Save Notes</button>
            </div>
        </div>
    </div>

    <!-- Instructions Modal -->
    <div class="instructions-modal" id="instructionsModal">
        <div class="instructions-content">
            <div class="instructions-header">
                <h2 class="instructions-title">📖 How to Play</h2>
                <button class="instructions-close" onclick="closeInstructionsModal()">&times;</button>
            </div>
            <div id="instructionsBody">
                <p style="color: var(--text-muted); text-align: center;">Loading help content...</p>
            </div>
        </div>
    </div>

    <!-- Encounter Modal -->
    <div class="modal" id="encounterModal">
        <div class="modal-content encounter-modal-content">
            <div class="encounter-icon" id="encounterIcon">🌍</div>
            <h3 class="encounter-title" id="encounterTitle">Exploring...</h3>
            
            <!-- Hex Description (always shown) -->
            <div class="encounter-description" id="encounterRoll"></div>
            
            <!-- Encounter Result (hidden until revealed) -->
            <div class="encounter-result" id="encounterResult" style="display: none;">
                <div class="encounter-divider">— Encounter —</div>
                <p class="encounter-text" id="encounterText"></p>
            </div>
            
            <!-- Initial buttons: Reveal or Leave -->
            <div class="encounter-buttons" id="encounterButtons">
                <button class="action-btn" id="encounterRevealBtn" onclick="revealEncounter()">
                    🎲 Roll for Encounter
                </button>
                <button class="action-btn secondary" id="encounterLeaveBtn" onclick="leaveWithoutExploring()">
                    🚶 Leave Without Exploring
                </button>
            </div>
            
            <!-- Close button (shown after encounter is revealed) -->
            <button class="action-btn" id="encounterCloseBtn" onclick="closeEncounterModal()" style="display: none;">
                Continue
            </button>
        </div>
    </div>

    <!-- Dungeon Encounter Modal -->
    <div class="dungeon-encounter-modal" id="dungeonEncounterModal">
        <div class="dungeon-encounter-content">
            <div class="dungeon-encounter-header">
                <div class="dungeon-encounter-icon" id="dungeonEncounterIcon">⚔️</div>
                <h3 class="dungeon-encounter-title" id="dungeonEncounterTitle">Room Encounter</h3>
                <div class="dungeon-encounter-difficulty" id="dungeonEncounterDifficulty">Easy</div>
                <div class="dungeon-encounter-room" id="dungeonEncounterRoom">Room 1</div>
            </div>
            <p class="dungeon-encounter-description" id="dungeonEncounterDescription"></p>
            <div class="dungeon-encounter-text" id="dungeonEncounterText"></div>
            <button class="action-btn" onclick="closeDungeonEncounterModal()">Continue</button>
        </div>
    </div>

    <!-- Room Note Modal -->
    <div class="modal" id="roomNoteModal">
        <div class="modal-content" style="max-width: 500px;">
            <div class="modal-header">
                <h3 class="modal-title">📝 Room Notes</h3>
                <button class="modal-close" onclick="closeRoomNoteModal()">&times;</button>
            </div>
            <div class="modal-body">
                <div class="form-group">
                    <label>Room</label>
                    <div id="roomNoteModalCoords" style="font-weight: bold; color: var(--accent-gold, #c9a84c);"></div>
                </div>
                <div class="form-group">
                    <label for="roomNoteTextarea">Notes</label>
                    <textarea id="roomNoteTextarea"
                              class="form-input"
                              rows="8"
                              placeholder="Add your notes about this room..."></textarea>
                </div>
            </div>
            <div class="modal-footer">
                <button class="dashboard-btn" onclick="deleteRoomNote()">Delete Note</button>
                <button class="dashboard-btn" onclick="closeRoomNoteModal()">Cancel</button>
                <button class="dashboard-btn primary" onclick="saveRoomNote()">Save</button>
            </div>
        </div>
    </div>

</div><!-- End hexgrinder-app -->

<?php if ($map_data) : ?>
<script>
    // Pre-load map data
    (function() {
        console.log('===== PRELOAD SCRIPT EXECUTING =====');
        var mapData = <?php echo $map_data->map_data; ?>;
        console.log('Parsed JSON map_data:', mapData);
        // Add database-level fields to the map data
        mapData.is_template = <?php echo isset($map_data->is_template) ? ($map_data->is_template ? 'true' : 'false') : 'false'; ?>;
        mapData.map_type = <?php echo json_encode(isset($map_data->map_type) ? $map_data->map_type : 'explored'); ?>;
        mapData.biomeSet = <?php echo json_encode($map_data->biome_set); ?>;
        mapData.mapId = <?php echo intval($map_data->id); ?>;
        mapData.mapName = <?php echo json_encode($map_data->map_name); ?>;
        console.log('After adding DB fields, mapData:', mapData);
        console.log('Setting window.hexgrinderPreloadMap =', mapData);
        window.hexgrinderPreloadMap = mapData;
        console.log('Verification - window.hexgrinderPreloadMap:', window.hexgrinderPreloadMap);
    })();
</script>
<?php endif; ?>
