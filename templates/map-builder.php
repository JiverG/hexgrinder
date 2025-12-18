<?php
/**
 * HexGrinder Map Builder Template
 *
 * Allows users to create custom hex maps with a paint-style interface.
 *
 * @package HexGrinder
 */

if (!defined('ABSPATH')) {
    exit;
}

$is_logged_in = is_user_logged_in();
$user_id = get_current_user_id();
$user_name = $is_logged_in ? wp_get_current_user()->display_name : '';

// Check if editing an existing template
$template_id = isset($_GET['template_id']) ? intval($_GET['template_id']) : 0;
$template_data = null;

if ($template_id && $is_logged_in) {
    $map = HexGrinder_DB::get_map($template_id);
    if ($map && $map->is_template && HexGrinder_DB::user_can_edit_map($user_id, $template_id)) {
        $template_data = $map;
    }
}
?>

<div id="hexgrinder-builder" class="hexgrinder-builder-container" data-template-id="<?php echo esc_attr($template_id); ?>">

    <!-- Site Navigation -->
    <div class="hexgrinder-site-nav">
        <a href="<?php echo esc_url(home_url('/')); ?>" class="hexgrinder-nav-link">HOME</a>
        <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-explorer'))); ?>" class="hexgrinder-nav-link">HEX EXPLORER</a>
        <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-explorer-dashboard'))); ?>" class="hexgrinder-nav-link">MY MAPS</a>
        <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-encounter-tables'))); ?>" class="hexgrinder-nav-link">MY ENCOUNTERS</a>
        <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-description-tables'))); ?>" class="hexgrinder-nav-link">MY HEXES</a>
    </div>

    <!-- Account Bar -->
    <div class="hexgrinder-account-bar">
        <div class="account-left">
            <span class="app-title">🎨 Map Builder</span>
            <?php if ($template_data) : ?>
                <span class="template-name" id="currentTemplateName"><?php echo esc_html($template_data->map_name); ?></span>
            <?php endif; ?>
        </div>
        <div class="account-right">
            <?php if ($is_logged_in) : ?>
                <span class="user-greeting">Welcome, <?php echo esc_html($user_name); ?></span>
                <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-explorer-dashboard'))); ?>" class="account-btn">
                    📁 My Maps
                </a>
                <a href="<?php echo esc_url(wp_logout_url(get_permalink())); ?>" class="account-btn logout">
                    Logout
                </a>
            <?php else : ?>
                <span class="guest-notice">Log in to save templates</span>
                <a href="<?php echo esc_url(wp_login_url(get_permalink())); ?>" class="account-btn primary">
                    Log In
                </a>
                <?php if (get_option('users_can_register')) : ?>
                    <a href="<?php echo esc_url(wp_registration_url()); ?>" class="account-btn">
                        Register
                    </a>
                <?php endif; ?>
            <?php endif; ?>
        </div>
    </div>

    <div class="builder-container">
        <!-- Header -->
        <header class="builder-header">
            <h1>🎨 Map Builder</h1>
            <p class="subtitle">Create custom hex maps for exploration</p>
        </header>

        <div class="builder-layout">
            <!-- Sidebar with Tools -->
            <div class="builder-sidebar">
                <!-- Map Settings Card -->
                <div class="card">
                    <h2 class="card-title">
                        <span class="icon">⚙️</span>
                        Map Settings
                    </h2>
                    <div class="card-body">
                        <div class="form-group">
                            <label for="templateMapName">Map Name</label>
                            <input type="text"
                                   id="templateMapName"
                                   class="form-input"
                                   placeholder="My Custom Map"
                                   value="<?php echo $template_data ? esc_attr($template_data->map_name) : ''; ?>">
                        </div>

                        <div class="form-group">
                            <label for="templateBiomeSet">Biome</label>
                            <select id="templateBiomeSet" class="form-select">
                                <option value="standard">🌍 Standard</option>
                                <option value="frozen_north">❄️ Frozen North</option>
                            </select>
                        </div>

                        <div class="form-group">
                            <label for="templateGridSize">Grid Size</label>
                            <select id="templateGridSize" class="form-select">
                                <option value="20">Small (20x20)</option>
                                <option value="30" selected>Medium (30x30)</option>
                                <option value="50">Large (50x50)</option>
                                <option value="70">Huge (70x70)</option>
                            </select>
                        </div>
                    </div>
                </div>

                <!-- Tools Card -->
                <div class="card">
                    <h2 class="card-title">
                        <span class="icon">🛠️</span>
                        Tools
                    </h2>
                    <div class="card-body">
                        <div class="tool-buttons">
                            <button class="tool-btn active" data-tool="brush" title="Paint terrain on hexes">
                                🖌️ Brush
                            </button>
                            <button class="tool-btn" data-tool="fill" title="Fill connected hexes with terrain">
                                🪣 Fill
                            </button>
                            <button class="tool-btn" data-tool="eraser" title="Erase terrain from hexes">
                                ❌ Eraser
                            </button>
                            <button class="tool-btn" data-tool="eyedropper" title="Pick terrain from hex">
                                💧 Pick
                            </button>
                            <button class="tool-btn" data-tool="select" title="Select hex to edit details">
                                👆 Select
                            </button>
                        </div>
                        <div style="margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid var(--border-color, #2a3050); font-size: 0.75rem; color: var(--text-secondary, #a5a5a5);">
                            <p><strong>Tips:</strong></p>
                            <p>• Right-click + drag to pan</p>
                            <p>• Alt+click to set start</p>
                            <p>• Ctrl+click for hex details</p>
                        </div>
                    </div>
                </div>

                <!-- Terrain Palette Card -->
                <div class="card">
                    <h2 class="card-title">
                        <span class="icon">🎨</span>
                        Terrain Palette
                    </h2>
                    <div class="card-body">
                        <div class="terrain-palette">
                            <button class="terrain-btn active" data-terrain="plains" title="Plains - Grasslands and farmland">
                                🌾 Plains
                            </button>
                            <button class="terrain-btn" data-terrain="forest" title="Forest - Dense woodlands">
                                🌲 Forest
                            </button>
                            <button class="terrain-btn" data-terrain="hills" title="Hills - Rolling highlands">
                                ⛰️ Hills
                            </button>
                            <button class="terrain-btn" data-terrain="mountains" title="Mountains - Towering peaks">
                                🏔️ Mountains
                            </button>
                            <button class="terrain-btn" data-terrain="swamp" title="Swamp - Murky wetlands">
                                🌿 Swamp
                            </button>
                            <button class="terrain-btn" data-terrain="desert" title="Desert - Arid wastelands">
                                🏜️ Desert
                            </button>
                            <button class="terrain-btn" data-terrain="water" title="Water - Rivers and lakes">
                                🌊 Water
                            </button>
                            <button class="terrain-btn" data-terrain="tundra" title="Tundra - Frozen plains">
                                ❄️ Tundra
                            </button>
                            <button class="terrain-btn" data-terrain="jungle" title="Jungle - Tropical rainforest">
                                🌴 Jungle
                            </button>
                            <button class="terrain-btn" data-terrain="wasteland" title="Wasteland - Desolate ruins">
                                💀 Wasteland
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Stats Card -->
                <div class="card">
                    <h2 class="card-title">
                        <span class="icon">📊</span>
                        Map Stats
                    </h2>
                    <div class="card-body">
                        <div class="builder-stats">
                            <div class="stat-row">
                                <span class="stat-label">Hexes Painted:</span>
                                <span class="stat-value" id="hexesPainted">0</span>
                            </div>
                            <div class="stat-row">
                                <span class="stat-label">Starting Hex:</span>
                                <span class="stat-value" id="startingHexCoords">(0, 0)</span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Action Buttons -->
                <div class="builder-actions">
                    <button class="action-btn primary" id="saveTemplateBtn" onclick="saveTemplate()">
                        💾 Save Template
                    </button>
                    <button class="action-btn" onclick="clearBuilderMap()">
                        🗑️ Clear Map
                    </button>
                    <button class="action-btn" onclick="previewTemplate()">
                        👁️ Preview
                    </button>
                </div>
            </div>

            <!-- Main Canvas Area -->
            <div class="builder-canvas">
                <div class="card canvas-card">
                    <h2 class="card-title">
                        <span class="icon">🗺️</span>
                        Canvas
                        <div class="canvas-controls">
                            <button class="map-btn" onclick="zoomBuilderMap(1.2)" title="Zoom In">+</button>
                            <button class="map-btn" onclick="zoomBuilderMap(0.8)" title="Zoom Out">−</button>
                            <button class="map-btn" onclick="centerBuilderMap()" title="Center">⌖</button>
                        </div>
                    </h2>
                    <div class="builder-map-wrapper" id="builderMapWrapper">
                        <div class="builder-map" id="builderMap"></div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Save Template Modal -->
    <div class="modal" id="saveTemplateModal">
        <div class="modal-content">
            <div class="modal-header">
                <h3 class="modal-title">💾 Save Template</h3>
                <button class="modal-close" onclick="closeSaveTemplateModal()">&times;</button>
            </div>
            <div class="modal-body">
                <div class="form-group">
                    <label for="saveTemplateNameInput">Template Name</label>
                    <input type="text"
                           id="saveTemplateNameInput"
                           class="form-input"
                           placeholder="Enter template name...">
                </div>
                <div class="form-group">
                    <label class="checkbox-label">
                        <input type="checkbox" id="templatePublicCheckbox">
                        <span>Make this template public</span>
                    </label>
                </div>
            </div>
            <div class="modal-footer">
                <button class="dashboard-btn" onclick="closeSaveTemplateModal()">Cancel</button>
                <button class="dashboard-btn primary" onclick="confirmSaveTemplate()">Save</button>
            </div>
        </div>
    </div>

    <!-- Hex Details Modal -->
    <div class="modal" id="hexDetailsModal">
        <div class="modal-content">
            <div class="modal-header">
                <h3 class="modal-title">📝 Hex Details</h3>
                <button class="modal-close" onclick="closeHexDetailsModal()">&times;</button>
            </div>
            <div class="modal-body">
                <div class="form-group">
                    <label>Coordinates</label>
                    <div id="hexDetailsCoords" style="font-weight: bold; color: var(--accent-gold, #c9a84c);"></div>
                </div>

                <div class="form-group">
                    <label class="checkbox-label">
                        <input type="checkbox" id="hexHasDungeon">
                        <span>🏰 Has Dungeon</span>
                    </label>
                    <button class="dashboard-btn" id="editDungeonBtn" onclick="editDungeonFromDetails()" style="margin-left: 1rem; display: none;">
                        Edit Dungeon
                    </button>
                </div>

                <div class="form-group">
                    <label class="checkbox-label">
                        <input type="checkbox" id="hexHasSettlement">
                        <span>🏛️ Has Settlement</span>
                    </label>
                </div>

                <div class="form-group">
                    <label for="hexNoteInput">Notes</label>
                    <textarea id="hexNoteInput"
                              class="form-input"
                              rows="6"
                              placeholder="Add notes about this hex..."></textarea>
                </div>
            </div>
            <div class="modal-footer">
                <button class="dashboard-btn" onclick="closeHexDetailsModal()">Cancel</button>
                <button class="dashboard-btn primary" onclick="saveHexDetails()">Save</button>
            </div>
        </div>
    </div>

    <!-- Settlement Selection Modal -->
    <div class="modal" id="settlementSelectionModal">
        <div class="modal-content settlement-modal-content">
            <div class="modal-header">
                <h3 class="modal-title">🏛️ Select Settlement Type</h3>
                <button class="modal-close" onclick="closeSettlementSelectionModal()">&times;</button>
            </div>
            <div class="modal-body">
                <div class="form-group">
                    <label>Terrain Type</label>
                    <div id="settlementTerrainType" style="font-weight: bold; color: var(--accent-gold, #c9a84c);"></div>
                </div>
                <div class="form-group">
                    <label>Choose a settlement type:</label>
                    <div id="settlementTypeGrid" class="settlement-type-grid">
                        <!-- Settlement options will be populated here -->
                    </div>
                </div>
            </div>
            <div class="modal-footer">
                <button class="dashboard-btn" onclick="closeSettlementSelectionModal()">Cancel</button>
            </div>
        </div>
    </div>

    <!-- Dungeon Editor Modal -->
    <div class="modal" id="dungeonEditorModal">
        <div class="modal-content dungeon-editor-modal-content">
            <div class="modal-header">
                <h3 class="modal-title">🏰 Dungeon Editor</h3>
                <button class="modal-close" onclick="closeDungeonEditorModal()">&times;</button>
            </div>
            <div class="modal-body">
                <div class="dungeon-editor-info">
                    <div class="form-group">
                        <label for="dungeonEditorName">Dungeon Name</label>
                        <input type="text"
                               id="dungeonEditorName"
                               class="form-input"
                               placeholder="Enter dungeon name...">
                    </div>
                    <div class="dungeon-stats-row">
                        <div class="dungeon-stat">
                            <span class="stat-label">Rooms:</span>
                            <span class="stat-value" id="dungeonRoomCount">0</span>
                        </div>
                        <div class="dungeon-stat">
                            <span class="stat-label">Entrance:</span>
                            <span class="stat-value" id="dungeonEntranceRoom">Room 1</span>
                        </div>
                    </div>
                </div>

                <div class="dungeon-editor-controls">
                    <button class="dashboard-btn" onclick="regenerateDungeonLayout()">
                        🎲 Regenerate Layout
                    </button>
                    <button class="dashboard-btn" onclick="addDungeonRoom()">
                        ➕ Add Room
                    </button>
                    <button class="dashboard-btn" onclick="removeDungeonRoom()" id="removeRoomBtn" style="display: none;">
                        ➖ Remove Room
                    </button>
                </div>

                <div class="dungeon-editor-mode-buttons">
                    <button class="dungeon-mode-btn active" id="moveRoomsBtn" onclick="setDungeonEditorMode('move')">
                        ✋ Move Rooms
                    </button>
                    <button class="dungeon-mode-btn" id="connectRoomsBtn" onclick="setDungeonEditorMode('connect')">
                        🔗 Connect Rooms
                    </button>
                    <button class="dungeon-mode-btn" id="editRoomBtn" onclick="setDungeonEditorMode('edit')">
                        ✏️ Edit Room
                    </button>
                </div>

                <div class="dungeon-editor-map-wrapper">
                    <div class="dungeon-editor-zoom-controls">
                        <button class="dungeon-zoom-btn" onclick="zoomDungeonIn()" title="Zoom In">+</button>
                        <button class="dungeon-zoom-btn" onclick="zoomDungeonOut()" title="Zoom Out">−</button>
                    </div>
                    <div class="dungeon-editor-map" id="dungeonEditorMap">
                        <!-- Dungeon map will be rendered here -->
                    </div>
                </div>

                <div class="dungeon-editor-help">
                    <p><strong>Tips:</strong></p>
                    <p>• <strong>Move Rooms Mode:</strong> Click and drag rooms to reposition them</p>
                    <p>• <strong>Connect Rooms Mode:</strong> Click and drag between two rooms to add/remove corridors</p>
                    <p>• <strong>Edit Room Mode:</strong> Click a room to open room details</p>
                    <p>• Click a room to select it</p>
                    <p>• Ctrl+click room to toggle entrance</p>
                    <p>• Mouse wheel to zoom in/out (or use +/− buttons)</p>
                    <p>• Right-click + drag to pan the view</p>
                </div>
            </div>
            <div class="modal-footer">
                <button class="dashboard-btn" onclick="closeDungeonEditorModal()">Cancel</button>
                <button class="dashboard-btn primary" onclick="saveDungeonEditor()">Save Dungeon</button>
            </div>
        </div>
    </div>

    <!-- Room Detail Editor Modal (nested) -->
    <div class="modal" id="roomDetailModal">
        <div class="modal-content" style="max-width: 500px;">
            <div class="modal-header">
                <h3 class="modal-title">🚪 Room Details</h3>
                <button class="modal-close" onclick="closeRoomDetailModal()">&times;</button>
            </div>
            <div class="modal-body">
                <div class="form-group">
                    <label>Room Number</label>
                    <div id="roomDetailNumber" style="font-weight: bold; color: var(--accent-gold, #c9a84c);"></div>
                </div>

                <div class="form-group">
                    <label for="roomIconSelect">Room Icon</label>
                    <select id="roomIconSelect" class="form-select">
                        <option value="🚪">🚪 Door (Entrance)</option>
                        <option value="💀">💀 Crypt</option>
                        <option value="🕯️">🕯️ Shrine</option>
                        <option value="📦">📦 Storage</option>
                        <option value="🕸️">🕸️ Lair</option>
                        <option value="⚔️">⚔️ Armory</option>
                        <option value="🗝️">🗝️ Treasury</option>
                        <option value="📜">📜 Library</option>
                        <option value="🧪">🧪 Laboratory</option>
                        <option value="🪤">🪤 Trap</option>
                        <option value="👁️">👁️ Sanctum</option>
                        <option value="💎">💎 Treasure</option>
                        <option value="🦴">🦴 Bones</option>
                        <option value="👻">👻 Haunted</option>
                        <option value="🔥">🔥 Forge</option>
                        <option value="💧">💧 Pool</option>
                        <option value="⛓️">⛓️ Prison</option>
                        <option value="🪦">🪦 Tomb</option>
                        <option value="🗡️">🗡️ Arena</option>
                        <option value="❓">❓ Unknown</option>
                    </select>
                </div>

                <div class="form-group">
                    <label class="checkbox-label">
                        <input type="checkbox" id="roomIsEntranceCheck">
                        <span>Mark as Entrance Room</span>
                    </label>
                </div>

                <div class="form-group">
                    <label for="roomCustomDescription">Custom Description</label>
                    <textarea id="roomCustomDescription"
                              class="form-input"
                              rows="3"
                              placeholder="Leave empty for random description..."></textarea>
                    <small style="color: var(--text-secondary, #a5a5a5); font-size: 0.75rem;">
                        Custom descriptions override randomly generated ones in the explorer.
                    </small>
                </div>

                <div class="form-group">
                    <label for="roomCustomEncounter">Custom Encounter</label>
                    <textarea id="roomCustomEncounter"
                              class="form-input"
                              rows="3"
                              placeholder="Leave empty for random encounter..."></textarea>
                    <small style="color: var(--text-secondary, #a5a5a5); font-size: 0.75rem;">
                        Custom encounters override randomly generated ones in the explorer.
                    </small>
                </div>
            </div>
            <div class="modal-footer">
                <button class="dashboard-btn" onclick="closeRoomDetailModal()">Cancel</button>
                <button class="dashboard-btn primary" onclick="saveRoomDetails()">Save</button>
            </div>
        </div>
    </div>

</div>

<?php if ($template_data && $is_logged_in) : ?>
<script>
    // Preload template data
    window.hexgrinderPreloadTemplate = <?php echo wp_json_encode(json_decode($template_data->map_data)); ?>;
</script>
<?php endif; ?>
