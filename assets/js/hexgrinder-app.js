/**
 * HexGrinder Main Application
 * WordPress Plugin Version
 */

console.log('HexGrinder: Script loading started');

// Path configuration for WordPress
(function() {
    'use strict';
    if (typeof hexgrinderData !== 'undefined') {
        window.HEXGRINDER_ENCOUNTERS_PATH = hexgrinderData.encountersPath;
        window.HEXGRINDER_TILESETS_PATH = hexgrinderData.tilesetsPath;
        window.HEXGRINDER_PLUGIN_URL = hexgrinderData.pluginUrl;
    } else {
        window.HEXGRINDER_ENCOUNTERS_PATH = 'encounters/';
        window.HEXGRINDER_TILESETS_PATH = 'tilesets/';
        window.HEXGRINDER_PLUGIN_URL = '';
    }
})();

// =====================
// CONFIGURATION
// =====================
// Flat-top hex orientation
const HEX_WIDTH = 92;
const HEX_HEIGHT = 80;
const HEX_HORIZ_SPACING = HEX_WIDTH * 0.75;  // Flat-top: columns overlap by 1/4 width
const HEX_VERT_SPACING = HEX_HEIGHT;          // Flat-top: rows spaced by full height

const TERRAIN_TYPES = {
    plains:    { name: 'Plains',    icon: '🌾', baseWeight: 20 },
    forest:    { name: 'Forest',    icon: '🌲', baseWeight: 18 },
    hills:     { name: 'Hills',     icon: '⛰️', baseWeight: 15 },
    mountains: { name: 'Mountains', icon: '🏔️', baseWeight: 8 },
    swamp:     { name: 'Swamp',     icon: '🌿', baseWeight: 8 },
    desert:    { name: 'Desert',    icon: '🏜️', baseWeight: 8 },
    water:     { name: 'Water',     icon: '🌊', baseWeight: 10 },
    tundra:    { name: 'Tundra',    icon: '❄️', baseWeight: 5 },
    jungle:    { name: 'Jungle',    icon: '🌴', baseWeight: 5 },
    wasteland: { name: 'Wasteland', icon: '💀', baseWeight: 3 }
};

// Terrain compatibility - which terrains naturally border each other
const TERRAIN_COMPATIBILITY = {
    plains:    { plains: 3, forest: 2, hills: 2, desert: 1, swamp: 1, water: 1 },
    forest:    { forest: 3, plains: 2, hills: 2, swamp: 2, jungle: 2, mountains: 1 },
    hills:     { hills: 3, mountains: 3, plains: 2, forest: 2, wasteland: 1 },
    mountains: { mountains: 3, hills: 3, tundra: 2, wasteland: 1 },
    swamp:     { swamp: 3, forest: 2, jungle: 2, plains: 1, water: 2 },
    desert:    { desert: 3, plains: 1, wasteland: 2, hills: 1 },
    water:     { water: 3, swamp: 2, plains: 1, forest: 1, jungle: 1 },
    tundra:    { tundra: 3, mountains: 2, wasteland: 1, water: 1 },
    jungle:    { jungle: 3, forest: 2, swamp: 2, water: 1 },
    wasteland: { wasteland: 3, desert: 2, mountains: 1, hills: 1, tundra: 1 }
};

// =====================
// TERRAIN TOGGLE SYSTEM
// =====================
// Set to track which terrains are disabled
const disabledTerrains = new Set();

function toggleTerrain(terrainType) {
    const legendItem = document.querySelector(`.legend-item[data-terrain="${terrainType}"]`);
    const statusIcon = legendItem.querySelector('.terrain-status');
    
    if (disabledTerrains.has(terrainType)) {
        // Re-enable the terrain
        disabledTerrains.delete(terrainType);
        legendItem.classList.remove('disabled');
        statusIcon.textContent = '✓';
    } else {
        // Check if this would disable all terrains
        const enabledCount = Object.keys(TERRAIN_TYPES).length - disabledTerrains.size;
        if (enabledCount <= 1) {
            alert('You must keep at least one terrain type enabled!');
            return;
        }
        
        // Disable the terrain
        disabledTerrains.add(terrainType);
        legendItem.classList.add('disabled');
        statusIcon.textContent = '✗';
    }
}

function isTerrainEnabled(terrainType) {
    return !disabledTerrains.has(terrainType);
}

// =====================
// TILE SET MANAGEMENT
// =====================
let currentTileSet = null;
let availableTileSets = [];
let tileSetEnabled = false; // Flag to track if tile sets are being used
// Note: Removed tileSetCache Map - now relying on browser's native image caching

async function loadAvailableTileSets() {
    // Define available tile sets
    // Add more tile sets here as you create them
    availableTileSets = [
        { name: 'Default (SVG)', path: null }, // SVG fallback option
        { name: 'Classic Fantasy', path: window.HEXGRINDER_TILESETS_PATH + 'default/tileset.json' },
        { name: 'Painterly', path: window.HEXGRINDER_TILESETS_PATH + 'painterly/tileset.json' }
    ];
    
    // Populate the tile set selector dropdown (only if it exists on this page)
    const selector = document.getElementById('tileSetSelector');
    if (selector) {
        selector.innerHTML = availableTileSets.map((ts, index) =>
            `<option value="${index}">${ts.name}</option>`
        ).join('');
    }
}

async function loadTileSet(tileSetPath) {
    // If path is null, disable tile sets and use SVG
    if (!tileSetPath) {
        tileSetEnabled = false;
        currentTileSet = null;
        console.log('Using default SVG rendering');
        return null;
    }

    try {
        const response = await fetch(tileSetPath);
        if (!response.ok) {
            throw new Error(`Failed to load tile set: ${tileSetPath}`);
        }

        const tileSet = await response.json();
        const basePath = tileSetPath.substring(0, tileSetPath.lastIndexOf('/'));

        // Store tile configuration with full paths (browser will cache images automatically)
        tileSet.tileConfig = {};
        for (const [terrain, config] of Object.entries(tileSet.tiles)) {
            tileSet.tileConfig[terrain] = {
                path: `${basePath}/${config.file}`,
                overlay: config.overlay || TERRAIN_TYPES[terrain]?.icon || '?'
            };
        }

        currentTileSet = tileSet;
        tileSetEnabled = true;

        console.log(`Tile set loaded: ${tileSet.name} (using browser image caching)`);
        return tileSet;
    } catch (error) {
        console.error('Error loading tile set:', error);
        tileSetEnabled = false;
        currentTileSet = null;
        alert(`Failed to load tile set. Falling back to default SVG rendering.`);
        return null;
    }
}

// Removed preloadImage function - no longer needed, browser handles caching

async function switchTileSet(index) {
    const tileSetInfo = availableTileSets[index];
    if (!tileSetInfo) return;

    await loadTileSet(tileSetInfo.path);

    // Clear the SVG template cache so new tileset images are used
    svgTemplateCache.clear();

    // Re-render the map with new tile set
    renderMap();
    
    // Save preference
    localStorage.setItem('preferredTileSet', index);
}

function getTileImagePath(terrain) {
    if (!tileSetEnabled || !currentTileSet || !currentTileSet.tileConfig || !currentTileSet.tileConfig[terrain]) {
        return null; // Fall back to SVG rendering
    }
    return currentTileSet.tileConfig[terrain].path;
}

function getTileOverlay(terrain) {
    if (tileSetEnabled && currentTileSet && currentTileSet.tileConfig && currentTileSet.tileConfig[terrain]) {
        return currentTileSet.tileConfig[terrain].overlay;
    }
    const terrainData = TERRAIN_TYPES[terrain];
    return terrainData ? terrainData.icon : '?';
}

// =====================
// ENCOUNTER GENERATION (SERVER-SIDE)
// =====================
// Memory optimization: Encounter tables are now generated server-side on demand
// This reduces client-side memory usage by ~40KB

console.log('HexGrinder: Core variables initialized');

// Get a random encounter from server (async)
// This replaces the old client-side encounter table loading
// Now supports biome-specific encounter tables and chaos factor bonus
async function getRandomEncounter(terrain) {
    try {
        // Build request parameters
        const params = {
            action: 'hexgrinder_generate_encounter',
            nonce: hexgrinderData.nonce,
            terrain: terrain,
            biome_set: currentBiomeSet || 'standard'
        };

        // Add chaos factor bonus if setting is enabled
        if (useChaosFactorForEncounters) {
            params.chaos_bonus = getChaosFactor();
        }

        const response = await fetch(hexgrinderData.ajaxUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams(params)
        });

        const data = await response.json();

        if (data.success && data.data.encounter) {
            return data.data.encounter;
        } else {
            return { type: 'none', text: 'No encounter - the area is quiet' };
        }
    } catch (error) {
        console.error('Error fetching encounter:', error);
        return { type: 'none', text: 'No encounter - the area is quiet' };
    }
}

// =====================
// HEX DESCRIPTIONS (SERVER-SIDE)
// =====================
// Memory optimization: Hex descriptions are now generated server-side on demand
// This reduces client-side memory usage by ~10-12KB

// Biome set definitions (kept for UI purposes)
const BIOME_SETS = {
    'standard': {
        name: 'Standard'
    },
    'frozen_north': {
        name: 'Frozen North'
    },
    'deep_dark': {
        name: 'Deep Dark'
    }
};

// Switch biome set (simplified - no longer loads data client-side)
async function switchBiomeSet(biomeSet) {
    currentBiomeSet = biomeSet;

    // Save preference to localStorage
    localStorage.setItem('preferredBiomeSet', biomeSet);

    // Update body class for biome-specific styling
    // Remove all existing biome classes
    document.body.classList.forEach(cls => {
        if (cls.startsWith('biome-')) {
            document.body.classList.remove(cls);
        }
    });
    // Add the new biome class
    document.body.classList.add(`biome-${biomeSet}`);

    // Re-render map to apply new colors
    if (expeditionStarted) {
        renderMap();
    }

    console.log('Switched to biome set:', BIOME_SETS[biomeSet]?.name || biomeSet);
}

// Generate a random hex description from server (async)
// This replaces the old client-side description table loading
async function generateHexDescription(terrain) {
    try {
        const response = await fetch(hexgrinderData.ajaxUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                action: 'hexgrinder_generate_hex_description',
                nonce: hexgrinderData.nonce,
                terrain: terrain,
                biome_set: currentBiomeSet || 'standard'
            })
        });

        const data = await response.json();

        if (data.success && data.data.description) {
            return data.data.description;
        } else {
            return 'You survey the surrounding terrain.';
        }
    } catch (error) {
        console.error('Error fetching hex description:', error);
        return 'You survey the surrounding terrain.';
    }
}

// Build tooltip text for a hex
function buildHexTooltip(hexData, q, r) {
    if (!hexData || !hexData.explored) {
        return hexData && hexData.revealed ? 'Click to explore this hex' : '';
    }
    
    const terrainData = TERRAIN_TYPES[hexData.terrain];
    let tooltip = terrainData ? terrainData.name : 'Unknown';
    tooltip += ' (' + q + ', ' + r + ')';
    
    if (hexData.description) {
        // Truncate long descriptions for tooltip
        let desc = hexData.description;
        if (desc.length > 120) {
            desc = desc.substring(0, 120) + '...';
        }
        tooltip += '\n' + desc;
    }
    
    if (hexData.hasSettlement) {
        tooltip += '\n\n🏘️ ' + (hexData.settlementType || 'Settlement');
    }
    
    // Check for dungeon in all storage formats: dungeon (template), hasDungeon (flag), dungeonId (database)
    if (hexData.dungeon || hexData.hasDungeon || hexData.dungeonId) {
        // Show dungeon name from template data, cached dungeon, or generic name
        let dungeonName = 'Dungeon';
        if (hexData.dungeon && hexData.dungeon.name) {
            dungeonName = hexData.dungeon.name;
        } else if (currentDungeon && currentDungeonHex &&
                   currentDungeonHex.q === hexData.q && currentDungeonHex.r === hexData.r) {
            dungeonName = currentDungeon.name;
        }
        tooltip += '\n\n🚪 ' + dungeonName;
    }
    
    return tooltip;
}
// Make globally accessible
window.buildHexTooltip = buildHexTooltip;

// Direction indices for hex sides (axial coordinates)
// With flipped y-axis: positive r goes up, negative r goes down
// Flat-top orientation: 0 = NE, 1 = N, 2 = NW, 3 = SW, 4 = S, 5 = SE
const HEX_DIRECTIONS = [
    { q: 1, r: 0 },   // 0: Northeast
    { q: 0, r: 1 },   // 1: North
    { q: -1, r: 1 },  // 2: Northwest
    { q: -1, r: 0 },  // 3: Southwest
    { q: 0, r: -1 },  // 4: South
    { q: 1, r: -1 }   // 5: Southeast
];

// =====================
// HEX CACHE (LRU)
// =====================
// Memory optimization: LRU cache for hex data
// Only keeps most recently accessed hexes in memory (default 200)
// Uses a single Map with access time stored as _accessTime property on cached items
class HexCache {
    constructor(maxSize = 200) {
        this.maxSize = maxSize;
        this.cache = new Map();
        this.accessCounter = 0;
    }

    get(key) {
        if (this.cache.has(key)) {
            const value = this.cache.get(key);
            // Update access time on the cached item itself
            value._accessTime = ++this.accessCounter;
            return value;
        }
        return null;
    }

    set(key, value) {
        // Store access time on the value itself
        value._accessTime = ++this.accessCounter;

        // If key exists, update it
        if (this.cache.has(key)) {
            this.cache.set(key, value);
            return;
        }

        // If cache is full, evict least recently used
        if (this.cache.size >= this.maxSize) {
            this.evictLRU();
        }

        // Add new entry
        this.cache.set(key, value);
    }

    has(key) {
        return this.cache.has(key);
    }

    delete(key) {
        this.cache.delete(key);
    }

    clear() {
        this.cache.clear();
        this.accessCounter = 0;
    }

    evictLRU() {
        // Find the least recently used item by checking _accessTime on each cached value
        let lruKey = null;
        let lruTime = Infinity;

        for (const [key, value] of this.cache) {
            const accessTime = value._accessTime || 0;
            if (accessTime < lruTime) {
                lruTime = accessTime;
                lruKey = key;
            }
        }

        if (lruKey !== null) {
            // Before evicting, save to database if dirty
            const hex = this.cache.get(lruKey);
            if (hex && hex._dirty && currentMapId) {
                this.saveHexToDatabase(lruKey, hex);
            }
            this.cache.delete(lruKey);
        }
    }

