<?php
/**
 * HexGrinder Hex Description Manager Template
 *
 * Displays and manages user's custom hex description tables.
 *
 * @package HexGrinder
 */

if (!defined('ABSPATH')) {
    exit;
}

$user_id = get_current_user_id();
$user = wp_get_current_user();
$app_url = get_permalink(get_page_by_path('hex-explorer'));
$dashboard_url = get_permalink(get_page_by_path('hex-explorer-dashboard'));

// Define terrain types
$terrains = array(
    'plains' => array('name' => 'Plains', 'icon' => '🌾'),
    'forest' => array('name' => 'Forest', 'icon' => '🌲'),
    'hills' => array('name' => 'Hills', 'icon' => '⛰️'),
    'mountains' => array('name' => 'Mountains', 'icon' => '🏔️'),
    'swamp' => array('name' => 'Swamp', 'icon' => '🐊'),
    'desert' => array('name' => 'Desert', 'icon' => '🏜️'),
    'water' => array('name' => 'Water', 'icon' => '🌊'),
    'tundra' => array('name' => 'Tundra', 'icon' => '❄️'),
    'jungle' => array('name' => 'Jungle', 'icon' => '🌴'),
    'wasteland' => array('name' => 'Wasteland', 'icon' => '☠️')
);

// Define biome sets
$biome_sets = array(
    'standard' => array('name' => 'Standard', 'icon' => '🌍'),
    'frozen_north' => array('name' => 'Frozen North', 'icon' => '❄️'),
    'deep_dark' => array('name' => 'Deep Dark', 'icon' => '🕳️')
);
?>

<div id="hexgrinder-hex-description-manager" class="hexgrinder-encounter-manager">

    <!-- Site Navigation -->
    <div class="hexgrinder-site-nav">
        <a href="<?php echo esc_url(home_url('/')); ?>" class="hexgrinder-nav-link">HOME</a>
        <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-explorer'))); ?>" class="hexgrinder-nav-link">HEX EXPLORER</a>
        <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-explorer-dashboard'))); ?>" class="hexgrinder-nav-link">MY MAPS</a>
        <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-encounter-tables'))); ?>" class="hexgrinder-nav-link">MY ENCOUNTERS</a>
        <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-description-tables'))); ?>" class="hexgrinder-nav-link">MY HEXES</a>
    </div>

    <!-- Header -->
    <div class="dashboard-header">
        <div class="dashboard-header-left">
            <h1>🏞️ Custom Hex Descriptions</h1>
            <p class="dashboard-subtitle">Create and manage your own terrain descriptions</p>
        </div>
        <div class="dashboard-header-right">
            <a href="<?php echo esc_url($dashboard_url); ?>" class="dashboard-btn secondary">
                My Maps
            </a>
            <button id="createTableBtn" class="dashboard-btn primary">
                ➕ Create New Table
            </button>
        </div>
    </div>

    <!-- Terrain Filter Tabs -->
    <div class="dashboard-tabs">
        <button class="tab-btn active" data-terrain="all">All Terrains</button>
        <?php foreach ($terrains as $terrain_key => $terrain_data) : ?>
            <button class="tab-btn" data-terrain="<?php echo esc_attr($terrain_key); ?>">
                <?php echo esc_html($terrain_data['icon'] . ' ' . $terrain_data['name']); ?>
            </button>
        <?php endforeach; ?>
    </div>

    <!-- Section Tabs -->
    <div class="section-tabs">
        <button class="section-tab active" data-section="my-tables">My Tables</button>
        <button class="section-tab" data-section="public-tables">Community Tables</button>
    </div>

    <!-- My Tables Section -->
    <div id="myTablesSection" class="tables-section active">
        <div class="tables-grid" id="myTablesGrid">
            <div class="loading-state">
                <div class="spinner"></div>
                <p>Loading your hex description tables...</p>
            </div>
        </div>
    </div>

    <!-- Public Tables Section -->
    <div id="publicTablesSection" class="tables-section" style="display: none;">
        <div class="tables-grid" id="publicTablesGrid">
            <div class="loading-state">
                <div class="spinner"></div>
                <p>Loading community hex description tables...</p>
            </div>
        </div>
    </div>

</div>