    async saveHexToDatabase(key, hex) {
        // Save hex to database via AJAX
        try {
            await fetch(hexgrinderData.ajaxUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: new URLSearchParams({
                    action: 'hexgrinder_save_hex',
                    nonce: hexgrinderData.nonce,
                    map_id: currentMapId,
                    hex_q: hex.q,
                    hex_r: hex.r,
                    hex_data: JSON.stringify(hex)
                })
            });
        } catch (error) {
            console.error('Failed to save evicted hex to database:', error);
        }
    }

    // Get all hexes as array (for saving)
    values() {
        return Array.from(this.cache.values());
    }

    // Get cache size
    size() {
        return this.cache.size;
    }

    // Iterate over cache (for renderMap compatibility)
    [Symbol.iterator]() {
        return this.cache[Symbol.iterator]();
    }
}

// =====================
// DUNGEON DATABASE FUNCTIONS
// =====================
// Memory optimization: Save dungeons to database and load on-demand

/**
 * Save dungeon to database and store only dungeonId in hex
 */
async function saveDungeonToDatabase(q, r, dungeonData) {
    // Check both local and window.currentMapId (window may be set by API before local is synced)
    const mapId = currentMapId || window.currentMapId;
    if (!mapId) {
        // Not an error - map hasn't been saved yet, dungeon stored in hex for later
        console.log('Dungeon not saved to DB yet - map not saved. Will save when map is saved.');
        return null;
    }

    try {
        const response = await fetch(hexgrinderData.ajaxUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                action: 'hexgrinder_save_dungeon',
                nonce: hexgrinderData.nonce,
                map_id: mapId,
                hex_q: q,
                hex_r: r,
                name: dungeonData.name,
                dungeon_data: JSON.stringify(dungeonData)
            })
        });

        const data = await response.json();

        if (data.success && data.data.dungeon_id) {
            const dungeonId = data.data.dungeon_id;

            // Store only dungeonId in hex (not full dungeon data)
            const key = hexKey(q, r);
            const hex = hexes.get(key);
            if (hex) {
                hex.dungeonId = dungeonId;
                hex.hasDungeon = true;
                // DO NOT store hex.dungeon to save memory
                delete hex.dungeon; // Remove if exists
                hex._dirty = true; // Mark for save

                hexes.set(key, hex);
            }

            console.log(`Dungeon saved to database with ID ${dungeonId} for hex (${q}, ${r})`);
            return dungeonId;
        } else {
            console.error('Failed to save dungeon:', data.data?.message);
            return null;
        }
    } catch (error) {
        console.error('Error saving dungeon to database:', error);
        return null;
    }
}

/**
 * Load dungeon from database by hex coordinates
 */
async function loadDungeonFromDatabase(q, r) {
    const mapId = currentMapId || window.currentMapId;
    if (!mapId) {
        console.warn('Cannot load dungeon: currentMapId not set');
        return null;
    }

    try {
        const response = await fetch(hexgrinderData.ajaxUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                action: 'hexgrinder_get_dungeon',
                nonce: hexgrinderData.nonce,
                map_id: mapId,
                hex_q: q,
                hex_r: r
            })
        });

        const data = await response.json();

        if (data.success && data.data.dungeon) {
            const dungeonData = JSON.parse(data.data.dungeon.data);
            dungeonData.id = data.data.dungeon.id;
            dungeonData.currentRoom = data.data.dungeon.currentRoom;
            dungeonData.hexQ = q;
            dungeonData.hexR = r;

            console.log(`Dungeon loaded from database: ${dungeonData.name}`);
            return dungeonData;
        } else {
            console.error('Failed to load dungeon:', data.data?.message);
            return null;
        }
    } catch (error) {
        console.error('Error loading dungeon from database:', error);
        return null;
    }
}

/**
 * Update dungeon state in database (for saving progress)
 */
async function updateDungeonInDatabase(dungeonData) {
    const mapId = currentMapId || window.currentMapId;
    if (!mapId || !dungeonData || dungeonData.hexQ === undefined || dungeonData.hexR === undefined) {
        console.warn('Cannot update dungeon: missing required data');
        return false;
    }

    try {
        const response = await fetch(hexgrinderData.ajaxUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                action: 'hexgrinder_save_dungeon',
                nonce: hexgrinderData.nonce,
                map_id: mapId,
                hex_q: dungeonData.hexQ,
                hex_r: dungeonData.hexR,
                name: dungeonData.name,
                dungeon_data: JSON.stringify(dungeonData),
                current_room: dungeonData.currentRoom
            })
        });

        const data = await response.json();

        if (data.success) {
            console.log(`Dungeon ${dungeonData.name} updated in database`);
            return true;
        } else {
            console.error('Failed to update dungeon:', data.data?.message);
            return false;
        }
    } catch (error) {
        console.error('Error updating dungeon in database:', error);
        return false;
    }
}

/**
 * Load dungeon from database and render it
 * Caches dungeon in currentDungeon variable while hex is active
 */
let currentDungeon = null; // Cache currently displayed dungeon
let currentDungeonHex = null; // Track which hex the dungeon belongs to

async function loadAndRenderDungeon(q, r) {
    // Check if we already have this dungeon loaded
    if (currentDungeon && currentDungeonHex &&
        currentDungeonHex.q === q && currentDungeonHex.r === r) {
        // Already loaded, just render it
        if (typeof renderDungeon === 'function') {
            renderDungeon(currentDungeon);
        } else if (typeof window.renderDungeon === 'function') {
            window.renderDungeon(currentDungeon);
        }
        return;
    }

    // Clear previous dungeon from memory
    if (currentDungeon) {
        // Save changes before clearing
        await updateDungeonInDatabase(currentDungeon);
        currentDungeon = null;
        currentDungeonHex = null;
    }

    // Check if hex has a template dungeon that hasn't been saved to database yet
    const hex = hexes.get(hexKey(q, r));
    let dungeonData = null;

    if (hex && hex.dungeon) {
        // Use template dungeon directly
        dungeonData = hex.dungeon;

        // Save template dungeon to database for persistence if not already saved
        if (!hex.dungeonId) {
            // Set hasDungeon flag BEFORE clearing hex.dungeon to avoid race condition
            hex.hasDungeon = true;
            const dungeonToSave = hex.dungeon;
            delete hex.dungeon;
            saveDungeonToDatabase(q, r, dungeonToSave).catch(err => {
                console.error('Failed to save template dungeon to database:', err);
            });
        }
    } else {
        // Load dungeon from database
        dungeonData = await loadDungeonFromDatabase(q, r);
    }

    if (dungeonData) {
        // Cache dungeon while it's being used
        currentDungeon = dungeonData;
        currentDungeonHex = { q, r };

        // Render dungeon
        if (typeof renderDungeon === 'function') {
            renderDungeon(currentDungeon);
        } else if (typeof window.renderDungeon === 'function') {
            window.renderDungeon(currentDungeon);
        }
    } else {
        // Failed to load, clear dungeon display
        if (typeof renderDungeon === 'function') {
            renderDungeon(null);
        } else if (typeof window.renderDungeon === 'function') {
            window.renderDungeon(null);
        }
    }
}

// =====================
// VIEWPORT-BASED HEX LOADING
// =====================
// Memory optimization: Load only hexes visible in viewport

// Calculate viewport bounds in hex coordinates
function getViewportHexBounds() {
    const wrapper = document.getElementById('mapWrapper');
    if (!wrapper) return null;

    const viewportWidth = wrapper.clientWidth;
    const viewportHeight = wrapper.clientHeight;

    // Account for current pan and zoom
    const minX = -mapPan.x / mapZoom;
    const maxX = (viewportWidth - mapPan.x) / mapZoom;
    const minY = -mapPan.y / mapZoom;
    const maxY = (viewportHeight - mapPan.y) / mapZoom;

    // Convert pixel bounds to hex coordinates (approximate)
    // Add buffer to load hexes slightly outside viewport
    const buffer = 5;
    const minQ = Math.floor(minX / HEX_HORIZ_SPACING) - buffer;
    const maxQ = Math.ceil(maxX / HEX_HORIZ_SPACING) + buffer;
    const minR = Math.floor(minY / HEX_VERT_SPACING) - buffer;
    const maxR = Math.ceil(maxY / HEX_VERT_SPACING) + buffer;

    return { minQ, maxQ, minR, maxR };
}

// Load hexes in viewport from database
async function loadHexesInViewport() {
    const mapId = currentMapId || window.currentMapId;
    if (!mapId) return;

    // Sync to local variable for consistency
    if (!currentMapId && window.currentMapId) {
        currentMapId = window.currentMapId;
    }

    const bounds = getViewportHexBounds();
    if (!bounds) return;

    try {
        const response = await fetch(hexgrinderData.ajaxUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                action: 'hexgrinder_get_hexes_in_range',
                nonce: hexgrinderData.nonce,
                map_id: mapId,
                min_q: bounds.minQ,
                max_q: bounds.maxQ,
                min_r: bounds.minR,
                max_r: bounds.maxR
            })
        });

        const data = await response.json();

        if (data.success && data.data.hexes) {
            // Add hexes to cache
            let dungeonsFound = 0;
            for (const hex of data.data.hexes) {
                const key = hexKey(hex.q, hex.r);
                // Don't overwrite if already in cache (may have newer data)
                if (!hexes.has(key)) {
                    hexes.set(key, hex);
                    if (hex.dungeonId || hex.hasDungeon) {
                        dungeonsFound++;
                        console.log(`Hex (${hex.q}, ${hex.r}) has dungeon: dungeonId=${hex.dungeonId}, hasDungeon=${hex.hasDungeon}`);
                    }
                }
            }
            console.log(`Loaded ${data.data.count} hexes from database for viewport (${dungeonsFound} with dungeons)`);
        }
    } catch (error) {
        console.error('Error loading hexes in viewport:', error);
    }
}

// Debounce helper
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Debounced viewport loader
const debouncedLoadViewport = debounce(async () => {
    await loadHexesInViewport();
    renderMap();
}, 500);

// =====================
// STATE
// =====================
// Hex states:
// - revealed: terrain has been determined (visible on map)
// - explored: PC has actually traveled to this hex
let hexes = new HexCache(200); // LRU cache with max 200 hexes in memory
let currentMapId = null; // Track current map ID for database operations
let currentPosition = null;
let travelLog = [];
let hexesRevealed = 0;
let hexesExplored = 0;
let mapZoom = 1;
let mapPan = { x: 0, y: 0 };
let isDragging = false;
let dragStart = { x: 0, y: 0 };
let expeditionStarted = false;
let currentNoteHex = null; // Track which hex note is being edited
let currentNoteLocation = null; // Track which location note is being edited (e.g., "settlement:Village")
let partyNotes = ''; // Store party notes
let pendingEncounter = null; // Store encounter data for modal reveal
let currentBiomeSet = 'standard'; // Current biome set for hex descriptions

// Expose state to window for API access
window.hexes = hexes;
window.currentPosition = currentPosition;
window.travelLog = travelLog;
window.hexesRevealed = hexesRevealed;
window.hexesExplored = hexesExplored;
window.mapZoom = mapZoom;
window.mapPan = mapPan;
window.expeditionStarted = expeditionStarted;
window.partyNotes = partyNotes;
window.currentBiomeSet = currentBiomeSet;
window.disabledTerrains = disabledTerrains;

// Sync state to window (call after state changes)
function syncStateToWindow() {
    window.hexes = hexes;
    window.currentMapId = currentMapId;
    window.currentPosition = currentPosition;
    window.travelLog = travelLog;
    window.hexesRevealed = hexesRevealed;
    window.hexesExplored = hexesExplored;
    window.mapZoom = mapZoom;
    window.mapPan = mapPan;
    window.expeditionStarted = expeditionStarted;
    window.partyNotes = partyNotes;
    window.currentBiomeSet = currentBiomeSet;
}

// Sync state from window (call after API loads map)
function syncStateFromWindow() {
    if (window.hexes) hexes = window.hexes;
    if (window.currentMapId !== undefined) currentMapId = window.currentMapId;
    if (window.currentPosition !== undefined) currentPosition = window.currentPosition;
    if (window.travelLog) travelLog = window.travelLog;
    if (window.hexesRevealed !== undefined) hexesRevealed = window.hexesRevealed;
    if (window.hexesExplored !== undefined) hexesExplored = window.hexesExplored;
    if (window.mapZoom !== undefined) mapZoom = window.mapZoom;
    if (window.mapPan) mapPan = window.mapPan;
    if (window.expeditionStarted !== undefined) expeditionStarted = window.expeditionStarted;
    if (window.partyNotes !== undefined) partyNotes = window.partyNotes;
    if (window.currentBiomeSet) currentBiomeSet = window.currentBiomeSet;
    console.log('HexGrinder: State synced from window, currentPosition:', currentPosition, 'currentMapId:', currentMapId);
}

// Expose sync function to window for API to call
window.syncStateFromWindow = syncStateFromWindow;

// =====================
// HEX MATH (Axial Coordinates)
// =====================
function hexKey(q, r) {
    return `${q},${r}`;
}

function parseHexKey(key) {
    const [q, r] = key.split(',').map(Number);
    return { q, r };
}

function getAdjacentHexes(q, r) {
    return HEX_DIRECTIONS.map(d => ({ q: q + d.q, r: r + d.r }));
}

function getNeighborInDirection(q, r, dirIndex) {
    const d = HEX_DIRECTIONS[dirIndex];
    return { q: q + d.q, r: r + d.r };
}

function getOppositeDirection(dirIndex) {
    return (dirIndex + 3) % 6;
}

function hexToPixel(q, r) {
    // Flat-top orientation
    const x = HEX_HORIZ_SPACING * q;
    const y = -HEX_VERT_SPACING * (r + q / 2);  // Negative so positive r goes up
    return { x, y };
}

// =====================
// SEA CLUSTER COUNTING
// =====================
function countConnectedWaterTiles(startQ, startR) {
    // BFS to count all connected water tiles
    const visited = new Set();
    const queue = [{ q: startQ, r: startR }];
    let count = 0;

    while (queue.length > 0) {
        const { q, r } = queue.shift();
        const key = hexKey(q, r);
        
        if (visited.has(key)) continue;
        visited.add(key);

        const hex = hexes.get(key);
        if (!hex || hex.terrain !== 'water') continue;

        count++;

        // Add adjacent hexes to queue
        const adjacent = getAdjacentHexes(q, r);
        for (const adj of adjacent) {
            const adjKey = hexKey(adj.q, adj.r);
            if (!visited.has(adjKey)) {
                queue.push(adj);
            }
        }
    }

    return count;
}

function wouldExceedMaxSeaCluster(q, r) {
    const maxSeaCluster = parseInt(document.getElementById('maxSeaClusterSlider').value);
    
    // Count how many water tiles are currently adjacent
    const adjacent = getAdjacentHexes(q, r);
    let maxAdjacentCluster = 0;

    for (const adj of adjacent) {
        const adjHex = hexes.get(hexKey(adj.q, adj.r));
        if (adjHex && adjHex.terrain === 'water') {
            const clusterSize = countConnectedWaterTiles(adj.q, adj.r);
            maxAdjacentCluster = Math.max(maxAdjacentCluster, clusterSize);
        }
    }

    // If adding water here would exceed the limit, don't allow it
    return (maxAdjacentCluster + 1) > maxSeaCluster;
}

// =====================
// TERRAIN GENERATION
// =====================
function generateTerrain(q, r) {
    const adjacentRevealed = [];
    const adjacent = getAdjacentHexes(q, r);
    
    // Check adjacent tiles for terrain
    for (let i = 0; i < 6; i++) {
        const adj = adjacent[i];
        const adjHex = hexes.get(hexKey(adj.q, adj.r));
        
        if (adjHex && adjHex.terrain) {
            adjacentRevealed.push(adjHex.terrain);
        }
    }

    const adjacencyMultiplier = parseInt(document.getElementById('adjacencySlider').value);
    
    // Build weighted pool
    const weights = {};
    
    // Start with base weights (only for enabled terrains)
    for (const [terrain, data] of Object.entries(TERRAIN_TYPES)) {
        // Skip disabled terrains entirely
        if (disabledTerrains.has(terrain)) {
            weights[terrain] = 0;
        } else {
            weights[terrain] = data.baseWeight;
        }
    }
    
    // Add adjacency influence (only for enabled terrains)
    if (adjacentRevealed.length > 0) {
        for (const adjTerrain of adjacentRevealed) {
            // Only boost if terrain is enabled
            if (!disabledTerrains.has(adjTerrain)) {
                weights[adjTerrain] += TERRAIN_TYPES[adjTerrain].baseWeight * adjacencyMultiplier;
            }
            
            const compatibility = TERRAIN_COMPATIBILITY[adjTerrain] || {};
            for (const [compatTerrain, bonus] of Object.entries(compatibility)) {
                // Only add compatibility bonus if terrain is enabled
                if (!disabledTerrains.has(compatTerrain)) {
                    weights[compatTerrain] += bonus * adjacencyMultiplier;
                }
            }
        }
    }

    // Check if water would exceed max sea cluster
    if (wouldExceedMaxSeaCluster(q, r)) {
        // Heavily reduce water weight to prevent exceeding the limit
        weights['water'] = 0;
    }

    // Roll weighted random
    const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0);
    let roll = Math.random() * totalWeight;
    
    for (const [terrain, weight] of Object.entries(weights)) {
        roll -= weight;
        if (roll <= 0) {
            return terrain;
        }
    }
    
    // Fallback: return first enabled terrain
    for (const terrain of Object.keys(TERRAIN_TYPES)) {
        if (!disabledTerrains.has(terrain)) {
            return terrain;
        }
    }
    return 'plains';
}

// =====================
// HEX RENDERING
// =====================

// Memory optimization: Cache SVG templates per terrain type
const svgTemplateCache = new Map();

function createHexSVG(terrain) {
    const cacheKey = terrain || 'unexplored';

    // Return cached template if available
    if (svgTemplateCache.has(cacheKey)) {
        return svgTemplateCache.get(cacheKey);
    }

    const imagePath = getTileImagePath(cacheKey);
    let svgTemplate;

    // Flat-top hex polygon points
    const hexPoints = '28.75,0 86.25,0 115,50 86.25,100 28.75,100 0,50';

    if (imagePath) {
        // Use image tile if available - use terrain-based clipPath ID instead of random
        const clipId = `hex-clip-${cacheKey}`;
        svgTemplate = `
            <svg viewBox="0 0 115 100" class="hex-svg">
                <defs>
                    <clipPath id="${clipId}">
                        <polygon points="${hexPoints}"/>
                    </clipPath>
                </defs>
                <image href="${imagePath}"
                       x="0" y="0"
                       width="115" height="100"
                       clip-path="url(#${clipId})"
                       preserveAspectRatio="xMidYMid slice"/>
                <polygon class="hex-border"
                         points="${hexPoints}"
                         fill="none"
                         stroke="rgba(255,255,255,0.2)"
                         stroke-width="1"/>
            </svg>
        `;
    } else {
        // Fall back to SVG color fills
        const fillClass = terrain ? `hex-fill-${terrain}` : 'hex-fill-unexplored';

        svgTemplate = `
            <svg viewBox="0 0 115 100">
                <polygon class="${fillClass}"
                         points="${hexPoints}"/>
            </svg>
        `;
    }

    // Cache the template
    svgTemplateCache.set(cacheKey, svgTemplate);
    return svgTemplate;
}

function createHexElement(q, r, terrain = null, isRevealed = false, isExplored = false) {
    const hex = document.createElement('div');
    hex.className = 'hex';
    hex.dataset.q = q;
    hex.dataset.r = r;
    
    const pos = hexToPixel(q, r);
    hex.style.left = `${pos.x}px`;
    hex.style.top = `${pos.y}px`;

    const terrainData = terrain ? TERRAIN_TYPES[terrain] : null;

    let exploreButton = '';
    if (isRevealed && !isExplored) {
        exploreButton = `<button class="hex-explore-btn">Explore</button>`;
    }

    // Add note icon
    const hexData = hexes.get(hexKey(q, r));
    // Check if note has custom content beyond the template
    const hasCustomNote = hexData && hexData.note && hexData.note.trim() !== '' && 
                          hexData.note.indexOf('--- Your Notes ---\n') < hexData.note.length - 19;
    const noteIconClass = hasCustomNote ? 'hex-note-icon has-note' : 'hex-note-icon';
    const noteIcon = `<div class="${noteIconClass}" title="${hasCustomNote ? 'View/Edit Note' : 'Add Note'}">📝</div>`;

    // Check if party is at this position (needed for enter button state)
    const isCurrentPosition = currentPosition && q === currentPosition.q && r === currentPosition.r;
    const partyNotHereClass = isCurrentPosition ? '' : ' party-not-here';

    // Add settlement button if settlement is present and hex is explored
    let settlementButton = '';
    if (hexData && hexData.hasSettlement && isExplored) {
        const settlementType = hexData.settlementType || 'Settlement';
        const settlementIconUrl = hexgrinderData.pluginUrl + 'assets/images/settlement-icon.svg';
        const title = isCurrentPosition ? `Enter ${settlementType}` : `${settlementType} (move party here to enter)`;
        settlementButton = `<button class="hex-settlement-btn${partyNotHereClass}" title="${title}">
            <img src="${settlementIconUrl}" alt="Settlement" class="settlement-btn-icon">
            <span class="settlement-btn-text">ENTER</span>
        </button>`;
    }

    // Add dungeon entrance button if dungeon exists and hex is explored
    // Check all dungeon storage formats: dungeon (template), hasDungeon (flag), dungeonId (database)
    let dungeonButton = '';
    if (hexData && (hexData.dungeon || hexData.hasDungeon || hexData.dungeonId) && isExplored) {
        const dungeonIconUrl = hexgrinderData.pluginUrl + 'assets/images/dungeon-icon-gate.svg';
        const title = isCurrentPosition ? 'Enter Dungeon' : 'Dungeon (move party here to enter)';
        dungeonButton = `<button class="hex-dungeon-btn${partyNotHereClass}" title="${title}">
            <img src="${dungeonIconUrl}" alt="Dungeon" class="dungeon-btn-icon">
            <span class="dungeon-btn-text">ENTER</span>
        </button>`;
    }
    const partyIcon = isCurrentPosition ? `<div class="hex-party-icon" title="Party Location - Click for party notes">📍</div>` : '';

    // Get terrain icon display (dungeon button provides visual cue for dungeons)
    const terrainIconDisplay = getTileOverlay(terrain);

    // Build tooltip for hex
    const hexTooltip = buildHexTooltip(hexData, q, r);

    hex.innerHTML = `
        ${createHexSVG(terrain)}
        ${noteIcon}
        ${settlementButton}
        ${dungeonButton}
        ${partyIcon}
        <div class="hex-content">
            <div class="hex-terrain-icon">${terrainIconDisplay}</div>
            <div class="hex-coord">${q},${r}</div>
        </div>
        ${exploreButton}
    `;

    // Set tooltip on hex element
    if (hexTooltip) {
        hex.title = hexTooltip;
    }

    if (!isRevealed) {
        hex.classList.add('unrevealed');
    } else if (!isExplored) {
        hex.classList.add('revealed-unexplored');
    }

    // Add active class if this is the current position
    if (isCurrentPosition) {
        hex.classList.add('active');
    }

    // Memory optimization: Event listeners are now handled via delegation in setupHexEventDelegation()
    // No individual event listeners are attached to hex elements

    return hex;
}

// =====================
// HEX EVENT DELEGATION
// =====================
// Memory optimization: Single delegated event handler instead of 9+ listeners per hex
let hexEventDelegationInitialized = false;
let partyIconDragStartTime = 0;