<!-- Hex Description Table Editor Modal -->
<div id="descriptionEditorModal" class="hex-modal" style="display: none;">
    <div class="hex-modal-overlay"></div>
    <div class="hex-modal-content large">
        <div class="hex-modal-header">
            <h2 id="editorModalTitle">Create Hex Description Table</h2>
            <button class="hex-modal-close">&times;</button>
        </div>

        <div class="hex-modal-body">
            <!-- Table Info Section -->
            <div class="editor-section">
                <h3>Table Information</h3>
                <div class="form-grid">
                    <div class="form-group">
                        <label for="tableName">Table Name *</label>
                        <input type="text" id="tableName" class="form-input" placeholder="e.g., Haunted Forest Descriptions" required>
                    </div>

                    <div class="form-group">
                        <label for="tableTerrain">Terrain Type *</label>
                        <select id="tableTerrain" class="form-select" required>
                            <option value="">Select terrain...</option>
                            <?php foreach ($terrains as $terrain_key => $terrain_data) : ?>
                                <option value="<?php echo esc_attr($terrain_key); ?>">
                                    <?php echo esc_html($terrain_data['icon'] . ' ' . $terrain_data['name']); ?>
                                </option>
                            <?php endforeach; ?>
                        </select>
                    </div>
                </div>

                <div class="form-group">
                    <label for="tableDescription">Description (Optional)</label>
                    <textarea id="tableDescription" class="form-textarea" rows="3" placeholder="Describe what makes this description table unique..."></textarea>
                </div>

                <div class="form-group checkbox-group">
                    <label>
                        <input type="checkbox" id="tableIsPublic">
                        <span>Make this table public (allow others to copy it)</span>
                    </label>
                </div>
            </div>

            <!-- Quick Actions -->
            <div class="editor-section">
                <h3>Quick Actions</h3>
                <div class="quick-actions">
                    <select id="biomeSetSelector" class="form-select" style="width: auto; display: inline-block; margin-right: 0.5rem;">
                        <?php foreach ($biome_sets as $biome_key => $biome_data) : ?>
                            <option value="<?php echo esc_attr($biome_key); ?>">
                                <?php echo esc_html($biome_data['icon'] . ' ' . $biome_data['name']); ?>
                            </option>
                        <?php endforeach; ?>
                    </select>
                    <button id="loadDefaultBtn" class="action-btn">
                        📋 Load from Default
                    </button>
                    <button id="importJsonBtn" class="action-btn">
                        📥 Import JSON
                    </button>
                    <button id="exportJsonBtn" class="action-btn">
                        📤 Export JSON
                    </button>
                </div>
            </div>

            <!-- Terrain Descriptions Section -->
            <div class="editor-section">
                <div class="encounters-header">
                    <h3>Terrain Descriptions <span id="terrainDescCount" class="count-badge">0</span></h3>
                    <button id="addTerrainDescBtn" class="action-btn primary">
                        ➕ Add Description
                    </button>
                </div>
                <p class="section-help">Main descriptions shown when exploring a hex of this terrain type.</p>
                <div id="terrainDescList" class="encounters-list">
                    <!-- Terrain descriptions will be inserted here dynamically -->
                </div>
            </div>

            <!-- Features Section -->
            <div class="editor-section">
                <div class="encounters-header">
                    <h3>Features <span id="featureCount" class="count-badge">0</span></h3>
                    <button id="addFeatureBtn" class="action-btn primary">
                        ➕ Add Feature
                    </button>
                </div>
                <p class="section-help">Optional features that may appear (40% chance). Things like landmarks, ruins, or notable locations.</p>
                <div id="featuresList" class="encounters-list">
                    <!-- Features will be inserted here dynamically -->
                </div>
            </div>

            <!-- Atmosphere Section -->
            <div class="editor-section">
                <div class="encounters-header">
                    <h3>Atmosphere <span id="atmosphereCount" class="count-badge">0</span></h3>
                    <button id="addAtmosphereBtn" class="action-btn primary">
                        ➕ Add Atmosphere
                    </button>
                </div>
                <p class="section-help">Optional atmospheric details (25% chance). Mood, weather, or sensory details.</p>
                <div id="atmosphereList" class="encounters-list">
                    <!-- Atmosphere entries will be inserted here dynamically -->
                </div>
            </div>
        </div>

        <div class="hex-modal-footer">
            <button id="deleteTableBtn" class="dashboard-btn danger" style="margin-right: auto; display: none;">
                🗑️ Delete Table
            </button>
            <button class="dashboard-btn secondary hex-modal-close">
                Cancel
            </button>
            <button id="saveTableBtn" class="dashboard-btn primary">
                💾 Save Table
            </button>
        </div>
    </div>
</div>

<!-- File input for JSON import (hidden) -->
<input type="file" id="jsonFileInput" accept=".json" style="display: none;">

<!-- Hidden data for JavaScript -->
<script type="text/javascript">
    window.hexDescriptionManagerData = {
        terrains: <?php echo json_encode($terrains); ?>,
        biomeSets: <?php echo json_encode($biome_sets); ?>,
        currentUserId: <?php echo $user_id; ?>
    };
</script>