function setupHexEventDelegation() {
    if (hexEventDelegationInitialized) return;

    const mapEl = document.getElementById('hexMap');
    if (!mapEl) return;

    // Delegated click handler for all hex interactions
    mapEl.addEventListener('click', (e) => {
        const hexEl = e.target.closest('.hex');
        if (!hexEl) return;

        const q = parseInt(hexEl.dataset.q, 10);
        const r = parseInt(hexEl.dataset.r, 10);

        // Handle explore button click
        if (e.target.closest('.hex-explore-btn')) {
            e.stopPropagation();
            e.preventDefault();
            rollEncounter(q, r);
            return;
        }

        // Handle note icon click
        if (e.target.closest('.hex-note-icon')) {
            e.stopPropagation();
            e.preventDefault();
            openNoteModal(q, r);
            return;
        }

        // Handle settlement button click (only if party is here)
        const settlementBtn = e.target.closest('.hex-settlement-btn');
        if (settlementBtn) {
            e.stopPropagation();
            e.preventDefault();
            if (!settlementBtn.classList.contains('party-not-here')) {
                openSettlementModal(q, r);
            }
            return;
        }

        // Handle dungeon button click (only if party is here)
        const dungeonBtn = e.target.closest('.hex-dungeon-btn');
        if (dungeonBtn) {
            e.stopPropagation();
            e.preventDefault();
            if (!dungeonBtn.classList.contains('party-not-here')) {
                // Load and render the dungeon for this hex
                loadAndRenderDungeon(q, r);
                const dungeonCard = document.getElementById('dungeonMapCard');
                if (dungeonCard) {
                    dungeonCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }
            return;
        }

        // Handle party icon click (handled via mouseup for drag detection)
        if (e.target.closest('.hex-party-icon')) {
            return;
        }

        // Default: handle hex click
        handleHexClick(q, r);
    });

    // Delegated mousedown for party icon drag
    mapEl.addEventListener('mousedown', (e) => {
        const partyIconEl = e.target.closest('.hex-party-icon');
        if (!partyIconEl) return;

        e.stopPropagation();
        e.preventDefault();
        partyIconDragStartTime = Date.now();
        setPartyPinDragging(true);
        partyIconEl.style.cursor = 'grabbing';
        partyIconEl.style.opacity = '0.6';
    });

    // Delegated mouseup for party icon
    mapEl.addEventListener('mouseup', (e) => {
        const partyIconEl = e.target.closest('.hex-party-icon');
        if (!partyIconEl) return;

        const dragDuration = Date.now() - partyIconDragStartTime;

        // If it was a quick click (less than 200ms), open party notes
        if (dragDuration < 200) {
            e.stopPropagation();
            e.preventDefault();
            setPartyPinDragging(false);
            partyIconEl.style.opacity = '1';
            openPartyNotesModal();
        }

        partyIconEl.style.cursor = 'grab';
        partyIconEl.style.opacity = '1';
    });

    // Delegated touchstart for party icon
    mapEl.addEventListener('touchstart', (e) => {
        const partyIconEl = e.target.closest('.hex-party-icon');
        if (!partyIconEl) return;

        e.stopPropagation();
        partyIconDragStartTime = Date.now();
        setPartyPinDragging(true);
        partyIconEl.style.opacity = '0.6';
    }, { passive: true });

    // Delegated touchend for party icon
    mapEl.addEventListener('touchend', (e) => {
        const partyIconEl = e.target.closest('.hex-party-icon');
        if (!partyIconEl) return;

        const dragDuration = Date.now() - partyIconDragStartTime;

        if (dragDuration < 200) {
            e.stopPropagation();
            e.preventDefault();
            setPartyPinDragging(false);
            partyIconEl.style.opacity = '1';
            openPartyNotesModal();
        }

        partyIconEl.style.opacity = '1';
    });

    hexEventDelegationInitialized = true;
    console.log('HexGrinder: Hex event delegation initialized');
}

function renderMap() {
    const mapEl = document.getElementById('hexMap');
    mapEl.innerHTML = '';

    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;

    for (const [key, hex] of hexes) {
        const pos = hexToPixel(hex.q, hex.r);
        minX = Math.min(minX, pos.x);
        maxX = Math.max(maxX, pos.x + HEX_WIDTH);
        minY = Math.min(minY, pos.y);
        maxY = Math.max(maxY, pos.y + HEX_HEIGHT);
    }

    for (const [key, hex] of hexes) {
        const hexEl = createHexElement(
            hex.q, hex.r, hex.terrain, hex.revealed, hex.explored
        );
        
        if (currentPosition && hex.q === currentPosition.q && hex.r === currentPosition.r) {
            hexEl.classList.add('current-position');
        } else if (!hex.revealed && isAdjacentToCurrent(hex.q, hex.r)) {
            hexEl.classList.add('adjacent-unrevealed');
        } else if (hex.revealed && !hex.explored && isAdjacentToCurrent(hex.q, hex.r)) {
            hexEl.classList.add('adjacent-revealed');
        }
        
        mapEl.appendChild(hexEl);
    }

    // Calculate the actual viewport center based on wrapper dimensions
    const wrapper = document.getElementById('mapWrapper');
    const viewportCenterX = wrapper.clientWidth / 2;
    const viewportCenterY = wrapper.clientHeight / 2;
    
    // Calculate offset to center all hexes around the viewport center
    const offsetX = viewportCenterX - (minX + maxX) / 2;
    const offsetY = viewportCenterY - (minY + maxY) / 2;
    
    mapEl.style.transform = `translate(${mapPan.x + offsetX}px, ${mapPan.y + offsetY}px) scale(${mapZoom})`;
}

function isAdjacentToCurrent(q, r) {
    if (!currentPosition) return false;
    const adjacent = getAdjacentHexes(currentPosition.q, currentPosition.r);
    return adjacent.some(adj => adj.q === q && adj.r === r);
}

// =====================
// INTERACTION
// =====================
function handleHexClick(q, r) {
    if (!expeditionStarted) return;

    const key = hexKey(q, r);
    const hex = hexes.get(key);

    if (!hex) return;

    // Must be adjacent to current position
    if (!isAdjacentToCurrent(q, r)) {
        return;
    }

    // Case 1: Unrevealed hex - reveal it but don't move or explore
    if (!hex.revealed) {
        let terrain;

        // Check if this is a template hex with pre-defined terrain
        if (hex.fromTemplate && hex.terrain) {
            // Template hex - use pre-defined terrain
            console.log('Revealing template hex at', q, r, 'with terrain:', hex.terrain);
            terrain = hex.terrain;
        } else {
            // Normal hex - generate terrain procedurally
            console.log('Generating random terrain for hex at', q, r);
            terrain = generateTerrain(q, r);
            hex.terrain = terrain;
        }

        hex.revealed = true;
        hexesRevealed++;

        addToTravelLog(q, r, terrain, true);

        // Add adjacent unrevealed hexes
        const adjacent = getAdjacentHexes(q, r);
        for (const adj of adjacent) {
            const adjKey = hexKey(adj.q, adj.r);
            if (!hexes.has(adjKey)) {
                // Check if we're in template mode - look for pre-existing hex
                const existingTemplateHex = hexes.get(adjKey);
                if (!existingTemplateHex) {
                    // No template hex - create normal unrevealed hex
                    hexes.set(adjKey, { q: adj.q, r: adj.r, terrain: null, revealed: false, explored: false, note: '', hasSettlement: false });
                }
            }
        }
    }
    // Case 2: Revealed but unexplored non-water hex - move through without exploring
    else if (hex.revealed && !hex.explored && hex.terrain !== 'water') {
        // Move to the hex without marking it as explored (no encounter roll)
        currentPosition = { q, r };

        // Add adjacent unrevealed hexes
        const adjacent = getAdjacentHexes(q, r);
        for (const adj of adjacent) {
            const adjKey = hexKey(adj.q, adj.r);
            if (!hexes.has(adjKey)) {
                hexes.set(adjKey, { q: adj.q, r: adj.r, terrain: null, revealed: false, explored: false, note: '', hasSettlement: false });
            }
        }
    }
    // Case 3: Revealed water hex - cannot enter
    else if (hex.revealed && hex.terrain === 'water') {
        // Cannot move into water
    }
    // Case 3: Already explored non-water hex - just move there
    else if (hex.explored && hex.terrain !== 'water') {
        currentPosition = { q, r };
        // No log entry for revisiting
    }
    // Case 4: Water hex (revealed or explored) - can't enter without boat
    // Do nothing

    renderMap();
    updateCurrentDisplay();
    updateStats();

    // Render dungeon if current hex has one
    // Check all dungeon storage formats: dungeon (template), hasDungeon (flag), dungeonId (database)
    if (currentPosition) {
        const currentHex = hexes.get(hexKey(currentPosition.q, currentPosition.r));
        if (currentHex && (currentHex.dungeon || currentHex.hasDungeon || currentHex.dungeonId)) {
            // Lazy load dungeon from database (or use template dungeon directly)
            loadAndRenderDungeon(currentPosition.q, currentPosition.r);
        } else {
            renderDungeon(null);
        }
    }
}

// Memory optimization: Maximum travel log entries to prevent unbounded growth
const MAX_TRAVEL_LOG_ENTRIES = 100;

function addToTravelLog(q, r, terrain, isNewReveal) {
    const terrainData = TERRAIN_TYPES[terrain];
    travelLog.unshift({
        q, r, terrain, terrainData, isNewReveal
    });

    // Memory optimization: Limit travel log size to prevent unbounded growth
    if (travelLog.length > MAX_TRAVEL_LOG_ENTRIES) {
        travelLog.length = MAX_TRAVEL_LOG_ENTRIES;
    }

    renderTravelLog();
}

function renderTravelLog() {
    const logEl = document.getElementById('travelLog');
    if (travelLog.length === 0) {
        logEl.innerHTML = '<p class="empty-state">Begin your expedition to start logging...</p>';
        return;
    }
    
    logEl.innerHTML = travelLog.slice(0, 50).map((entry, i) => `
        <div class="log-entry">
            <span class="log-icon">${entry.terrainData.icon}</span>
            <span>${entry.terrainData.name}</span>
            <span class="log-coord">(${entry.q},${entry.r})</span>
            ${entry.isNewReveal ? '<span class="log-new">REVEALED</span>' : ''}
        </div>
    `).join('');
}

function updateCurrentDisplay() {
    if (!currentPosition) return;
    
    const hex = hexes.get(hexKey(currentPosition.q, currentPosition.r));
    if (!hex || !hex.terrain) return;
    
    const terrainData = TERRAIN_TYPES[hex.terrain];
    document.getElementById('currentTerrainIcon').textContent = terrainData.icon;
    document.getElementById('currentTerrainName').textContent = terrainData.name;
    document.getElementById('currentCoords').textContent = `(${currentPosition.q}, ${currentPosition.r})`;
    
    // Update locations list
    updateLocationsDisplay(hex);
}

function updateLocationsDisplay(hex) {
    const container = document.getElementById('locationsContainer');
    const locationsList = document.getElementById('locationsList');
    
    // Clear existing locations
    locationsList.innerHTML = '';
    
    // Check if hex has locations
    let hasLocations = false;
    
    // Check for dungeon in all storage formats: dungeon (template), hasDungeon (flag), dungeonId (database)
    if (hex.dungeon || hex.hasDungeon || hex.dungeonId) {
        hasLocations = true;
        const dungeonEl = document.createElement('div');
        dungeonEl.className = 'location-item';

        // Show dungeon name from template data, cached dungeon, or generic name
        let dungeonName = 'Dungeon';
        if (hex.dungeon && hex.dungeon.name) {
            dungeonName = hex.dungeon.name;
        } else if (currentDungeon && currentDungeonHex &&
                   currentDungeonHex.q === hex.q && currentDungeonHex.r === hex.r) {
            dungeonName = currentDungeon.name;
        }

        dungeonEl.textContent = `🏰 ${dungeonName}`;
        dungeonEl.style.cursor = 'pointer';
        dungeonEl.addEventListener('click', () => {
            openLocationNotes(currentPosition.q, currentPosition.r, `dungeon:${dungeonName}`);
        });
        locationsList.appendChild(dungeonEl);
    }
    
    // Check for settlement
    if (hex.hasSettlement) {
        hasLocations = true;
        const settlementEl = document.createElement('div');
        settlementEl.className = 'location-item';
        settlementEl.textContent = `${hex.settlementIcon} ${hex.settlementType}`;
        settlementEl.style.cursor = 'pointer';
        settlementEl.addEventListener('click', () => {
            openLocationNotes(currentPosition.q, currentPosition.r, `settlement:${hex.settlementType}`);
        });
        locationsList.appendChild(settlementEl);
    }
    
    // Check for other locations/POIs
    if (hex.locations && hex.locations.length > 0) {
        hasLocations = true;
        hex.locations.forEach(location => {
            const locEl = document.createElement('div');
            locEl.className = 'location-item';
            locEl.textContent = location;
            locEl.style.cursor = 'pointer';
            locEl.addEventListener('click', () => {
                openLocationNotes(currentPosition.q, currentPosition.r, `location:${location}`);
            });
            locationsList.appendChild(locEl);
        });
    }
    
    // Show/hide locations container
    container.style.display = hasLocations ? 'block' : 'none';
}

function openLocationNotes(q, r, locationType) {
    // Open the note modal and add location-specific notes section
    const key = hexKey(q, r);
    const hex = hexes.get(key);
    
    if (!hex) return;
    
    // Parse the location type
    const [type, name] = locationType.split(':');
    
    // Set current note hex
    currentNoteHex = { q, r };
    
    // Set the coordinate display
    const hexData = TERRAIN_TYPES[hex.terrain];
    document.getElementById('noteModalCoords').textContent = 
        `${hexData.name} (${q}, ${r}) - ${name}`;
    
    // Initialize location-specific note if it doesn't exist
    if (!hex.locationNotes) {
        hex.locationNotes = {};
    }
    if (!hex.locationNotes[locationType]) {
        hex.locationNotes[locationType] = '';
    }
    
    // Load location notes
    document.getElementById('noteTextarea').value = hex.locationNotes[locationType];
    
    // Store current location type for saving
    currentNoteLocation = locationType;
    
    // Show modal
    document.getElementById('noteModal').classList.add('active');
    document.getElementById('noteTextarea').focus();
}

function openCurrentPositionNotes() {
    if (!currentPosition) return;
    openNoteModal(currentPosition.q, currentPosition.r);
}

function updateStats() {
    const revealedEl = document.getElementById('hexesRevealed');
    const exploredEl = document.getElementById('hexesExplored');
    if (revealedEl) revealedEl.textContent = hexesRevealed;
    if (exploredEl) exploredEl.textContent = hexesExplored;
}

function updateAdjacencyDisplay() {
    const slider = document.getElementById('adjacencySlider');
    const valueDisplay = document.getElementById('adjacencyValue');
    if (slider && valueDisplay) {
        valueDisplay.textContent = `${slider.value}x`;
    }
}

function updateMaxSeaClusterDisplay() {
    const slider = document.getElementById('maxSeaClusterSlider');
    const valueDisplay = document.getElementById('maxSeaClusterValue');
    if (slider && valueDisplay) {
        valueDisplay.textContent = slider.value;
    }
}

function updateDungeonChanceDisplay() {
    const slider = document.getElementById('dungeonChanceSlider');
    const valueDisplay = document.getElementById('dungeonChanceValue');
    if (slider && valueDisplay) {
        valueDisplay.textContent = `${slider.value}%`;
    }
}

// =====================
// CHAOS FACTOR SETTINGS
// =====================
let useChaosFactorForEncounters = false;

function updateChaosFactorSetting() {
    const toggle = document.getElementById('useChaosFactorToggle');
    const label = document.getElementById('chaosFactorLabel');
    if (toggle) {
        useChaosFactorForEncounters = toggle.checked;
        if (label) {
            label.classList.toggle('active', toggle.checked);
        }
    }
}

function getChaosFactor() {
    const slider = document.getElementById('chaosSlider');
    if (slider) {
        return parseInt(slider.value) || 5;
    }
    return 5; // Default chaos factor
}

// =====================
// MAP CONTROLS
// =====================
function zoomMap(factor) {
    mapZoom = Math.max(0.3, Math.min(2, mapZoom * factor));
    renderMap();
}

function centerMap() {
    // Focus on the active hex by centering it in the map card viewport
    if (!currentPosition) {
        // If no active hex, center the map at origin
        mapPan = { x: 0, y: 0 };
        renderMap();
        return;
    }

    // Get the map wrapper to determine actual viewport dimensions
    const wrapper = document.getElementById('mapWrapper');
    const viewportWidth = wrapper.clientWidth;
    const viewportHeight = wrapper.clientHeight;

    // Calculate the actual center of the viewport
    const viewportCenterX = viewportWidth / 2;
    const viewportCenterY = viewportHeight / 2;

    // Get the pixel position of the current hex (top-left corner)
    const hexPos = hexToPixel(currentPosition.q, currentPosition.r);

    // Calculate the center of the hex
    const hexCenterX = hexPos.x + HEX_WIDTH / 2;
    const hexCenterY = hexPos.y + HEX_HEIGHT / 2;

    // Set mapPan to position the hex center at the viewport center
    // The renderMap function applies: translate(mapPan + autoOffset)
    // The autoOffset centers around (viewportCenterX, viewportCenterY)
    // So we want: mapPan = (viewportCenterX - hexCenterX, viewportCenterY - hexCenterY)
    mapPan.x = viewportCenterX - hexCenterX;
    mapPan.y = viewportCenterY - hexCenterY;

    renderMap();

    // Load hexes in new viewport after centering
    if (currentMapId) {
        debouncedLoadViewport();
    }
}

function setupMapDragging() {
    const wrapper = document.getElementById('mapWrapper');

    // Only setup dragging if the map wrapper exists (hex explorer page only)
    if (!wrapper) {
        return;
    }

    wrapper.addEventListener('mousedown', (e) => {
        // Allow dragging with right-click (button 2)
        if (e.button === 2) {
            e.preventDefault(); // Prevent context menu
            isDragging = true;
            dragStart = { x: e.clientX - mapPan.x, y: e.clientY - mapPan.y };
            wrapper.style.cursor = 'grabbing';
        }
    });

    document.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        e.preventDefault(); // Prevent text selection while dragging
        mapPan.x = e.clientX - dragStart.x;
        mapPan.y = e.clientY - dragStart.y;
        renderMap();
    });

    document.addEventListener('mouseup', () => {
        isDragging = false;
        document.getElementById('mapWrapper').style.cursor = 'grab';
        // Load hexes in new viewport after dragging stops
        if (currentMapId) {
            debouncedLoadViewport();
        }
    });

    // Prevent context menu on right-click
    wrapper.addEventListener('contextmenu', (e) => {
        e.preventDefault();
    });

    wrapper.addEventListener('touchstart', (e) => {
        // For touch, only prevent dragging if tapping directly on interactive elements
        const target = e.target;
        if (target.closest('.hex-note-icon') || target.closest('.hex-explore-btn') || 
            target.closest('.hex-settlement-btn') || target.closest('.party-pin')) {
            return;
        }
        isDragging = true;
        const touch = e.touches[0];
        dragStart = { x: touch.clientX - mapPan.x, y: touch.clientY - mapPan.y };
    });

    wrapper.addEventListener('touchmove', (e) => {
        if (!isDragging) return;
        e.preventDefault(); // Prevent page scroll
        const touch = e.touches[0];
        mapPan.x = touch.clientX - dragStart.x;
        mapPan.y = touch.clientY - dragStart.y;
        renderMap();
    });

    wrapper.addEventListener('touchend', () => {
        isDragging = false;
    });

    // Add mouse wheel zoom support
    wrapper.addEventListener('wheel', (e) => {
        // Prevent default scrolling behavior
        e.preventDefault();
        
        // Determine zoom direction based on wheel delta
        // deltaY < 0 means scroll up (zoom in)
        // deltaY > 0 means scroll down (zoom out)
        const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
        
        zoomMap(zoomFactor);
    }, { passive: false });
}

// =====================
// PARTY PIN DRAGGING
// =====================
let isDraggingPartyPin = false;
let dragGhost = null;

function createDragGhost() {
    const ghost = document.createElement('div');
    ghost.id = 'party-drag-ghost';
    ghost.innerHTML = '📍';
    ghost.style.cssText = `
        position: fixed;
        width: 60px;
        height: 60px;
        font-size: 2.5rem;
        display: flex;
        align-items: center;
        justify-content: center;
        pointer-events: none;
        z-index: 99999;
        opacity: 0.8;
        filter: drop-shadow(0 0 20px rgba(191, 92, 92, 0.9));
        transform: translate(-50%, -50%) scale(1.2);
        animation: party-drag-pulse 0.5s ease-in-out infinite;
    `;
    document.body.appendChild(ghost);
    return ghost;
}

function removeDragGhost() {
    if (dragGhost) {
        dragGhost.remove();
        dragGhost = null;
    }
}

function setupPartyPinDragging() {
    const mapEl = document.getElementById('hexMap');
    if (!mapEl) return;

    document.addEventListener('mousemove', (e) => {
        if (!isDraggingPartyPin) return;

        // Create ghost if it doesn't exist
        if (!dragGhost) {
            dragGhost = createDragGhost();
        }

        // Update ghost position to follow cursor
        dragGhost.style.left = e.clientX + 'px';
        dragGhost.style.top = e.clientY + 'px';
    });

    mapEl.addEventListener('mouseup', (e) => {
        if (!isDraggingPartyPin) return;
        isDraggingPartyPin = false;
        removeDragGhost();

        // Find which hex was clicked
        const hexElement = e.target.closest('.hex');
        if (hexElement) {
            const q = parseInt(hexElement.dataset.q);
            const r = parseInt(hexElement.dataset.r);
            const hexData = hexes.get(hexKey(q, r));

            // Only move to revealed hexes
            if (hexData && hexData.revealed) {
                // Update current position
                currentPosition = { q, r };

                // Auto-save if applicable
                if (typeof autoSaveMapState === 'function') {
                    autoSaveMapState();
                }

                renderMap();
                updateCurrentDisplay();
                console.log(`Party moved to hex (${q}, ${r})`);
            }
        }
    });

    // Touch support for dragging
    document.addEventListener('touchmove', (e) => {
        if (!isDraggingPartyPin) return;

        const touch = e.touches[0];

        // Create ghost if it doesn't exist
        if (!dragGhost) {
            dragGhost = createDragGhost();
        }

        // Update ghost position to follow touch
        dragGhost.style.left = touch.clientX + 'px';
        dragGhost.style.top = touch.clientY + 'px';
    });

    mapEl.addEventListener('touchend', (e) => {
        if (!isDraggingPartyPin) return;
        isDraggingPartyPin = false;
        removeDragGhost();

        const touch = e.changedTouches[0];
        const element = document.elementFromPoint(touch.clientX, touch.clientY);
        const hexElement = element?.closest('.hex');

        if (hexElement) {
            const q = parseInt(hexElement.dataset.q);
            const r = parseInt(hexElement.dataset.r);
            const hexData = hexes.get(hexKey(q, r));

            if (hexData && hexData.revealed) {
                currentPosition = { q, r };

                if (typeof autoSaveMapState === 'function') {
                    autoSaveMapState();
                }

                renderMap();
                updateCurrentDisplay();
                console.log(`Party moved to hex (${q}, ${r})`);
            }
        }
    });

    // Clean up ghost if mouse leaves window
    document.addEventListener('mouseleave', () => {
        if (isDraggingPartyPin) {
            isDraggingPartyPin = false;
            removeDragGhost();
        }
    });
}

// Update global isDraggingParty flag from party icon
function setPartyPinDragging(dragging) {
    isDraggingPartyPin = dragging;
}

// =====================
// EXPEDITION MANAGEMENT
// =====================
function startExpedition(templateData = null) {
    console.log('===== startExpedition called =====');
    console.log('templateData parameter:', templateData);
    console.log('templateData is null?', templateData === null);
    console.log('templateData is undefined?', templateData === undefined);
    if (templateData) {
        console.log('templateData.is_template:', templateData.is_template);
        console.log('Type of is_template:', typeof templateData.is_template);
        console.log('templateData.map_type:', templateData.map_type);
        console.log('All templateData keys:', Object.keys(templateData));
    }

    // Check if loading from a template
    if (templateData && templateData.is_template) {
        console.log('Template check PASSED - calling loadTemplateMap');
        loadTemplateMap(templateData);
        return;
    }

    console.log('Template check FAILED - proceeding with normal random generation');

    // Normal random generation mode
    const startingTerrain = document.getElementById('startingTerrain').value;
    const selectedBiome = document.getElementById('biomeSetSelector').value;
    const startWithSettlement = document.getElementById('startWithSettlement')?.checked || false;

    // Apply the selected biome
    switchBiomeSet(selectedBiome);

    // Update biome indicator in header
    const biomeIndicator = document.getElementById('biomeIndicator');
    const biomeName = document.getElementById('currentBiomeName');
    if (biomeIndicator && biomeName) {
        biomeName.textContent = BIOME_SETS[selectedBiome]?.name || selectedBiome;
        biomeIndicator.style.display = 'inline';
    }

    hexes.clear();
    travelLog = [];
    hexesRevealed = 1;
    hexesExplored = 1;
    mapPan = { x: 0, y: 0 };
    mapZoom = 1;
    expeditionStarted = true;

    // Generate description for starting hex
    const startDescription = generateHexDescription(startingTerrain);

    // Generate starting settlement if option is enabled
    let settlementData = null;
    if (startWithSettlement) {
        settlementData = generateStartingSettlement(startingTerrain);
    }

    // Create starting hex
    const startHex = {
        q: 0, r: 0,
        terrain: startingTerrain,
        revealed: true,
        explored: true,
        autoRevealed: false,
        description: startDescription,
        note: '--- Hex Description ---\n' + startDescription + '\n\n--- Your Notes ---\nExpedition starting point.\n' +
              (settlementData ? '\n--- Settlement: ' + settlementData.type + ' ---\n' + settlementData.pois.map(p => '• ' + p).join('\n') + '\n' : ''),
        hasSettlement: !!settlementData,
        settlementType: settlementData?.type || null,
        settlementIcon: settlementData?.icon || null
    };

    hexes.set(hexKey(0, 0), startHex);
    currentPosition = { q: 0, r: 0 };

    // Add surrounding unrevealed hexes
    const adjacent = getAdjacentHexes(0, 0);
    for (const adj of adjacent) {
        hexes.set(hexKey(adj.q, adj.r), { q: adj.q, r: adj.r, terrain: null, revealed: false, explored: false, note: '', hasSettlement: false });
    }

    addToTravelLog(0, 0, startingTerrain, false);

    document.getElementById('setupCard').style.display = 'none';
    renderMap();
    updateCurrentDisplay();
    updateStats();

    // Sync state to window for API access
    syncStateToWindow();
}

/**
 * Load a template map for exploration
 */
function loadTemplateMap(templateData) {
    console.log('loadTemplateMap called with data:', templateData);
    console.log('Template has hexes:', templateData.hexes ? 'YES' : 'NO');
    console.log('Hexes is array:', Array.isArray(templateData.hexes));
    if (templateData.hexes) {
        console.log('Hexes length:', templateData.hexes.length);
    }

    hexes.clear();
    travelLog = [];
    mapPan = { x: 0, y: 0 };
    mapZoom = 1;
    expeditionStarted = true;

    // Apply template biome
    const templateBiome = templateData.biomeSet || 'standard';
    switchBiomeSet(templateBiome);

    // Update biome indicator
    const biomeIndicator = document.getElementById('biomeIndicator');
    const biomeName = document.getElementById('currentBiomeName');
    if (biomeIndicator && biomeName) {
        biomeName.textContent = BIOME_SETS[templateBiome]?.name || templateBiome;
        biomeIndicator.style.display = 'inline';
    }

    // Load all template hexes (they start unrevealed)
    let revealedCount = 0;
    let exploredCount = 0;

    if (templateData.hexes && Array.isArray(templateData.hexes)) {
        console.log('Processing', templateData.hexes.length, 'hexes from template');
        for (const [key, hexData] of templateData.hexes) {
            if (hexData.terrain) {
                // Template hex - preserve all template data
                hexes.set(key, {
                    q: hexData.q,
                    r: hexData.r,
                    terrain: hexData.terrain,
                    revealed: false,  // Start unrevealed
                    explored: false,
                    fromTemplate: true,
                    // Preserve template dungeons, settlements, and notes
                    dungeon: hexData.dungeon || null,
                    hasSettlement: hexData.hasSettlement || false,
                    settlementType: hexData.settlementType || null,
                    settlementIcon: hexData.settlementIcon || null,
                    note: hexData.note || '',
                    // Preserve any other properties
                    description: hexData.description || ''
                });
            }
        }
        console.log('Loaded', hexes.size, 'template hexes into map');
    } else {
        console.error('Template hexes data is missing or invalid!');
    }

    // Set starting position from template metadata
    const startPos = templateData.currentPosition || templateData.templateMetadata?.startingPosition || { q: 0, r: 0 };
    currentPosition = { q: startPos.q, r: startPos.r };

    // Reveal and explore the starting hex
    const startHex = hexes.get(hexKey(currentPosition.q, currentPosition.r));
    if (startHex) {
        startHex.revealed = true;
        startHex.explored = true;
        revealedCount++;
        exploredCount++;

        // Generate description for starting hex (unless template has one)
        if (!startHex.description || startHex.description === '') {
            startHex.description = generateHexDescription(startHex.terrain);
        }

        // Build starting hex note (preserve template notes if they exist)
        let startNote = '';
        if (startHex.note && startHex.note.trim() !== '') {
            startNote = startHex.note + '\n\n';
        }
        startNote += '--- Hex Description ---\n' + startHex.description + '\n\n';

        // Add template settlement info if present
        if (startHex.hasSettlement) {
            startNote += '--- Settlement: ' + (startHex.settlementType || 'Settlement') + ' ---\n';
            startNote += 'Pre-placed settlement from map template.\n\n';
        }

        // Add template dungeon info if present
        if (startHex.dungeon) {
            startNote += '--- Dungeon ---\n' + startHex.dungeon.name + '\n';
            startNote += 'Pre-placed dungeon from map template.\n\n';
        }

        startNote += '--- Your Notes ---\nExpedition starting point.\n';
        startHex.note = startNote;

        // Don't reveal adjacent hexes - keep them dark for mystery
        // Users will reveal them by clicking on the starting hex's adjacent hexes

        // Add to travel log
        addToTravelLog(currentPosition.q, currentPosition.r, startHex.terrain, false);
    }

    hexesRevealed = revealedCount;
    hexesExplored = exploredCount;

    // Hide setup card
    document.getElementById('setupCard').style.display = 'none';

    // Render map
    renderMap();
    updateCurrentDisplay();
    updateStats();

    // Sync state to window
    syncStateToWindow();

    console.log('Template map loaded:', hexes.size, 'hexes,', revealedCount, 'revealed,', exploredCount, 'explored');
}

function clearExpedition() {
    if (!confirm('Reset the map and start a new expedition?')) return;
    
    hexes.clear();
    travelLog = [];
    hexesRevealed = 0;
    hexesExplored = 0;
    currentPosition = null;
    expeditionStarted = false;
    mapPan = { x: 0, y: 0 };
    mapZoom = 1;

    // Reset disabled terrains
    disabledTerrains.clear();
    document.querySelectorAll('.legend-item').forEach(item => {
        item.classList.remove('disabled');
        const statusIcon = item.querySelector('.terrain-status');
        if (statusIcon) statusIcon.textContent = '✓';
    });

    // Hide biome indicator
    const biomeIndicator = document.getElementById('biomeIndicator');
    if (biomeIndicator) {
        biomeIndicator.style.display = 'none';
    }
    
    // Reset biome to standard
    document.body.classList.forEach(cls => {
        if (cls.startsWith('biome-')) {
            document.body.classList.remove(cls);
        }
    });
    document.body.classList.add('biome-standard');

    document.getElementById('setupCard').style.display = 'block';
    document.getElementById('currentTerrainIcon').textContent = '⬡';
    document.getElementById('currentTerrainName').textContent = 'Unexplored';
    document.getElementById('currentCoords').textContent = '—';
    document.getElementById('hexMap').innerHTML = '';
    renderTravelLog();
    updateStats();
}

// =====================
// ENCOUNTER SYSTEM
// =====================

/**
 * Generate an appropriate starting settlement based on terrain type
 */
function generateStartingSettlement(terrain) {
    // Map terrain types to appropriate settlement types
    const terrainSettlements = {
        plains: ['farming village', 'farming village', 'roadside inn'],
        forest: ['lumber camp', 'lumber camp', 'woodcutter village'],
        hills: ['mining town', 'hill village', 'shepherd camp'],
        mountains: ['mining town', 'dwarven stronghold', 'mountain refuge'],
        swamp: ['stilt village', 'stilt village', 'hermit dwelling'],
        desert: ['oasis city', 'oasis city', 'caravan stop'],
        water: ['fishing village', 'fishing village', 'harbor town'],
        tundra: ['fur trapper outpost', 'fur trapper outpost', 'winter lodge'],
        jungle: ['temple city', 'jungle village', 'explorer camp'],
        wasteland: ['survivor encampment', 'survivor encampment', 'scavenger post']
    };

    // Settlement type definitions (same as in generateSettlementDetails but with more options)
    const settlementTypes = {
        'farming village': {
            icon: '🏘️',
            pois: [
                'Village green with weekly market',
                'Modest shrine to the harvest god',
                'Miller\'s windmill on the hill',
                'Village elder\'s longhouse',
                'Community well and gathering place',
                'Blacksmith\'s forge',
                'Local tavern'
            ]
        },
        'roadside inn': {
            icon: '🏨',
            pois: [
                'Large common room with roaring fireplace',
                'Stables for travelers\' mounts',
                'Private rooms upstairs',
                'Well-stocked cellar',
                'Kitchen serving hot meals'
            ]
        },
        'lumber camp': {
            icon: '🪓',
            pois: [
                'Sawmill by the river',
                'Foreman\'s lodge',
                'Workers\' bunkhouse',
                'Tool shed and supply depot',
                'Log yard and loading area'
            ]
        },
        'woodcutter village': {
            icon: '🏘️',
            pois: [
                'Central clearing with meeting hall',
                'Woodcarver\'s workshop',
                'Charcoal burner\'s hut',
                'Forest shrine',
                'Ranger\'s post'
            ]
        },
        'mining town': {
            icon: '⛏️',
            pois: [
                'Main mine entrance',
                'Company store and trade post',
                'Smelting works',
                'Miners\' tavern',
                'Superintendent\'s office'
            ]
        },
        'hill village': {
            icon: '🏘️',
            pois: [
                'Hilltop watchtower',
                'Terraced gardens',
                'Stone-built inn',
                'Craftsmen\'s quarter',
                'Village well and plaza'
            ]
        },
        'shepherd camp': {
            icon: '🐑',
            pois: [
                'Large sheep pens',
                'Wool shearing shed',
                'Shepherd\'s communal tent',
                'Trading post',
                'Grazing fields'
            ]
        },
        'dwarven stronghold': {
            icon: '🏰',
            pois: [
                'Great hall carved from stone',
                'Forge district with master smiths',
                'Deep mines extending far below',
                'Ancestral vault and treasury',
                'Gate house with stout defenses'
            ]
        },
        'mountain refuge': {
            icon: '🏔️',
            pois: [
                'Fortified mountain lodge',
                'Hot spring baths',
                'Provisions storage cave',
                'Lookout platform',
                'Mountain guide station'
            ]
        },
        'stilt village': {
            icon: '🏘️',
            pois: [
                'Central platform marketplace',
                'Fisherman\'s cooperative',
                'Elder\'s raised dwelling',
                'Reed boat docks',
                'Waterproof storage houses'
            ]
        },
        'hermit dwelling': {
            icon: '🏚️',
            pois: [
                'Wise hermit\'s hut',
                'Herb drying shed',
                'Meditation platform',
                'Small shrine',
                'Potion brewing corner'
            ]
        },
        'oasis city': {
            icon: '🏛️',
            pois: [
                'Grand bazaar with exotic goods',
                'Palace of the merchant prince',
                'Sacred spring and gardens',
                'Caravanserai for travelers',
                'Spice market and tea houses'
            ]
        },
        'caravan stop': {
            icon: '🐪',
            pois: [
                'Watering station',
                'Merchant tents',
                'Camel pens',
                'Trade goods depot',
                'Desert guide\'s tent'
            ]
        },
        'fishing village': {
            icon: '⚓',
            pois: [
                'Harbor with fishing boats',
                'Fish market and smokehouse',
                'Net mending area',
                'Lighthouse on the point',
                'Harbormaster\'s cottage'
            ]
        },
        'harbor town': {
            icon: '🚢',
            pois: [
                'Main dock and pier',
                'Shipwright\'s yard',
                'Sailor\'s tavern',
                'Merchant warehouses',
                'Harbor master\'s office'
            ]
        },
        'fur trapper outpost': {
            icon: '🏘️',
            pois: [
                'Trading post and supply cabin',
                'Fur drying racks',
                'Trappers\' common lodge',
                'Cold storage shed',
                'Guide and tracking station'
            ]
        },
        'winter lodge': {
            icon: '🏠',
            pois: [
                'Great hall with central hearth',
                'Warm sleeping quarters',
                'Storage cellars',
                'Sauna house',
                'Sled dog kennels'
            ]
        },
        'temple city': {
            icon: '🏛️',
            pois: [
                'Grand temple ziggurat',
                'Monastery gardens',
                'Sacred library',
                'Pilgrims\' hospice',
                'Ritual bath and meditation pools'
            ]
        },
        'jungle village': {
            icon: '🏘️',
            pois: [
                'Treetop platforms',
                'Shaman\'s hut',
                'Hunters\' gathering hall',
                'Medicinal plant garden',
                'River landing'
            ]
        },
        'explorer camp': {
            icon: '⛺',
            pois: [
                'Expedition headquarters tent',
                'Map and supplies room',
                'Native guides\' quarters',
                'Specimen collection area',
                'Signal fire platform'
            ]
        },
        'survivor encampment': {
            icon: '🏚️',
            pois: [
                'Makeshift palisade walls',
                'Central fire pit and meeting area',
                'Scavenging depot',
                'Improvised infirmary',
                'Watch tower from salvaged ruins'
            ]
        },
        'scavenger post': {
            icon: '🏚️',
            pois: [
                'Salvage sorting area',
                'Reinforced bunker',
                'Trade and barter tent',
                'Lookout platform',
                'Water purification station'
            ]
        }
    };

    // Pick a random settlement type appropriate for this terrain
    const possibleSettlements = terrainSettlements[terrain] || ['farming village'];
    const settlementKey = possibleSettlements[Math.floor(Math.random() * possibleSettlements.length)];
    const settlement = settlementTypes[settlementKey];

    if (!settlement) {
        // Fallback
        return {
            type: 'Settlement',
            icon: '🏘️',
            pois: ['Town square', 'Local tavern', 'General goods shop']
        };
    }

    // Randomly select 3-5 points of interest
    const numPOIs = 3 + Math.floor(Math.random() * 3);
    const shuffled = [...settlement.pois].sort(() => Math.random() - 0.5);
    const selectedPOIs = shuffled.slice(0, numPOIs);

    return {
        type: settlementKey.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
        icon: settlement.icon,
        pois: selectedPOIs
    };
}

function generateSettlementDetails(encounterText) {
    // Extract settlement type from the encounter text
    const settlementTypes = {
        'farming village': {
            icon: '🏘️',
            pois: [
                'Village green with weekly market',
                'Modest shrine to the harvest god',
                'Miller\'s windmill on the hill',
                'Village elder\'s longhouse',
                'Community well and gathering place'
            ]
        },
        'lumber camp': {
            icon: '🪓',
            pois: [
                'Sawmill by the river',
                'Foreman\'s lodge',
                'Workers\' bunkhouse',
                'Tool shed and supply depot',
                'Log yard and loading area'
            ]
        },
        'mining town': {
            icon: '⛏️',
            pois: [
                'Main mine entrance',
                'Company store and trade post',
                'Smelting works',
                'Miners\' tavern',
                'Superintendent\'s office'
            ]
        },
        'dwarven stronghold': {
            icon: '🏰',
            pois: [
                'Great hall carved from stone',
                'Forge district with master smiths',
                'Deep mines extending far below',
                'Ancestral vault and treasury',
                'Gate house with stout defenses'
            ]
        },
        'stilt village': {
            icon: '🏘️',
            pois: [
                'Central platform marketplace',
                'Fisherman\'s cooperative',
                'Elder\'s raised dwelling',
                'Reed boat docks',
                'Waterproof storage houses'
            ]
        },
        'oasis city': {
            icon: '🏛️',
            pois: [
                'Grand bazaar with exotic goods',
                'Palace of the merchant prince',
                'Sacred spring and gardens',
                'Caravanserai for travelers',
                'Spice market and tea houses'
            ]
        },
        'fishing village': {
            icon: '⚓',
            pois: [
                'Harbor with fishing boats',
                'Fish market and smokehouse',
                'Net mending area',
                'Lighthouse on the point',
                'Harbormaster\'s cottage'
            ]
        },
        'fur trapper outpost': {
            icon: '🏘️',
            pois: [
                'Trading post and supply cabin',
                'Fur drying racks',
                'Trappers\' common lodge',
                'Cold storage shed',
                'Guide and tracking station'
            ]
        },
        'temple city': {
            icon: '🏛️',
            pois: [
                'Grand temple ziggurat',
                'Monastery gardens',
                'Sacred library',
                'Pilgrims\' hospice',
                'Ritual bath and meditation pools'
            ]
        },
        'survivor encampment': {
            icon: '🏚️',
            pois: [
                'Makeshift palisade walls',
                'Central fire pit and meeting area',
                'Scavenging depot',
                'Improvised infirmary',
                'Watch tower from salvaged ruins'
            ]
        }
    };

    // Try to match settlement type from encounter text
    for (const [key, data] of Object.entries(settlementTypes)) {
        if (encounterText.toLowerCase().includes(key)) {
            // Randomly select 3-5 points of interest
            const numPOIs = 3 + Math.floor(Math.random() * 3);
            const shuffled = [...data.pois].sort(() => Math.random() - 0.5);
            const selectedPOIs = shuffled.slice(0, numPOIs);
            
            return {
                type: key.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
                icon: data.icon,
                pois: selectedPOIs
            };
        }
    }

    // Default if no match found
    return {
        type: 'Settlement',
        icon: '🏛️',
        pois: [
            'Town square',
            'Local tavern',
            'General goods shop'
        ]
    };
}

async function rollEncounter(q, r) {
    const key = hexKey(q, r);
    const hex = hexes.get(key);

    if (!hex) return;

    // If already explored, do nothing
    if (hex.explored) return;

    // If unrevealed, reveal it first
    if (!hex.revealed) {
        revealHex(q, r);
        return;
    }

    // Now we know the hex is revealed but not explored
    const terrain = hex.terrain;
    const terrainData = TERRAIN_TYPES[terrain];

    // Fetch encounter and description from server (async)
    const encounter = await getRandomEncounter(terrain);

    // Check if hex already has a description (from a previous visit)
    // If not, generate a new one and save it immediately so it persists
    let description;
    if (hex.description && hex.description.trim() !== '') {
        description = hex.description;
    } else {
        description = await generateHexDescription(terrain);
        // Save description immediately so it persists even if user leaves without exploring
        hex.description = description;
        hex._dirty = true;
    }
    
    // Store pending encounter data - DON'T mark as explored yet
    pendingEncounter = {
        q: q,
        r: r,
        terrain: terrain,
        terrainData: terrainData,
        encounter: encounter,
        description: description
    };
    
    // Show encounter modal - show description first, encounter hidden
    const encounterIcon = document.getElementById('encounterIcon');
    const encounterTitle = document.getElementById('encounterTitle');
    const encounterRoll = document.getElementById('encounterRoll');
    const encounterText = document.getElementById('encounterText');
    const encounterResult = document.getElementById('encounterResult');
    const encounterRevealBtn = document.getElementById('encounterRevealBtn');
    const encounterLeaveBtn = document.getElementById('encounterLeaveBtn');
    const encounterCloseBtn = document.getElementById('encounterCloseBtn');
    const encounterButtons = document.getElementById('encounterButtons');
    const encounterModal = document.getElementById('encounterModal');
    
    // Set terrain icon
    if (encounterIcon) {
        encounterIcon.textContent = terrainData.icon;
    }
    
    // Set title with terrain and coordinates
    if (encounterTitle) {
        encounterTitle.textContent = `${terrainData.name} (${q}, ${r})`;
    }
    
    // Set description text
    if (encounterRoll) {
        encounterRoll.textContent = description;
    }
    
    // Hide encounter result initially
    if (encounterResult) {
        encounterResult.style.display = 'none';
    }
    if (encounterText) {
        encounterText.style.display = 'none';
    }
    
    // Show reveal and leave buttons, hide close button
    if (encounterButtons) {
        encounterButtons.style.display = 'flex';
    }
    if (encounterRevealBtn) {
        encounterRevealBtn.style.display = 'inline-block';
    }
    if (encounterLeaveBtn) {
        encounterLeaveBtn.style.display = 'inline-block';
    }
    if (encounterCloseBtn) {
        encounterCloseBtn.style.display = 'none';
    }
    
    // Show modal
    if (encounterModal) {
        encounterModal.classList.add('active');
    }
}

function revealEncounter() {
    if (!pendingEncounter) return;
    
    const { q, r, terrain, terrainData, encounter, description } = pendingEncounter;
    const key = hexKey(q, r);
    const hex = hexes.get(key);
    
    if (!hex) return;
    
    // NOW mark hex as explored
    hex.explored = true;
    hexesExplored++;

    // Check if this is a template hex with pre-existing data
    const isTemplateHex = hex.fromTemplate;
    const hasTemplateNote = hex.note && hex.note.trim() !== '';
    const hasTemplateDungeon = hex.hasDungeon || hex.dungeonId || (hex.dungeon !== null && hex.dungeon !== undefined);
    const hasTemplateSettlement = hex.hasSettlement === true;

    // Track dungeon name for modal display (dungeon data is saved to DB and cleared from memory)
    let discoveredDungeonName = null;

    // Build the note content
    let noteContent = '';

    // If template already has a note, preserve it and append to it
    if (hasTemplateNote) {
        noteContent = hex.note + '\n\n';
    }

    // Add description (unless template has custom description)
    if (!hex.description || hex.description === '') {
        hex.description = description;
    }
    noteContent += '--- Hex Description ---\n' + hex.description + '\n\n';

    // Add encounter info (only if not from template)
    if (!isTemplateHex) {
        noteContent += '--- Encounter ---\n' + encounter.text + '\n\n';
    }

    // Mark settlement if found in encounter (but don't overwrite template settlements)
    if (!hasTemplateSettlement && encounter.type === 'settlement') {
        const settlementDetails = generateSettlementDetails(encounter.text);
        hex.hasSettlement = true;
        hex.settlementType = settlementDetails.type;
        hex.settlementIcon = settlementDetails.icon;

        // Add settlement info to note
        const poisText = settlementDetails.pois.map((poi, i) => `${i + 1}. ${poi}`).join('\n');
        noteContent += '--- Settlement: ' + settlementDetails.type + ' ---\n';
        noteContent += 'Points of Interest:\n' + poisText + '\n\n';
    } else if (hasTemplateSettlement) {
        // Template settlement - add info to note
        noteContent += '--- Settlement: ' + (hex.settlementType || 'Settlement') + ' ---\n';
        noteContent += 'Pre-placed settlement from map template.\n\n';
    }

    // Dungeon chance based on slider (only for non-water hexes, and don't overwrite template dungeons)
    if (!hasTemplateDungeon) {
        const dungeonChance = parseInt(document.getElementById('dungeonChanceSlider').value) / 100;
        if (terrain !== 'water' && Math.random() < dungeonChance) {
            hex.hasDungeon = true;
            let dungeonData = null;

            // Check if generateDungeon function exists (loaded from dungeon.js)
            if (typeof generateDungeon === 'function') {
                dungeonData = generateDungeon(q, r);
            } else if (typeof window.generateDungeon === 'function') {
                dungeonData = window.generateDungeon(q, r);
            } else {
                console.warn('generateDungeon function not available - dungeon.js may not be loaded');
                dungeonData = { name: 'Mysterious Dungeon', rooms: [] };
            }

            // Add hex coordinates to dungeon data for display
            dungeonData.hexQ = q;
            dungeonData.hexR = r;

            discoveredDungeonName = dungeonData.name;
            noteContent += '--- Dungeon ---\n' + dungeonData.name + '\n\n';

            // Cache dungeon immediately so it's available for rendering
            // (database save is async and may not complete before loadAndRenderDungeon is called)
            currentDungeon = dungeonData;
            currentDungeonHex = { q, r };

            // Store dungeon in hex as fallback until map is saved
            // This ensures dungeon data is preserved if map hasn't been saved yet
            hex.dungeon = dungeonData;

            // Save dungeon to database in background (will remove hex.dungeon on success)
            saveDungeonToDatabase(q, r, dungeonData).then(dungeonId => {
                if (!dungeonId) {
                    // Dungeon not saved (no map ID yet) - keep in hex.dungeon for later
                    console.log('Dungeon stored in hex - will be saved when map is saved');
                }
            }).catch(err => {
                console.error('Failed to save dungeon to database:', err);
            });
        }
    } else {
        // Template dungeon - add info to note
        // For template dungeons, we still need to save to database for lazy loading
        if (hex.dungeon) {
            const dungeonData = hex.dungeon;

            // Add hex coordinates to dungeon data for display
            dungeonData.hexQ = q;
            dungeonData.hexR = r;

            discoveredDungeonName = dungeonData.name;
            noteContent += '--- Dungeon ---\n' + dungeonData.name + '\n';
            noteContent += 'Pre-placed dungeon from map template.\n\n';

            // Cache dungeon immediately so it's available for rendering
            currentDungeon = dungeonData;
            currentDungeonHex = { q, r };

            // Save template dungeon to database if not already saved
            if (!hex.dungeonId) {
                // Set hasDungeon flag BEFORE deleting hex.dungeon to avoid race condition
                hex.hasDungeon = true;
                delete hex.dungeon;
                saveDungeonToDatabase(q, r, dungeonData).catch(err => {
                    console.error('Failed to save template dungeon to database:', err);
                });
            }
        } else if (hex.hasDungeon || hex.dungeonId) {
            // Template dungeon already saved to database
            discoveredDungeonName = 'Dungeon';
            noteContent += '--- Dungeon ---\nPre-placed dungeon from map template.\n\n';
        }
    }

    // Add your notes section at the end (preserve any existing custom notes)
    if (!hasTemplateNote) {
        noteContent += '--- Your Notes ---\n';
    }
    hex.note = noteContent;
    
    // Move to the hex if it's not water
    if (terrain !== 'water') {
        currentPosition = { q, r };
        
        // Add adjacent unrevealed hexes
        const adjacent = getAdjacentHexes(q, r);
        for (const adj of adjacent) {
            const adjKey = hexKey(adj.q, adj.r);
            if (!hexes.has(adjKey)) {
                hexes.set(adjKey, { q: adj.q, r: adj.r, terrain: null, revealed: false, explored: false, note: '', hasSettlement: false });
            }
        }
    }
    
    // Update modal to show encounter result
    const encounterIcon = document.getElementById('encounterIcon');
    const encounterText = document.getElementById('encounterText');
    const encounterResult = document.getElementById('encounterResult');
    const encounterRevealBtn = document.getElementById('encounterRevealBtn');
    const encounterLeaveBtn = document.getElementById('encounterLeaveBtn');
    const encounterCloseBtn = document.getElementById('encounterCloseBtn');
    const encounterButtons = document.getElementById('encounterButtons');
    
    // Update icon based on encounter type
    const typeIcons = {
        'none': '✨',
        'neutral': '👁️',
        'danger': '⚔️',
        'settlement': '🏘️'
    };
    if (encounterIcon) {
        encounterIcon.textContent = typeIcons[encounter.type] || '⚔️';
    }
    
    // Show encounter text
    if (encounterText) {
        let fullText = encounter.text;
        if (discoveredDungeonName) {
            fullText += `\n\n🚪 You discovered a dungeon: ${discoveredDungeonName}!`;
        }
        encounterText.textContent = fullText;
        encounterText.style.display = 'block';
    }
    
    // Show encounter result container if it exists
    if (encounterResult) {
        encounterResult.style.display = 'block';
    }
    
    // Hide reveal and leave buttons, show close button
    if (encounterButtons) {
        encounterButtons.style.display = 'none';
    }
    if (encounterRevealBtn) {
        encounterRevealBtn.style.display = 'none';
    }
    if (encounterLeaveBtn) {
        encounterLeaveBtn.style.display = 'none';
    }
    if (encounterCloseBtn) {
        encounterCloseBtn.style.display = 'inline-block';
    }
    
    // Add to travel log
    addToTravelLog(q, r, terrain, false);
    
    // Re-render map
    renderMap();
    updateCurrentDisplay();
    updateStats();
    
    // Render dungeon if discovered
    // Check all dungeon storage formats: dungeon (template), hasDungeon (flag), dungeonId (database)
    if (hex.dungeon || hex.hasDungeon || hex.dungeonId) {
        loadAndRenderDungeon(q, r);
    } else {
        if (typeof renderDungeon === 'function') {
            renderDungeon(null);
        } else if (typeof window.renderDungeon === 'function') {
            window.renderDungeon(null);
        }
    }
    
    // Sync state to window for API access
    syncStateToWindow();
    
    console.log('HexGrinder: Encounter revealed', { q, r, encounter: encounter.text });
}

function leaveWithoutExploring() {
    // Close the modal without exploring
    const modal = document.getElementById('encounterModal');
    if (modal) {
        modal.classList.remove('active');
    }
    
    // Clear pending encounter - hex remains revealed but unexplored
    pendingEncounter = null;
    
    // Re-render to ensure UI is consistent
    renderMap();
}

function closeEncounterModal() {
    const modal = document.getElementById('encounterModal');
    if (modal) {
        modal.classList.remove('active');
    }
    pendingEncounter = null;
}

// =====================
// NOTE MANAGEMENT
// =====================
function openNoteModal(q, r) {
    const key = hexKey(q, r);
    const hex = hexes.get(key);
    
    if (!hex) return;
    
    currentNoteHex = { q, r };
    
    // Set the coordinate display (handle both old and new element IDs)
    const coordsEl = document.getElementById('noteModalCoords');
    const titleEl = document.getElementById('noteModalTitle');
    if (coordsEl) {
        coordsEl.textContent = `(${q}, ${r})`;
    }
    if (titleEl) {
        titleEl.textContent = `📝 Hex Notes (${q}, ${r})`;
    }
    
    // Load existing note or empty
    const noteTextarea = document.getElementById('noteTextarea');
    noteTextarea.value = hex.note || '';
    
    // Show modal
    document.getElementById('noteModal').classList.add('active');
    
    // Focus the textarea
    setTimeout(() => noteTextarea.focus(), 100);
}

function closeNoteModal() {
    document.getElementById('noteModal').classList.remove('active');
    currentNoteHex = null;
    currentNoteLocation = null;
}

// =====================
// PARTY NOTES MANAGEMENT
// =====================
function openPartyNotesModal() {
    // Update location info with current position (handle missing element)
    let locationInfo = "Expedition Notes";
    if (currentPosition) {
        locationInfo = `Party at (${currentPosition.q}, ${currentPosition.r})`;
    }
    const locationEl = document.getElementById('partyNoteLocationInfo');
    if (locationEl) {
        locationEl.textContent = locationInfo;
    }
    
    // Load existing party notes or empty
    const partyNotesTextarea = document.getElementById('partyNotesTextarea');
    partyNotesTextarea.value = partyNotes || '';
    
    // Show modal
    document.getElementById('partyNotesModal').classList.add('active');
    
    // Focus the textarea
    setTimeout(() => partyNotesTextarea.focus(), 100);
}

function closePartyNotesModal() {
    document.getElementById('partyNotesModal').classList.remove('active');
}

function savePartyNotes() {
    const partyNotesTextarea = document.getElementById('partyNotesTextarea');
    partyNotes = partyNotesTextarea.value;
    
    // Save to local storage
    try {
        localStorage.setItem('partyNotes', partyNotes);
    } catch (error) {
        console.warn('Could not save party notes:', error);
    }
    
    closePartyNotesModal();
}

function deletePartyNotes() {
    if (confirm('Delete all party notes? This cannot be undone.')) {
        partyNotes = '';
        document.getElementById('partyNotesTextarea').value = '';
        
        // Delete from local storage
        try {
            localStorage.removeItem('partyNotes');
        } catch (error) {
            console.warn('Could not delete party notes:', error);
        }
        
        closePartyNotesModal();
    }
}

// =====================
// SETTLEMENT MODAL
// =====================
let currentSettlementHex = null;

function openSettlementModal(q, r) {
    const key = hexKey(q, r);
    const hex = hexes.get(key);

    if (!hex || !hex.hasSettlement) return;

    currentSettlementHex = { q, r };

    const settlementType = hex.settlementType || 'Settlement';
    const settlementIcon = hex.settlementIcon || '🏘️';

    // Update modal title
    const titleEl = document.getElementById('settlementModalTitle');
    if (titleEl) {
        titleEl.textContent = `${settlementIcon} ${settlementType}`;
    }

    // Update settlement type display
    const typeEl = document.getElementById('settlementType');
    if (typeEl) {
        typeEl.textContent = `Located at hex (${q}, ${r})`;
    }

    // Parse and display settlement locations from hex notes
    const locations = parseSettlementLocations(hex);
    const locationsEl = document.getElementById('settlementLocations');
    if (locationsEl) {
        locationsEl.innerHTML = '';

        if (locations.length > 0) {
            locations.forEach((location, index) => {
                const li = document.createElement('li');
                li.innerHTML = `<span class="location-icon">${getLocationIcon(location)}</span>${location}`;
                li.addEventListener('click', () => {
                    openLocationNotes(q, r, `settlement:${location}`);
                    closeSettlementModal();
                });
                locationsEl.appendChild(li);
            });
        } else {
            const li = document.createElement('li');
            li.textContent = 'No locations discovered yet';
            li.style.fontStyle = 'italic';
            li.style.cursor = 'default';
            locationsEl.appendChild(li);
        }
    }

    // Show modal
    document.getElementById('settlementModal').classList.add('active');
}

function closeSettlementModal() {
    document.getElementById('settlementModal').classList.remove('active');
    currentSettlementHex = null;
}

function openSettlementNotes() {
    if (!currentSettlementHex) return;
    const q = currentSettlementHex.q;
    const r = currentSettlementHex.r;
    closeSettlementModal();
    openNoteModal(q, r);
}

function parseSettlementLocations(hex) {
    const locations = [];

    if (!hex.note) return locations;

    const note = hex.note;

    // Try to find settlement section in notes
    const settlementMatch = note.match(/---\s*Settlement:?\s*[^-]*---\s*([\s\S]*?)(?=---|$)/i);

    if (settlementMatch) {
        const settlementSection = settlementMatch[1];

        // Look for Points of Interest section
        const poisMatch = settlementSection.match(/Points of Interest:?\s*([\s\S]*?)(?=\n\n|---|$)/i);

        if (poisMatch) {
            const poisText = poisMatch[1];
            // Parse numbered list items (1. location, 2. location, etc.)
            const listItems = poisText.match(/\d+\.\s*([^\n]+)/g);
            if (listItems) {
                listItems.forEach(item => {
                    const cleaned = item.replace(/^\d+\.\s*/, '').trim();
                    if (cleaned) {
                        locations.push(cleaned);
                    }
                });
            }
        }

        // If no numbered list found, try to parse other lines
        if (locations.length === 0) {
            const lines = settlementSection.split('\n').filter(line => {
                const trimmed = line.trim();
                return trimmed &&
                       !trimmed.toLowerCase().includes('points of interest') &&
                       !trimmed.toLowerCase().includes('pre-placed') &&
                       !trimmed.startsWith('---');
            });
            lines.forEach(line => {
                const cleaned = line.replace(/^[-*•]\s*/, '').trim();
                if (cleaned) {
                    locations.push(cleaned);
                }
            });
        }
    }

    return locations;
}

function getLocationIcon(locationName) {
    const name = locationName.toLowerCase();

    if (name.includes('tavern') || name.includes('inn') || name.includes('ale')) return '🍺';
    if (name.includes('market') || name.includes('bazaar') || name.includes('shop') || name.includes('store')) return '🛒';
    if (name.includes('temple') || name.includes('shrine') || name.includes('church') || name.includes('sacred')) return '⛪';
    if (name.includes('forge') || name.includes('smith') || name.includes('blacksmith')) return '⚒️';
    if (name.includes('mill') || name.includes('windmill')) return '🏭';
    if (name.includes('well') || name.includes('fountain')) return '💧';
    if (name.includes('tower') || name.includes('watch')) return '🗼';
    if (name.includes('gate') || name.includes('wall') || name.includes('palisade')) return '🚪';
    if (name.includes('hall') || name.includes('palace') || name.includes('manor')) return '🏛️';
    if (name.includes('library') || name.includes('archive')) return '📚';
    if (name.includes('garden') || name.includes('park')) return '🌳';
    if (name.includes('harbor') || name.includes('dock') || name.includes('port')) return '⚓';
    if (name.includes('mine') || name.includes('quarry')) return '⛏️';
    if (name.includes('farm') || name.includes('field') || name.includes('barn')) return '🌾';
    if (name.includes('stable') || name.includes('horse')) return '🐴';
    if (name.includes('healer') || name.includes('infirmary') || name.includes('hospital')) return '💊';
    if (name.includes('lodge') || name.includes('house') || name.includes('cottage')) return '🏠';
    if (name.includes('fish')) return '🐟';
    if (name.includes('boat') || name.includes('ship')) return '⛵';

    return '📍';
}

// Instructions Modal
let helpContentLoaded = false;

async function loadHelpContent() {
    if (helpContentLoaded) return;
    
    try {
        const helpPath = window.HEXGRINDER_PLUGIN_URL ? window.HEXGRINDER_PLUGIN_URL + 'templates/help-content.html' : 'help-content.html';
        const response = await fetch(helpPath);
        if (response.ok) {
            const html = await response.text();
            // Extract content from the helpContent div
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');
            const content = doc.getElementById('helpContent');
            if (content) {
                document.getElementById('instructionsBody').innerHTML = content.innerHTML;
                helpContentLoaded = true;
            }
        }
    } catch (error) {
        console.warn('Could not load help-content.html:', error);
        document.getElementById('instructionsBody').innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 2rem;">Help content could not be loaded.</p>';
    }
}

function openInstructionsModal() {
    loadHelpContent();
    document.getElementById('instructionsModal').classList.add('active');
}

function closeInstructionsModal() {
    document.getElementById('instructionsModal').classList.remove('active');
}

function saveNote() {
    if (!currentNoteHex) return;
    
    const key = hexKey(currentNoteHex.q, currentNoteHex.r);
    const hex = hexes.get(key);
    
    if (!hex) return;
    
    const noteText = document.getElementById('noteTextarea').value;
    
    // Save to location notes if editing a location
    if (currentNoteLocation) {
        if (!hex.locationNotes) {
            hex.locationNotes = {};
        }
        hex.locationNotes[currentNoteLocation] = noteText;
    } else {
        // Save to hex notes
        hex.note = noteText;
    }
    
    // Re-render map to update note icon
    renderMap();
    updateCurrentDisplay();
    
    closeNoteModal();
}

function deleteNote() {
    if (!currentNoteHex) return;
    
    if (!confirm('Delete this note?')) return;
    
    const key = hexKey(currentNoteHex.q, currentNoteHex.r);
    const hex = hexes.get(key);
    
    if (!hex) return;
    
    // Delete from location notes if editing a location
    if (currentNoteLocation) {
        if (hex.locationNotes) {
            delete hex.locationNotes[currentNoteLocation];
        }
    } else {
        // Delete hex notes
        hex.note = '';
    }
    
    // Re-render map to update note icon
    renderMap();
    updateCurrentDisplay();
    
    closeNoteModal();
}

// =====================
// SAVE/LOAD MAP STATE
// =====================
function saveMapState() {
    if (!expeditionStarted) {
        alert('No expedition to save. Start an expedition first!');
        return;
    }

    // Convert Map to array for JSON serialization
    const hexesArray = Array.from(hexes.entries()).map(([key, hex]) => [key, hex]);

    const mapState = {
        version: '1.3',
        timestamp: new Date().toISOString(),
        hexes: hexesArray,
        currentPosition: currentPosition,
        travelLog: travelLog,
        hexesRevealed: hexesRevealed,
        hexesExplored: hexesExplored,
        mapPan: mapPan,
        mapZoom: mapZoom,
        expeditionStarted: expeditionStarted,
        maxSeaCluster: parseInt(document.getElementById('maxSeaClusterSlider').value),
        currentTileSet: currentTileSet ? currentTileSet.name : null,
        tileSetIndex: parseInt(document.getElementById('tileSetSelector').value),
        partyNotes: partyNotes,
        biomeSet: currentBiomeSet,
        disabledTerrains: Array.from(disabledTerrains)
    };

    const json = JSON.stringify(mapState, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    const dateStr = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    a.download = `hex-explorer-map-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function resetMap() {
    if (!confirm('Are you sure you want to start a new map? All unsaved progress will be lost.')) {
        return;
    }
    
    // Clear all map data
    hexes.clear();
    currentPosition = null;
    travelLog = [];
    hexesRevealed = 0;
    hexesExplored = 0;
    mapPan = { x: 0, y: 0 };
    mapZoom = 1;
    expeditionStarted = false;
    partyNotes = '';
    
    // Clear disabled terrains
    disabledTerrains.clear();
    document.querySelectorAll('.legend-item').forEach(item => {
        item.classList.remove('disabled');
        const statusIcon = item.querySelector('.terrain-status');
        if (statusIcon) statusIcon.textContent = '✓';
    });
    
    // Clear the map display
    const mapEl = document.getElementById('hexMap');
    if (mapEl) mapEl.innerHTML = '';
    
    // Reset the travel log display
    const logEl = document.getElementById('travelLog');
    if (logEl) logEl.innerHTML = '<div class="empty-state">No journey recorded yet...</div>';
    
    // Reset stats display
    updateStats();
    
    // Reset current position display
    const terrainIcon = document.getElementById('currentTerrainIcon');
    const terrainName = document.getElementById('currentTerrainName');
    const coords = document.getElementById('currentCoords');
    if (terrainIcon) terrainIcon.textContent = '⬡';
    if (terrainName) terrainName.textContent = 'Unexplored';
    if (coords) coords.textContent = '—';
    
    // Hide dungeon map if visible
    const dungeonCard = document.getElementById('dungeonMapCard');
    if (dungeonCard) dungeonCard.style.display = 'none';
    
    // Show setup card
    const setupCard = document.getElementById('setupCard');
    if (setupCard) setupCard.style.display = 'block';
    
    // Clear local storage for this map
    try {
        localStorage.removeItem('partyNotes');
    } catch (e) {
        console.warn('Could not clear localStorage:', e);
    }
    
    console.log('HexGrinder: Map reset complete');
}

function loadMapState(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const mapState = JSON.parse(e.target.result);

            // Validate the save file
            if (!mapState.version || !mapState.hexes) {
                alert('Invalid save file format!');
                return;
            }

            // Restore hexes from array back to Map
            hexes.clear();
            for (const [key, hex] of mapState.hexes) {
                hexes.set(key, hex);
            }

            // Restore all state
            currentPosition = mapState.currentPosition;
            travelLog = mapState.travelLog || [];
            hexesRevealed = mapState.hexesRevealed || 0;
            hexesExplored = mapState.hexesExplored || 0;
            mapPan = mapState.mapPan || { x: 0, y: 0 };
            mapZoom = mapState.mapZoom || 1;
            expeditionStarted = mapState.expeditionStarted || false;
            partyNotes = mapState.partyNotes || '';

            // Restore max sea cluster setting if present
            if (mapState.maxSeaCluster) {
                document.getElementById('maxSeaClusterSlider').value = mapState.maxSeaCluster;
                updateMaxSeaClusterDisplay();
            }

            // Restore tile set if specified
            if (mapState.tileSetIndex !== undefined) {
                document.getElementById('tileSetSelector').value = mapState.tileSetIndex;
                switchTileSet(mapState.tileSetIndex);
            }

            // Restore biome set if specified
            if (mapState.biomeSet) {
                document.getElementById('biomeSetSelector').value = mapState.biomeSet;
                currentBiomeSet = mapState.biomeSet;
                // Apply biome class to body
                document.body.classList.forEach(cls => {
                    if (cls.startsWith('biome-')) {
                        document.body.classList.remove(cls);
                    }
                });
                document.body.classList.add(`biome-${mapState.biomeSet}`);
                
                // Update biome indicator in header
                const biomeIndicator = document.getElementById('biomeIndicator');
                const biomeName = document.getElementById('currentBiomeName');
                if (biomeIndicator && biomeName) {
                    biomeName.textContent = BIOME_SETS[mapState.biomeSet]?.name || mapState.biomeSet;
                    biomeIndicator.style.display = 'inline';
                }
            }

            // Restore disabled terrains if present
            disabledTerrains.clear();
            if (mapState.disabledTerrains && Array.isArray(mapState.disabledTerrains)) {
                for (const terrain of mapState.disabledTerrains) {
                    disabledTerrains.add(terrain);
                    // Update the UI to reflect disabled state
                    const legendItem = document.querySelector(`.legend-item[data-terrain="${terrain}"]`);
                    if (legendItem) {
                        legendItem.classList.add('disabled');
                        const statusIcon = legendItem.querySelector('.terrain-status');
                        if (statusIcon) statusIcon.textContent = '✗';
                    }
                }
            }

            // Hide setup card if expedition was started
            if (expeditionStarted) {
                document.getElementById('setupCard').style.display = 'none';
            } else {
                document.getElementById('setupCard').style.display = 'block';
            }

            // Sync state to window for API access
            syncStateToWindow();

            // Re-render everything
            renderMap();
            updateCurrentDisplay();
            updateStats();
            renderTravelLog();

            console.log('HexGrinder: Map loaded from file, currentPosition:', currentPosition);
            alert('Map loaded successfully!');
        } catch (error) {
            console.error('Error loading map:', error);
            alert('Error loading map file. Please make sure it\'s a valid Hex Explorer save file.');
        }
    };
    reader.readAsText(file);

    // Reset the input so the same file can be loaded again
    event.target.value = '';
}

// =====================
// DUNGEON ENCOUNTERS
// =====================
function openDungeonEncounterModal(encounterTitle, difficulty, roomNumber, description, encounterText, icon = '⚔️') {
    const modal = document.getElementById('dungeonEncounterModal');
    const iconEl = document.getElementById('dungeonEncounterIcon');
    const titleEl = document.getElementById('dungeonEncounterTitle');
    const difficultyEl = document.getElementById('dungeonEncounterDifficulty');
    const roomEl = document.getElementById('dungeonEncounterRoom');
    const descriptionEl = document.getElementById('dungeonEncounterDescription');
    const textEl = document.getElementById('dungeonEncounterText');
    
    // Set icon and title
    iconEl.textContent = icon;
    titleEl.textContent = encounterTitle;
    
    // Set difficulty with styling
    difficultyEl.textContent = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
    difficultyEl.className = `dungeon-encounter-difficulty ${difficulty}`;
    
    // Set room number
    roomEl.textContent = `Room ${roomNumber}`;
    
    // Set descriptions
    descriptionEl.textContent = description;
    
    // Set encounter text with difficulty-based border
    textEl.textContent = encounterText;
    textEl.classList.remove('difficulty-easy', 'difficulty-medium', 'difficulty-hard');
    textEl.classList.add(`difficulty-${difficulty}`);
    
    // Show modal
    modal.classList.add('active');
}

function closeDungeonEncounterModal() {
    const modal = document.getElementById('dungeonEncounterModal');
    modal.classList.remove('active');
}

// =====================
// COLLAPSIBLE CARDS
// =====================
function toggleCard(titleElement) {
    const card = titleElement.closest('.card');
    if (card && card.classList.contains('collapsible')) {
        card.classList.toggle('collapsed');
    }
}

// =====================
// SITE NAVIGATION UTILITIES
// =====================

/**
 * Add Encounter Tables link to WordPress site navigation menu
 */
function addEncounterTablesLinkToNav() {
    // Only add if user is logged in
    if (typeof hexgrinderData !== 'undefined' && hexgrinderData.isLoggedIn) {
        // Try to find primary navigation menu
        const navSelectors = [
            '.site-navigation ul.menu',
            '.primary-navigation ul.menu',
            '#site-navigation ul.menu',
            '.main-navigation ul.menu',
            'nav ul.menu',
            'nav.primary-menu ul',
            '.menu-primary-container ul',
            'header nav ul',
            '.site-header nav ul',
            '#masthead nav ul',
            '.header-navigation ul'
        ];

        let navMenu = null;
        let foundSelector = '';
        for (const selector of navSelectors) {
            navMenu = document.querySelector(selector);
            if (navMenu) {
                foundSelector = selector;
                break;
            }
        }

        if (navMenu) {
            // Check if link already exists
            const existingLink = navMenu.querySelector('a[href*="hex-encounter-tables"]');
            if (!existingLink) {
                // Create new menu item
                const menuItem = document.createElement('li');
                menuItem.className = 'menu-item menu-item-hexgrinder-encounters hexgrinder-encounters-nav';
                menuItem.id = 'menu-item-encounters';

                const link = document.createElement('a');
                // Get the URL from WordPress if available
                if (typeof hexgrinderData !== 'undefined' && hexgrinderData.dashboardUrl) {
                    const baseUrl = hexgrinderData.dashboardUrl.replace('/hex-explorer-dashboard', '');
                    link.href = baseUrl + '/hex-encounter-tables';
                } else {
                    link.href = '/hex-encounter-tables';
                }
                link.textContent = '📖 Encounter Tables';
                link.className = 'hexgrinder-nav-link';
                link.style.display = 'inline-flex';
                link.style.alignItems = 'center';
                link.style.gap = '0.3rem';
                link.style.fontWeight = '600';

                menuItem.appendChild(link);
                navMenu.appendChild(menuItem);

                console.log('HexGrinder: Added Encounter Tables link to navigation (' + foundSelector + ')');
            }
        } else {
            console.log('HexGrinder: Navigation menu not found - tried selectors:', navSelectors);
        }
    }
}

// =====================
// INITIALIZATION
// =====================
document.addEventListener('DOMContentLoaded', async () => {
    // Add Encounter Tables link to site navigation
    addEncounterTablesLinkToNav();

    // Memory optimization: Encounter tables and descriptions are now generated server-side
    // No need to load them client-side anymore

    // Apply standard biome class to body for styling
    document.body.classList.add('biome-standard');
    
    // Load and initialize tile sets
    await loadAvailableTileSets();
    
    // Load preferred tile set from localStorage (only if selector exists)
    const tileSetSelector = document.getElementById('tileSetSelector');
    if (tileSetSelector) {
        const preferredTileSet = localStorage.getItem('preferredTileSet');
        if (preferredTileSet !== null) {
            const index = parseInt(preferredTileSet);
            tileSetSelector.value = index;
            await switchTileSet(index);
        } else {
            // Default to SVG rendering (index 0)
            tileSetSelector.value = 0;
        }
    }
    
    setupMapDragging();
    setupPartyPinDragging();
    setupHexEventDelegation(); // Memory optimization: Use delegated events for hex elements
    updateAdjacencyDisplay();
    updateMaxSeaClusterDisplay();
    updateDungeonChanceDisplay();
    
    // Set up current position notes button
    const notesBtn = document.getElementById('currentPositionNotesBtn');
    if (notesBtn) {
        notesBtn.addEventListener('click', openCurrentPositionNotes);
    }
});

// =====================
// MENU TAB TOGGLE
// =====================
let menuOpen = false;

/**
 * Toggle the menu panel open/closed
 */
function toggleMenu() {
    const tab = document.getElementById('menuTab');
    menuOpen = !menuOpen;
    if (menuOpen) {
        tab.classList.add('open');
    } else {
        tab.classList.remove('open');
    }
}

// =====================
// EXPOSE FUNCTIONS TO GLOBAL SCOPE
// =====================
// These functions are called via inline onclick handlers in HTML
window.toggleMenu = toggleMenu;
window.openNoteModal = openNoteModal;
window.closeNoteModal = closeNoteModal;
window.saveNote = saveNote;
window.deleteNote = deleteNote;
window.openPartyNotesModal = openPartyNotesModal;
window.closePartyNotesModal = closePartyNotesModal;
window.savePartyNotes = savePartyNotes;
window.deletePartyNotes = deletePartyNotes;
window.openSettlementModal = openSettlementModal;
window.closeSettlementModal = closeSettlementModal;
window.openSettlementNotes = openSettlementNotes;
window.openInstructionsModal = openInstructionsModal;
window.closeInstructionsModal = closeInstructionsModal;
window.closeEncounterModal = closeEncounterModal;
window.revealEncounter = revealEncounter;
window.leaveWithoutExploring = leaveWithoutExploring;
window.closeDungeonEncounterModal = closeDungeonEncounterModal;
window.toggleCard = toggleCard;
window.toggleTerrain = toggleTerrain;
window.zoomMap = zoomMap;
window.centerMap = centerMap;
window.startExpedition = startExpedition;
window.resetMap = resetMap;
window.saveMapState = saveMapState;
window.loadMapState = loadMapState;
window.rollEncounter = rollEncounter;
window.openCurrentPositionNotes = openCurrentPositionNotes;
window.switchTileSet = switchTileSet;
window.switchBiomeSet = switchBiomeSet;

// Memory optimization: Export dungeon database functions
window.saveDungeonToDatabase = saveDungeonToDatabase;
window.loadDungeonFromDatabase = loadDungeonFromDatabase;
window.updateDungeonInDatabase = updateDungeonInDatabase;
window.loadAndRenderDungeon = loadAndRenderDungeon;
window.currentDungeon = currentDungeon;
window.currentDungeonHex = currentDungeonHex;

// Export viewport loading for API use
window.loadHexesInViewport = loadHexesInViewport;

// These functions are defined in dungeon.js - only export if they exist
if (typeof enterDungeon === 'function') window.enterDungeon = enterDungeon;
if (typeof exitDungeon === 'function') window.exitDungeon = exitDungeon;
if (typeof openRoomNoteModal === 'function') window.openRoomNoteModal = openRoomNoteModal;
if (typeof closeRoomNoteModal === 'function') window.closeRoomNoteModal = closeRoomNoteModal;
if (typeof saveRoomNote === 'function') window.saveRoomNote = saveRoomNote;
if (typeof deleteRoomNote === 'function') window.deleteRoomNote = deleteRoomNote;

console.log('HexGrinder: Global exports completed');
