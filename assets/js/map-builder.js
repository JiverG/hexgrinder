/**
 * HexGrinder Map Builder
 *
 * Interactive map builder for creating custom hex map templates.
 */

(function() {
    'use strict';

    // Reuse hex constants from main app
    // Flat-top hex orientation
    const HEX_WIDTH = 92;
    const HEX_HEIGHT = 80;
    const HEX_HORIZ_SPACING = HEX_WIDTH * 0.75;  // Flat-top: columns overlap by 1/4 width
    const HEX_VERT_SPACING = HEX_HEIGHT;          // Flat-top: rows spaced by full height

    // Terrain types (imported from main app)
    const TERRAIN_TYPES = {
        plains:    { name: 'Plains',    icon: '🌾' },
        forest:    { name: 'Forest',    icon: '🌲' },
        hills:     { name: 'Hills',     icon: '⛰️' },
        mountains: { name: 'Mountains', icon: '🏔️' },
        swamp:     { name: 'Swamp',     icon: '🌿' },
        desert:    { name: 'Desert',    icon: '🏜️' },
        water:     { name: 'Water',     icon: '🌊' },
        tundra:    { name: 'Tundra',    icon: '❄️' },
        jungle:    { name: 'Jungle',    icon: '🌴' },
        wasteland: { name: 'Wasteland', icon: '💀' }
    };

    // Hex direction vectors (axial coordinates)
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

    // Builder state
    let builderHexes = new Map();
    let currentBrush = 'plains';
    let builderTool = 'brush';
    let gridSize = 30;
    let startingPosition = { q: 0, r: 0 };
    let mapZoom = 1;
    let mapPan = { x: 0, y: 0 };
    let isDragging = false;
    let dragStart = { x: 0, y: 0 };
    let isPainting = false;
    let rightClickStart = null; // Track right-click position for quick-click detection
    let templateId = null;
    let currentEditingHex = null;

    /**
     * Hex coordinate utilities
     */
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

    function hexToPixel(q, r) {
        // Flat-top orientation
        const x = HEX_HORIZ_SPACING * q;
        const y = -HEX_VERT_SPACING * (r + q / 2);  // Negative so positive r goes up
        return { x, y };
    }

    /**
     * Initialize builder grid
     */
    function initBuilderGrid() {
        builderHexes.clear();
        const halfGrid = Math.floor(gridSize / 2);

        for (let r = -halfGrid; r <= halfGrid; r++) {
            for (let q = -halfGrid; q <= halfGrid; q++) {
                const key = hexKey(q, r);
                builderHexes.set(key, {
                    q, r,
                    terrain: null,
                    isTemplate: true,
                    revealed: false,
                    explored: false,
                    dungeon: null,
                    hasSettlement: false,
                    settlementType: null,
                    settlementIcon: null,
                    note: ''
                });
            }
        }

        // Auto-populate starting hex with plains
        const startHex = builderHexes.get(hexKey(0, 0));
        if (startHex) {
            startHex.terrain = 'plains';
        }

        console.log('Builder grid initialized:', builderHexes.size, 'hexes');
    }

    /**
     * Create hex SVG element
     */
    function createHexSVG(terrain) {
        const fillClass = terrain ? `hex-fill-${terrain}` : 'hex-fill-unexplored';
        // Flat-top hex polygon points
        const hexPoints = '28.75,0 86.25,0 115,50 86.25,100 28.75,100 0,50';
        return `
            <svg viewBox="0 0 115 100">
                <polygon class="${fillClass}"
                         points="${hexPoints}"/>
            </svg>
        `;
    }

    /**
     * Create hex element for builder
     */
    function createBuilderHexElement(q, r, hexData) {
        const hex = document.createElement('div');
        hex.className = 'hex builder-hex';
        hex.dataset.q = q;
        hex.dataset.r = r;

        const pos = hexToPixel(q, r);
        hex.style.left = `${pos.x}px`;
        hex.style.top = `${pos.y}px`;

        const terrain = hexData.terrain;
        const terrainData = terrain ? TERRAIN_TYPES[terrain] : null;
        const isStartingHex = q === startingPosition.q && r === startingPosition.r;

        // Determine main terrain icon display (keep terrain icon, dungeon button provides visual cue)
        const terrainIconDisplay = terrain ? terrainData.icon : '';

        // Build indicators (settlement button and note icon)
        let indicators = '';

        // Settlement indicator - show as button like in explorer
        if (hexData.hasSettlement) {
            const settlementIcon = hexData.settlementIcon || '🏛️';
            indicators += `<button class="hex-settlement-btn" title="Settlement">${settlementIcon}</button>`;
        }

        // Note indicator - show if note has content
        const hasNote = hexData.note && hexData.note.trim() !== '';
        if (hasNote) {
            indicators += '<div class="hex-note-indicator" title="View/Edit Note">📝</div>';
        } else if (terrain) {
            // Show faded note icon on painted hexes for adding notes
            indicators += '<div class="hex-note-indicator hex-note-empty" title="Add Note">📝</div>';
        }

        // Make terrain icon clickable if it's a dungeon
        const terrainIconClass = hexData.dungeon && terrain ? 'hex-terrain-icon hex-dungeon-icon' : 'hex-terrain-icon';

        hex.innerHTML = `
            ${createHexSVG(terrain)}
            ${indicators}
            <div class="hex-content">
                ${terrain ? `<div class="${terrainIconClass}" title="${hexData.dungeon ? 'Click to edit dungeon' : ''}">${terrainIconDisplay}</div>` : ''}
                ${isStartingHex ? '<div class="hex-starting-marker">⭐</div>' : ''}
                <div class="hex-coord-small">${q},${r}</div>
            </div>
        `;

        if (!terrain) {
            hex.classList.add('unpainted');
        }

        // Mouse events for painting
        hex.addEventListener('mousedown', (e) => {
            if (e.button === 0) {
                // Left click for painting
                e.preventDefault();
                isPainting = true;
                paintHex(q, r);
            } else if (e.button === 2) {
                // Right click - record start position for quick-click detection
                rightClickStart = { x: e.clientX, y: e.clientY, q, r };
            }
        });

        hex.addEventListener('mouseenter', (e) => {
            if (isPainting && e.buttons === 1) {
                paintHex(q, r);
            }
        });

        // Right-click to open hex details modal (only on quick click, not drag)
        hex.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            e.stopPropagation();

            // Check if this was a quick click (minimal movement)
            if (rightClickStart && rightClickStart.q === q && rightClickStart.r === r) {
                const dx = Math.abs(e.clientX - rightClickStart.x);
                const dy = Math.abs(e.clientY - rightClickStart.y);
                const movedDistance = Math.sqrt(dx * dx + dy * dy);

                // Only open modal if movement was minimal (< 5px) and hex is painted
                if (movedDistance < 5) {
                    const hexData = builderHexes.get(hexKey(q, r));
                    if (hexData && hexData.terrain) {
                        openHexDetailsModal(q, r);
                    }
                }
            }
            rightClickStart = null;
        });

        // Shift+click for eyedropper, Alt+click for starting position, Ctrl+click for hex details
        hex.addEventListener('click', (e) => {
            if (e.shiftKey) {
                const hexData = builderHexes.get(hexKey(q, r));
                if (hexData && hexData.terrain) {
                    setCurrentBrush(hexData.terrain);
                }
            } else if (e.altKey) {
                // Alt+click to set starting position
                setStartingPosition(q, r);
            } else if (e.ctrlKey || e.metaKey) {
                // Ctrl+click to edit hex details (notes, dungeon, settlement)
                openHexDetailsModal(q, r);
            }
        });

        // Attach settlement button click handler
        const settlementBtn = hex.querySelector('.hex-settlement-btn');
        if (settlementBtn) {
            settlementBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                e.preventDefault();
                openHexDetailsModal(q, r);
            });
        }

        // Attach note icon click handler
        const noteIcon = hex.querySelector('.hex-note-indicator');
        if (noteIcon) {
            noteIcon.addEventListener('click', (e) => {
                e.stopPropagation();
                e.preventDefault();
                openHexDetailsModal(q, r);
            });
        }

        // Attach dungeon icon click handler
        const dungeonIcon = hex.querySelector('.hex-dungeon-icon');
        if (dungeonIcon) {
            dungeonIcon.addEventListener('click', (e) => {
                e.stopPropagation();
                e.preventDefault();
                openDungeonEditorModal(q, r);
            });
        }

        return hex;
    }

    /**
     * Paint a hex with current brush
     */
    function paintHex(q, r) {
        const key = hexKey(q, r);
        const hex = builderHexes.get(key);
        if (!hex) return;

        switch(builderTool) {
            case 'brush':
                if (hex.terrain !== currentBrush) {
                    hex.terrain = currentBrush;
                    hex.revealed = true;
                    renderBuilderMap();
                    updateStats();
                }
                break;

            case 'eraser':
                eraseHex(q, r);
                break;

            case 'eyedropper':
                if (hex.terrain) {
                    setCurrentBrush(hex.terrain);
                }
                break;

            case 'fill':
                floodFill(q, r, hex.terrain, currentBrush);
                renderBuilderMap();
                updateStats();
                break;

            case 'select':
                // Open hex details modal
                openHexDetailsModal(q, r);
                break;
        }
    }

    /**
     * Generate settlement details based on terrain
     */
    function generateSettlementForTerrain(terrain) {
        const settlementsByTerrain = {
            plains: [
                { type: 'Farming Village', icon: '🏘️', pois: ['Village green with weekly market', 'Modest shrine to the harvest god', 'Miller\'s windmill on the hill', 'Village elder\'s longhouse', 'Community well and gathering place'] },
                { type: 'Trading Post', icon: '🏛️', pois: ['Merchant guild hall', 'Caravan stable', 'General store', 'Traveler\'s inn', 'Town square'] }
            ],
            forest: [
                { type: 'Lumber Camp', icon: '🪓', pois: ['Sawmill by the river', 'Foreman\'s lodge', 'Workers\' bunkhouse', 'Tool shed and supply depot', 'Log yard and loading area'] },
                { type: 'Hunter\'s Lodge', icon: '🏘️', pois: ['Main lodge with trophy room', 'Smokehouse for game', 'Tanning racks', 'Supply cache', 'Woodland shrine'] }
            ],
            hills: [
                { type: 'Mining Town', icon: '⛏️', pois: ['Main mine entrance', 'Company store and trade post', 'Smelting works', 'Miners\' tavern', 'Superintendent\'s office'] },
                { type: 'Hill Fort', icon: '🏰', pois: ['Stone fortifications', 'Garrison barracks', 'Armory', 'Watchtower', 'Commander\'s quarters'] }
            ],
            mountains: [
                { type: 'Dwarven Stronghold', icon: '🏰', pois: ['Great hall carved from stone', 'Forge district with master smiths', 'Deep mines extending far below', 'Ancestral vault and treasury', 'Gate house with stout defenses'] },
                { type: 'Mountain Monastery', icon: '🏛️', pois: ['Ancient temple', 'Meditation gardens', 'Library of sacred texts', 'Pilgrim hostel', 'Prayer halls'] }
            ],
            swamp: [
                { type: 'Stilt Village', icon: '🏘️', pois: ['Central platform marketplace', 'Fisherman\'s cooperative', 'Elder\'s raised dwelling', 'Reed boat docks', 'Waterproof storage houses'] },
                { type: 'Marsh Outpost', icon: '🏚️', pois: ['Elevated watch platform', 'Supply depot', 'Healer\'s hut', 'Boat landing', 'Warning beacon'] }
            ],
            desert: [
                { type: 'Oasis City', icon: '🏛️', pois: ['Grand bazaar with exotic goods', 'Palace of the merchant prince', 'Sacred spring and gardens', 'Caravanserai for travelers', 'Spice market and tea houses'] },
                { type: 'Nomad Camp', icon: '🏘️', pois: ['Circle of tents', 'Watering station', 'Camel pens', 'Elder\'s pavilion', 'Trading circle'] }
            ],
            water: [
                { type: 'Fishing Village', icon: '⚓', pois: ['Harbor with fishing boats', 'Fish market and smokehouse', 'Net mending area', 'Lighthouse on the point', 'Harbormaster\'s cottage'] },
                { type: 'Port Town', icon: '⚓', pois: ['Busy docks', 'Shipwright\'s yard', 'Sailor\'s tavern', 'Harbor master\'s office', 'Merchant warehouses'] }
            ],
            tundra: [
                { type: 'Fur Trapper Outpost', icon: '🏘️', pois: ['Trading post and supply cabin', 'Fur drying racks', 'Trappers\' common lodge', 'Cold storage shed', 'Guide and tracking station'] },
                { type: 'Ice Fisher Camp', icon: '🏘️', pois: ['Ice fishing huts', 'Smokehouse', 'Community fire pit', 'Tool shed', 'Sled dog kennels'] }
            ],
            jungle: [
                { type: 'Temple City', icon: '🏛️', pois: ['Grand temple ziggurat', 'Monastery gardens', 'Sacred library', 'Pilgrims\' hospice', 'Ritual bath and meditation pools'] },
                { type: 'Jungle Village', icon: '🏘️', pois: ['Treehouse dwellings', 'Elevated platforms', 'Vine bridges', 'Herbalist\'s garden', 'Chief\'s longhouse'] }
            ],
            wasteland: [
                { type: 'Survivor Encampment', icon: '🏚️', pois: ['Makeshift palisade walls', 'Central fire pit and meeting area', 'Scavenging depot', 'Improvised infirmary', 'Watch tower from salvaged ruins'] },
                { type: 'Scavenger Outpost', icon: '🏚️', pois: ['Fortified bunker', 'Salvage yard', 'Water cistern', 'Trading post', 'Sentry positions'] }
            ]
        };

        const options = settlementsByTerrain[terrain] || [
            { type: 'Settlement', icon: '🏛️', pois: ['Town square', 'Local tavern', 'General goods shop', 'Community well', 'Elder\'s hall'] }
        ];

        // Randomly select one settlement type for this terrain
        const settlement = options[Math.floor(Math.random() * options.length)];

        // Randomly select 3-5 points of interest
        const numPOIs = 3 + Math.floor(Math.random() * 3);
        const shuffled = [...settlement.pois].sort(() => Math.random() - 0.5);
        const selectedPOIs = shuffled.slice(0, numPOIs);

        return {
            type: settlement.type,
            icon: settlement.icon,
            pois: selectedPOIs
        };
    }

    /**
     * Erase a hex
     */
    function eraseHex(q, r) {
        const key = hexKey(q, r);
        const hex = builderHexes.get(key);
        if (!hex) return;

        if (hex.terrain !== null) {
            hex.terrain = null;
            hex.revealed = false;
            renderBuilderMap();
            updateStats();
        }
    }

    /**
     * Flood fill algorithm
     */
    function floodFill(q, r, targetTerrain, replacementTerrain) {
        if (targetTerrain === replacementTerrain) return;

        const queue = [{ q, r }];
        const visited = new Set();

        while (queue.length > 0) {
            const { q: cq, r: cr } = queue.shift();
            const key = hexKey(cq, cr);

            if (visited.has(key)) continue;
            visited.add(key);

            const hex = builderHexes.get(key);
            if (!hex || hex.terrain !== targetTerrain) continue;

            hex.terrain = replacementTerrain;
            hex.revealed = true;

            const adjacent = getAdjacentHexes(cq, cr);
            for (const adj of adjacent) {
                const adjKey = hexKey(adj.q, adj.r);
                if (!visited.has(adjKey)) {
                    queue.push(adj);
                }
            }
        }
    }

    /**
     * Set starting position
     */
    function setStartingPosition(q, r) {
        const hex = builderHexes.get(hexKey(q, r));
        if (!hex || !hex.terrain) {
            alert('Starting position must be on a painted hex!');
            return;
        }

        if (hex.terrain === 'water') {
            if (!confirm('Starting on water is unusual. Continue?')) {
                return;
            }
        }

        startingPosition = { q, r };
        renderBuilderMap();
        updateStats();
    }

    /**
     * Render the builder map
     */
    function renderBuilderMap() {
        const mapEl = document.getElementById('builderMap');
        if (!mapEl) return;

        mapEl.innerHTML = '';

        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;

        for (const [key, hex] of builderHexes) {
            const pos = hexToPixel(hex.q, hex.r);
            minX = Math.min(minX, pos.x);
            maxX = Math.max(maxX, pos.x + HEX_WIDTH);
            minY = Math.min(minY, pos.y);
            maxY = Math.max(maxY, pos.y + HEX_HEIGHT);
        }

        for (const [key, hex] of builderHexes) {
            const hexEl = createBuilderHexElement(hex.q, hex.r, hex);
            mapEl.appendChild(hexEl);
        }

        // Calculate the viewport center
        const wrapper = document.getElementById('builderMapWrapper');
        const viewportCenterX = wrapper.clientWidth / 2;
        const viewportCenterY = wrapper.clientHeight / 2;

        // Calculate offset to center all hexes
        const offsetX = viewportCenterX - (minX + maxX) / 2;
        const offsetY = viewportCenterY - (minY + maxY) / 2;

        mapEl.style.transform = `translate(${mapPan.x + offsetX}px, ${mapPan.y + offsetY}px) scale(${mapZoom})`;
    }

    /**
     * Update stats display
     */
    function updateStats() {
        const paintedCount = Array.from(builderHexes.values()).filter(h => h.terrain !== null).length;
        document.getElementById('hexesPainted').textContent = paintedCount;
        document.getElementById('startingHexCoords').textContent = `(${startingPosition.q}, ${startingPosition.r})`;
    }

    /**
     * Set current brush terrain
     */
    function setCurrentBrush(terrain) {
        currentBrush = terrain;

        // Update UI
        document.querySelectorAll('.terrain-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.terrain === terrain);
        });
    }

    /**
     * Set current tool
     */
    function setBuilderTool(tool) {
        builderTool = tool;

        // Update UI
        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tool === tool);
        });
    }

    /**
     * Zoom builder map
     */
    window.zoomBuilderMap = function(factor) {
        mapZoom = Math.max(0.3, Math.min(2, mapZoom * factor));
        renderBuilderMap();
    };

    /**
     * Center builder map
     */
    window.centerBuilderMap = function() {
        mapPan = { x: 0, y: 0 };
        renderBuilderMap();
    };

    /**
     * Clear builder map
     */
    window.clearBuilderMap = function() {
        if (!confirm('Clear all painted hexes? This cannot be undone.')) {
            return;
        }

        for (const [key, hex] of builderHexes) {
            hex.terrain = null;
            hex.revealed = false;
        }

        startingPosition = { q: 0, r: 0 };
        renderBuilderMap();
        updateStats();
    };

    /**
     * Preview template
     */
    window.previewTemplate = function() {
        alert('Preview feature coming soon!\nThis will show how the map looks in the explorer.');
    };

    /**
     * Get terrain counts
     */
    function getTerrainCounts() {
        const counts = {};
        for (const hex of builderHexes.values()) {
            if (hex.terrain) {
                counts[hex.terrain] = (counts[hex.terrain] || 0) + 1;
            }
        }
        return counts;
    }

    /**
     * Save template
     */
    window.saveTemplate = function() {
        // Check if user is logged in
        if (!hexgrinderData || !hexgrinderData.isLoggedIn) {
            alert('Please log in to save templates.');
            window.location.href = hexgrinderData.loginUrl;
            return;
        }

        // Validate: at least one hex painted
        const paintedHexes = Array.from(builderHexes.entries())
            .filter(([key, hex]) => hex.terrain !== null);

        if (paintedHexes.length === 0) {
            alert('Paint at least one hex before saving!');
            return;
        }

        // Check starting position is valid
        const startHex = builderHexes.get(hexKey(startingPosition.q, startingPosition.r));
        if (!startHex || !startHex.terrain) {
            alert('Starting position must be on a painted hex!\nAlt+Click on a hex to set starting position.');
            return;
        }

        // Open save modal
        const mapName = document.getElementById('templateMapName').value.trim();
        document.getElementById('saveTemplateNameInput').value = mapName || '';
        document.getElementById('saveTemplateModal').classList.add('active');
        document.getElementById('saveTemplateNameInput').focus();
    };

    /**
     * Close save template modal
     */
    window.closeSaveTemplateModal = function() {
        document.getElementById('saveTemplateModal').classList.remove('active');
    };

    /**
     * Confirm and perform save
     */
    window.confirmSaveTemplate = function() {
        const mapName = document.getElementById('saveTemplateNameInput').value.trim();
        const isPublic = document.getElementById('templatePublicCheckbox').checked;

        if (!mapName) {
            alert('Please enter a template name.');
            return;
        }

        // Prepare template data
        const paintedHexes = Array.from(builderHexes.entries())
            .filter(([key, hex]) => hex.terrain !== null);

        const templateData = {
            version: '2.1',
            map_type: 'template',
            is_template: true,
            hexes: paintedHexes,
            currentPosition: startingPosition,
            templateMetadata: {
                gridSize: { width: gridSize, height: gridSize },
                startingPosition: startingPosition,
                totalHexes: paintedHexes.length,
                terrainCounts: getTerrainCounts()
            },
            biomeSet: document.getElementById('templateBiomeSet').value,
            expeditionStarted: false,
            hexesRevealed: 0,
            hexesExplored: 0,
            travelLog: [],
            partyNotes: '',
            mapPan: { x: 0, y: 0 },
            mapZoom: 1
        };

        // Save via AJAX
        const saveBtn = document.querySelector('#saveTemplateBtn');
        saveBtn.disabled = true;
        saveBtn.textContent = '💾 Saving...';

        jQuery.post(hexgrinderData.ajaxUrl, {
            action: 'hexgrinder_save_template',
            nonce: hexgrinderData.nonce,
            template_id: templateId || '',
            map_name: mapName,
            map_data: JSON.stringify(templateData),
            is_public: isPublic ? 1 : 0
        })
        .done((response) => {
            if (response.success) {
                templateId = response.data.template_id;

                // Update URL if new template
                if (!templateId) {
                    const newUrl = new URL(window.location);
                    newUrl.searchParams.set('template_id', templateId);
                    window.history.replaceState({}, '', newUrl);
                }

                alert('Template saved successfully!');
                closeSaveTemplateModal();

                // Update template name in header
                const nameEl = document.getElementById('currentTemplateName');
                if (nameEl) {
                    nameEl.textContent = mapName;
                }
            } else {
                alert(response.data.message || 'Failed to save template.');
            }
        })
        .fail((error) => {
            console.error('Save failed:', error);
            alert('Failed to save template. Please try again.');
        })
        .always(() => {
            saveBtn.disabled = false;
            saveBtn.textContent = '💾 Save Template';
        });
    };

    /**
     * Load preloaded template data
     */
    function loadPreloadedTemplate() {
        if (!window.hexgrinderPreloadTemplate) {
            return;
        }

        const template = window.hexgrinderPreloadTemplate;

        // Restore hexes
        if (template.hexes && Array.isArray(template.hexes)) {
            for (const [key, hexData] of template.hexes) {
                const hex = builderHexes.get(key);
                if (hex) {
                    hex.terrain = hexData.terrain;
                    hex.revealed = hexData.revealed;
                    hex.dungeon = hexData.dungeon || null;
                    hex.hasSettlement = hexData.hasSettlement || false;
                    hex.settlementType = hexData.settlementType || null;
                    hex.settlementIcon = hexData.settlementIcon || null;
                    hex.note = hexData.note || '';
                }
            }
        }

        // Restore starting position
        if (template.currentPosition || template.templateMetadata?.startingPosition) {
            startingPosition = template.currentPosition || template.templateMetadata.startingPosition;
        }

        // Restore biome
        if (template.biomeSet) {
            document.getElementById('templateBiomeSet').value = template.biomeSet;
        }

        renderBuilderMap();
        updateStats();

        console.log('Template loaded from preload data');
    }

    /**
     * Setup map dragging
     */
    function setupMapDragging() {
        const wrapper = document.getElementById('builderMapWrapper');
        if (!wrapper) return;

        wrapper.addEventListener('mousedown', (e) => {
            // Right-click (button 2) for dragging
            if (e.button === 2) {
                e.preventDefault();
                isDragging = true;
                dragStart = { x: e.clientX - mapPan.x, y: e.clientY - mapPan.y };
                wrapper.style.cursor = 'grabbing';
            }
        });

        // Prevent context menu on wrapper
        wrapper.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            e.preventDefault();
            mapPan.x = e.clientX - dragStart.x;
            mapPan.y = e.clientY - dragStart.y;
            renderBuilderMap();
        });

        document.addEventListener('mouseup', () => {
            isDragging = false;
            isPainting = false;
            if (wrapper) wrapper.style.cursor = 'default';
        });

        // Mouse wheel zoom
        wrapper.addEventListener('wheel', (e) => {
            e.preventDefault();
            const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
            zoomBuilderMap(zoomFactor);
        }, { passive: false });
    }

    /**
     * Setup keyboard shortcuts
     * Note: Terrain and tool hotkeys have been removed to prevent accidental changes
     */
    function setupKeyboardShortcuts() {
        // Keyboard shortcuts disabled - use mouse/click to select tools and terrain
        // Alt+click and Ctrl+click shortcuts still work via event handlers on hexes
    }

    /**
     * Open hex details modal
     */
    function openHexDetailsModal(q, r) {
        const hex = builderHexes.get(hexKey(q, r));
        if (!hex) return;

        currentEditingHex = { q, r };

        // Populate modal
        document.getElementById('hexDetailsCoords').textContent = `(${q}, ${r})`;
        const dungeonCheckbox = document.getElementById('hexHasDungeon');
        dungeonCheckbox.checked = !!hex.dungeon;
        document.getElementById('hexHasSettlement').checked = hex.hasSettlement;
        document.getElementById('hexNoteInput').value = hex.note || '';

        // Show/hide edit dungeon button
        const editDungeonBtn = document.getElementById('editDungeonBtn');
        if (editDungeonBtn) {
            editDungeonBtn.style.display = hex.dungeon ? 'inline-block' : 'none';
        }

        // Add event listener to dungeon checkbox to show/hide edit button
        dungeonCheckbox.onchange = function() {
            if (editDungeonBtn) {
                editDungeonBtn.style.display = this.checked ? 'inline-block' : 'none';
            }
        };

        // Show modal
        document.getElementById('hexDetailsModal').classList.add('active');
        document.getElementById('hexNoteInput').focus();
    }

    /**
     * Edit dungeon from hex details modal
     */
    window.editDungeonFromDetails = function() {
        if (!currentEditingHex) {
            console.error('No hex selected for dungeon editing');
            return;
        }
        const { q, r } = currentEditingHex;
        closeHexDetailsModal();
        openDungeonEditorModal(q, r);
    };

    /**
     * Close hex details modal
     */
    window.closeHexDetailsModal = function() {
        document.getElementById('hexDetailsModal').classList.remove('active');
        currentEditingHex = null;
    };

    /**
     * Save hex details
     */
    window.saveHexDetails = function() {
        if (!currentEditingHex) return;

        const hex = builderHexes.get(hexKey(currentEditingHex.q, currentEditingHex.r));
        if (!hex) return;

        // Update hex data
        const hasDungeon = document.getElementById('hexHasDungeon').checked;

        // Generate dungeon if needed
        if (hasDungeon && !hex.dungeon) {
            // Generate a real dungeon using the dungeon generator if available
            if (typeof window.generateDungeon === 'function') {
                hex.dungeon = window.generateDungeon(currentEditingHex.q, currentEditingHex.r);
            } else {
                // Fallback: create basic dungeon structure
                hex.dungeon = {
                    name: 'Unexplored Dungeon',
                    rooms: [],
                    corridors: [],
                    entranceRoom: 0
                };
            }
        } else if (!hasDungeon) {
            hex.dungeon = null;
        }

        const hasSettlement = document.getElementById('hexHasSettlement').checked;
        if (hasSettlement && !hex.hasSettlement) {
            // Adding a settlement - open settlement selection modal
            // Save coordinates before closing modal (which clears currentEditingHex)
            const { q, r } = currentEditingHex;
            closeHexDetailsModal();
            openSettlementSelectionModal(q, r);
            return;
        } else if (!hasSettlement) {
            // Removing a settlement
            hex.hasSettlement = false;
            hex.settlementType = null;
            hex.settlementIcon = null;
        }

        hex.note = document.getElementById('hexNoteInput').value.trim();

        // Re-render map
        renderBuilderMap();

        // Close modal
        closeHexDetailsModal();
    };

    /**
     * Get all settlement options for a terrain type
     */
    function getSettlementOptionsForTerrain(terrain) {
        const settlementsByTerrain = {
            plains: [
                { type: 'Farming Village', icon: '🏘️', pois: ['Village green with weekly market', 'Modest shrine to the harvest god', 'Miller\'s windmill on the hill', 'Village elder\'s longhouse', 'Community well and gathering place'] },
                { type: 'Trading Post', icon: '🏛️', pois: ['Merchant guild hall', 'Caravan stable', 'General store', 'Traveler\'s inn', 'Town square'] }
            ],
            forest: [
                { type: 'Lumber Camp', icon: '🪓', pois: ['Sawmill by the river', 'Foreman\'s lodge', 'Workers\' bunkhouse', 'Tool shed and supply depot', 'Log yard and loading area'] },
                { type: 'Hunter\'s Lodge', icon: '🏘️', pois: ['Main lodge with trophy room', 'Smokehouse for game', 'Tanning racks', 'Supply cache', 'Woodland shrine'] }
            ],
            hills: [
                { type: 'Mining Town', icon: '⛏️', pois: ['Main mine entrance', 'Company store and trade post', 'Smelting works', 'Miners\' tavern', 'Superintendent\'s office'] },
                { type: 'Hill Fort', icon: '🏰', pois: ['Stone fortifications', 'Garrison barracks', 'Armory', 'Watchtower', 'Commander\'s quarters'] }
            ],
            mountains: [
                { type: 'Dwarven Stronghold', icon: '🏰', pois: ['Great hall carved from stone', 'Forge district with master smiths', 'Deep mines extending far below', 'Ancestral vault and treasury', 'Gate house with stout defenses'] },
                { type: 'Mountain Monastery', icon: '🏛️', pois: ['Ancient temple', 'Meditation gardens', 'Library of sacred texts', 'Pilgrim hostel', 'Prayer halls'] }
            ],
            swamp: [
                { type: 'Stilt Village', icon: '🏘️', pois: ['Central platform marketplace', 'Fisherman\'s cooperative', 'Elder\'s raised dwelling', 'Reed boat docks', 'Waterproof storage houses'] },
                { type: 'Marsh Outpost', icon: '🏚️', pois: ['Elevated watch platform', 'Supply depot', 'Healer\'s hut', 'Boat landing', 'Warning beacon'] }
            ],
            desert: [
                { type: 'Oasis City', icon: '🏛️', pois: ['Grand bazaar with exotic goods', 'Palace of the merchant prince', 'Sacred spring and gardens', 'Caravanserai for travelers', 'Spice market and tea houses'] },
                { type: 'Nomad Camp', icon: '🏘️', pois: ['Circle of tents', 'Watering station', 'Camel pens', 'Elder\'s pavilion', 'Trading circle'] }
            ],
            water: [
                { type: 'Fishing Village', icon: '⚓', pois: ['Harbor with fishing boats', 'Fish market and smokehouse', 'Net mending area', 'Lighthouse on the point', 'Harbormaster\'s cottage'] },
                { type: 'Port Town', icon: '⚓', pois: ['Busy docks', 'Shipwright\'s yard', 'Sailor\'s tavern', 'Harbor master\'s office', 'Merchant warehouses'] }
            ],
            tundra: [
                { type: 'Fur Trapper Outpost', icon: '🏘️', pois: ['Trading post and supply cabin', 'Fur drying racks', 'Trappers\' common lodge', 'Cold storage shed', 'Guide and tracking station'] },
                { type: 'Ice Fisher Camp', icon: '🏘️', pois: ['Ice fishing huts', 'Smokehouse', 'Community fire pit', 'Tool shed', 'Sled dog kennels'] }
            ],
            jungle: [
                { type: 'Temple City', icon: '🏛️', pois: ['Grand temple ziggurat', 'Monastery gardens', 'Sacred library', 'Pilgrims\' hospice', 'Ritual bath and meditation pools'] },
                { type: 'Jungle Village', icon: '🏘️', pois: ['Treehouse dwellings', 'Elevated platforms', 'Vine bridges', 'Herbalist\'s garden', 'Chief\'s longhouse'] }
            ],
            wasteland: [
                { type: 'Survivor Encampment', icon: '🏚️', pois: ['Makeshift palisade walls', 'Central fire pit and meeting area', 'Scavenging depot', 'Improvised infirmary', 'Watch tower from salvaged ruins'] },
                { type: 'Scavenger Outpost', icon: '🏚️', pois: ['Fortified bunker', 'Salvage yard', 'Water cistern', 'Trading post', 'Sentry positions'] }
            ]
        };

        return settlementsByTerrain[terrain] || [
            { type: 'Settlement', icon: '🏛️', pois: ['Town square', 'Local tavern', 'General goods shop', 'Community well', 'Elder\'s hall'] }
        ];
    }

    /**
     * Open settlement selection modal
     */
    function openSettlementSelectionModal(q, r) {
        const hex = builderHexes.get(hexKey(q, r));
        if (!hex || !hex.terrain) return;

        currentEditingHex = { q, r };

        const modal = document.getElementById('settlementSelectionModal');
        const terrainTypeEl = document.getElementById('settlementTerrainType');
        const gridEl = document.getElementById('settlementTypeGrid');

        // Display terrain type
        const terrainData = TERRAIN_TYPES[hex.terrain];
        if (terrainTypeEl) {
            terrainTypeEl.textContent = terrainData ? `${terrainData.icon} ${terrainData.name}` : hex.terrain;
        }

        // Get settlement options for this terrain
        const settlements = getSettlementOptionsForTerrain(hex.terrain);

        // Populate grid
        if (gridEl) {
            gridEl.innerHTML = settlements.map((settlement, index) => {
                const poisHtml = settlement.pois.slice(0, 3).map(poi => `<li>${poi}</li>`).join('');
                return `
                    <div class="settlement-type-card" onclick="selectSettlement(${q}, ${r}, ${index}, '${hex.terrain}')">
                        <div class="settlement-type-header">
                            <div class="settlement-type-icon">${settlement.icon}</div>
                            <div class="settlement-type-name">${settlement.type}</div>
                        </div>
                        <div class="settlement-type-pois">
                            <div class="settlement-type-pois-title">Points of Interest:</div>
                            <ul>${poisHtml}</ul>
                        </div>
                    </div>
                `;
            }).join('');
        }

        // Show modal
        if (modal) {
            modal.classList.add('active');
        }
    }

    /**
     * Select a settlement type
     */
    window.selectSettlement = function(q, r, settlementIndex, terrain) {
        const hex = builderHexes.get(hexKey(q, r));
        if (!hex) return;

        const settlements = getSettlementOptionsForTerrain(terrain);
        const settlement = settlements[settlementIndex];

        if (settlement) {
            hex.hasSettlement = true;
            hex.settlementType = settlement.type;
            hex.settlementIcon = settlement.icon;

            // Create note with settlement details
            const poisText = settlement.pois.map((poi, i) => `${i + 1}. ${poi}`).join('\n');
            hex.note = `--- Settlement: ${settlement.type} ---\nPoints of Interest:\n${poisText}\n\n--- Your Notes ---\n`;
        }

        // Re-render map
        renderBuilderMap();

        // Close modal
        closeSettlementSelectionModal();
    };

    /**
     * Close settlement selection modal
     */
    window.closeSettlementSelectionModal = function() {
        const modal = document.getElementById('settlementSelectionModal');
        if (modal) {
            modal.classList.remove('active');
        }
        currentEditingHex = null;
    };

    /**
     * Dungeon Editor
     */
    let currentEditingDungeon = null;
    let dungeonEditorHexRef = null;
    let selectedRoom = null;
    let isDraggingRoom = false;
    let draggedRoom = null;
    let dragStartPos = { x: 0, y: 0 };
    let roomDragOffset = { x: 0, y: 0 };
    let currentEditingRoomId = null;
    let firstSelectedRoomForCorridor = null;
    let dungeonEditorMode = 'move'; // 'move' or 'connect'
    let isDrawingCorridor = false;
    let corridorStartRoom = null;
    let tempCorridorLine = null;
    let dungeonZoom = 1.0;
    let dungeonPanX = 0;
    let dungeonPanY = 0;
    let isPanningDungeon = false;
    let panStartX = 0;
    let panStartY = 0;

    // Right-click tracking for quick click vs drag
    let roomRightClickStart = null;
    let roomRightClickRoom = null;
    const ROOM_RIGHT_CLICK_THRESHOLD = 200; // ms for quick click
    const ROOM_RIGHT_CLICK_MOVE_THRESHOLD = 5; // pixels

    // Left-click hold tracking for connect mode
    let roomLeftHoldTimer = null;
    let roomLeftHoldRoom = null;
    const ROOM_LEFT_HOLD_THRESHOLD = 300; // ms to activate connect mode

    // Memory optimization: requestAnimationFrame-based render debouncing
    let dungeonRenderPending = false;

    function requestDungeonRender() {
        if (dungeonRenderPending) return;
        dungeonRenderPending = true;
        requestAnimationFrame(() => {
            dungeonRenderPending = false;
            renderDungeonEditor();
        });
    }

    /**
     * Set dungeon editor mode
     */
    window.setDungeonEditorMode = function(mode) {
        dungeonEditorMode = mode;

        // Update button states
        const moveBtn = document.getElementById('moveRoomsBtn');
        const connectBtn = document.getElementById('connectRoomsBtn');
        const editBtn = document.getElementById('editRoomBtn');

        if (moveBtn && connectBtn && editBtn) {
            moveBtn.classList.remove('active');
            connectBtn.classList.remove('active');
            editBtn.classList.remove('active');

            if (mode === 'move') {
                moveBtn.classList.add('active');
            } else if (mode === 'connect') {
                connectBtn.classList.add('active');
            } else if (mode === 'edit') {
                editBtn.classList.add('active');
            }
        }

        // Reset any active operations
        isDraggingRoom = false;
        isDrawingCorridor = false;
        draggedRoom = null;
        corridorStartRoom = null;
        firstSelectedRoomForCorridor = null;

        // Remove temp corridor line if exists
        if (tempCorridorLine && tempCorridorLine.parentNode) {
            tempCorridorLine.parentNode.removeChild(tempCorridorLine);
            tempCorridorLine = null;
        }

        renderDungeonEditor();
    };

    /**
     * Open dungeon editor modal
     */
    function openDungeonEditorModal(q, r) {
        const hex = builderHexes.get(hexKey(q, r));
        if (!hex || !hex.terrain) return;

        dungeonEditorHexRef = { q, r };

        // Generate dungeon if it doesn't exist
        if (!hex.dungeon) {
            if (typeof window.generateDungeon === 'function') {
                hex.dungeon = window.generateDungeon(q, r);
            } else {
                hex.dungeon = {
                    name: 'Unexplored Dungeon',
                    hexQ: q,
                    hexR: r,
                    rooms: [],
                    corridors: [],
                    currentRoom: 0,
                    totalRooms: 0
                };
            }
        }

        currentEditingDungeon = hex.dungeon;

        // Reset mode to 'move'
        dungeonEditorMode = 'move';

        // Reset zoom and pan
        dungeonZoom = 1.0;
        dungeonPanX = 0;
        dungeonPanY = 0;

        // Populate modal
        document.getElementById('dungeonEditorName').value = currentEditingDungeon.name || '';
        updateDungeonEditorStats();
        renderDungeonEditor();

        // Show modal
        document.getElementById('dungeonEditorModal').classList.add('active');

        // Ensure mode buttons are in correct state
        window.setDungeonEditorMode('move');

        // Add zoom and pan event listeners
        setupDungeonEditorListeners();
    }

    /**
     * Close dungeon editor modal
     */
    window.closeDungeonEditorModal = function() {
        document.getElementById('dungeonEditorModal').classList.remove('active');
        currentEditingDungeon = null;
        dungeonEditorHexRef = null;
    };

    /**
     * Update dungeon editor stats
     */
    function updateDungeonEditorStats() {
        if (!currentEditingDungeon) return;

        document.getElementById('dungeonRoomCount').textContent = currentEditingDungeon.rooms.length;
        const entranceRoom = currentEditingDungeon.rooms.find(r => r.isEntrance);
        document.getElementById('dungeonEntranceRoom').textContent = entranceRoom ? `Room ${entranceRoom.id + 1}` : 'None';
    }

    /**
     * Render dungeon in editor
     */
    function renderDungeonEditor() {
        if (!currentEditingDungeon) return;

        const dungeonMap = document.getElementById('dungeonEditorMap');
        if (!dungeonMap) return;

        dungeonMap.innerHTML = '';

        const mapWrapper = document.querySelector('.dungeon-editor-map-wrapper');
        const wrapperWidth = mapWrapper ? mapWrapper.clientWidth : 750;
        const wrapperHeight = mapWrapper ? mapWrapper.clientHeight : 400;

        const spacing = 80 * dungeonZoom;
        const gridSize = 8; // 8x8 grid of possible room positions
        const roomSize = 60 * dungeonZoom;

        // Center the grid with pan offset
        const gridWidth = gridSize * spacing;
        const gridHeight = gridSize * spacing;
        const offsetX = (wrapperWidth - gridWidth) / 2 + dungeonPanX;
        const offsetY = (wrapperHeight - gridHeight) / 2 + dungeonPanY;

        // Track occupied grid positions
        const occupiedPositions = new Set();
        for (const room of currentEditingDungeon.rooms) {
            occupiedPositions.add(`${room.gridX},${room.gridY}`);
        }

        // Render grid cells
        for (let gridX = 0; gridX < gridSize; gridX++) {
            for (let gridY = 0; gridY < gridSize; gridY++) {
                const gridCell = document.createElement('div');
                gridCell.className = 'dungeon-editor-grid-cell';

                const isOccupied = occupiedPositions.has(`${gridX},${gridY}`);
                if (isOccupied) {
                    gridCell.classList.add('occupied');
                }

                gridCell.style.left = (gridX * spacing + offsetX) + 'px';
                gridCell.style.top = (gridY * spacing + offsetY) + 'px';
                gridCell.style.width = roomSize + 'px';
                gridCell.style.height = roomSize + 'px';

                dungeonMap.appendChild(gridCell);
            }
        }

        // Render corridors
        for (const corridor of currentEditingDungeon.corridors) {
            const fromRoom = currentEditingDungeon.rooms[corridor.from];
            const toRoom = currentEditingDungeon.rooms[corridor.to];
            if (!fromRoom || !toRoom) continue;

            const corridorEl = document.createElement('div');
            corridorEl.className = 'dungeon-editor-corridor';

            const fromCenterX = fromRoom.gridX * spacing + offsetX + roomSize / 2;
            const fromCenterY = fromRoom.gridY * spacing + offsetY + roomSize / 2;
            const toCenterX = toRoom.gridX * spacing + offsetX + roomSize / 2;
            const toCenterY = toRoom.gridY * spacing + offsetY + roomSize / 2;

            if (fromRoom.gridX === toRoom.gridX) {
                corridorEl.classList.add('vertical');
                corridorEl.style.left = (fromCenterX - 1.5) + 'px';
                corridorEl.style.top = Math.min(fromCenterY, toCenterY) + 'px';
                corridorEl.style.height = Math.abs(toCenterY - fromCenterY) + 'px';
            } else {
                corridorEl.classList.add('horizontal');
                corridorEl.style.left = Math.min(fromCenterX, toCenterX) + 'px';
                corridorEl.style.top = (fromCenterY - 1.5) + 'px';
                corridorEl.style.width = Math.abs(toCenterX - fromCenterX) + 'px';
            }

            dungeonMap.appendChild(corridorEl);
        }

        // Render rooms
        for (const room of currentEditingDungeon.rooms) {
            const roomEl = document.createElement('div');
            roomEl.className = 'dungeon-editor-room';
            roomEl.dataset.roomId = room.id;

            if (room.isEntrance) {
                roomEl.classList.add('entrance');
            }

            if (selectedRoom && selectedRoom.id === room.id) {
                roomEl.classList.add('selected');
            }

            // Add connect mode class if in connect mode
            if (dungeonEditorMode === 'connect') {
                roomEl.classList.add('connect-mode');
            }

            // Highlight if this is the corridor start room
            if (corridorStartRoom && corridorStartRoom.id === room.id) {
                roomEl.classList.add('connect-source');
            }

            roomEl.style.left = (room.gridX * spacing + offsetX) + 'px';
            roomEl.style.top = (room.gridY * spacing + offsetY) + 'px';
            roomEl.style.width = roomSize + 'px';
            roomEl.style.height = roomSize + 'px';

            // Display room icon or number
            if (room.isEntrance) {
                roomEl.textContent = '🚪';
            } else if (room.content && room.content.icon) {
                roomEl.textContent = room.content.icon;
            } else {
                roomEl.textContent = room.id + 1;
            }

            roomEl.title = `Room ${room.id + 1}${room.isEntrance ? ' (Entrance)' : ''}`;

            // Click handler
            roomEl.addEventListener('click', (e) => {
                // If we were holding for connect mode, don't process click
                if (roomLeftHoldTimer === null && isDrawingCorridor) {
                    e.stopPropagation();
                    return;
                }

                if (e.ctrlKey || e.metaKey) {
                    // Ctrl+click to toggle entrance (works in all modes)
                    toggleRoomEntrance(room.id);
                } else if (dungeonEditorMode === 'move') {
                    // In move mode, click to select
                    selectDungeonRoom(room.id);
                } else if (dungeonEditorMode === 'edit') {
                    // In edit mode, click to open room details
                    openRoomDetailModal(room.id);
                }
                e.stopPropagation();
            });

            // Double-click to edit details (works in both modes)
            roomEl.addEventListener('dblclick', (e) => {
                e.stopPropagation();
                openRoomDetailModal(room.id);
            });

            // Mouse down for mode-specific dragging
            roomEl.addEventListener('mousedown', (e) => {
                if (e.button === 0 && !e.ctrlKey && !e.metaKey) {
                    if (dungeonEditorMode === 'move') {
                        startRoomDrag(room, e);

                        // Start hold timer for connect mode activation
                        roomLeftHoldRoom = room;
                        roomLeftHoldTimer = setTimeout(() => {
                            // Activate connect mode after holding
                            if (roomLeftHoldRoom && !isDraggingRoom) {
                                // Cancel room drag
                                isDraggingRoom = false;
                                draggedRoom = null;

                                // Start corridor drag
                                isDrawingCorridor = true;
                                corridorStartRoom = roomLeftHoldRoom;

                                // Add visual feedback
                                const roomEls = document.querySelectorAll('.dungeon-editor-room');
                                roomEls.forEach(el => el.classList.add('connect-mode'));
                                const sourceEl = document.querySelector(`.dungeon-editor-room[data-room-id="${roomLeftHoldRoom.id}"]`);
                                if (sourceEl) {
                                    sourceEl.classList.add('connect-source');
                                }
                            }
                            roomLeftHoldTimer = null;
                        }, ROOM_LEFT_HOLD_THRESHOLD);
                    } else if (dungeonEditorMode === 'connect') {
                        startCorridorDrag(room, e);
                    }
                    // In edit mode, do nothing on mousedown (handled by click)
                }
            });

            // Right-click on room for quick details or start pan
            roomEl.addEventListener('mousedown', (e) => {
                if (e.button === 2) {
                    e.preventDefault();
                    e.stopPropagation();

                    roomRightClickStart = {
                        time: Date.now(),
                        x: e.clientX,
                        y: e.clientY
                    };
                    roomRightClickRoom = room;

                    // Also start panning in case it's a drag
                    isPanningDungeon = true;
                    panStartX = e.clientX - dungeonPanX;
                    panStartY = e.clientY - dungeonPanY;
                }
            });

            roomEl.addEventListener('mouseup', (e) => {
                if (e.button === 2 && roomRightClickStart && roomRightClickRoom) {
                    e.preventDefault();
                    e.stopPropagation();

                    const elapsed = Date.now() - roomRightClickStart.time;
                    const dx = Math.abs(e.clientX - roomRightClickStart.x);
                    const dy = Math.abs(e.clientY - roomRightClickStart.y);

                    // If quick click with minimal movement, open room details
                    if (elapsed < ROOM_RIGHT_CLICK_THRESHOLD &&
                        dx < ROOM_RIGHT_CLICK_MOVE_THRESHOLD &&
                        dy < ROOM_RIGHT_CLICK_MOVE_THRESHOLD) {
                        openRoomDetailModal(roomRightClickRoom.id);
                    }

                    roomRightClickStart = null;
                    roomRightClickRoom = null;
                    isPanningDungeon = false;
                }
            });

            dungeonMap.appendChild(roomEl);
        }

        // Add mouse move and up handlers to map wrapper (reuse mapWrapper from above)
        if (mapWrapper) {
            mapWrapper.onmousemove = handleMouseMove;
            mapWrapper.onmouseup = handleMouseUp;
        }
    }

    /**
     * Regenerate dungeon layout
     */
    window.regenerateDungeonLayout = function() {
        if (!dungeonEditorHexRef || !currentEditingDungeon) return;

        if (!confirm('Regenerate dungeon layout? This will create a new random layout.')) {
            return;
        }

        const { q, r } = dungeonEditorHexRef;

        // Generate new dungeon
        if (typeof window.generateDungeon === 'function') {
            currentEditingDungeon = window.generateDungeon(q, r);

            // Preserve custom name if set
            const customName = document.getElementById('dungeonEditorName').value.trim();
            if (customName) {
                currentEditingDungeon.name = customName;
            }

            // Update hex reference
            const hex = builderHexes.get(hexKey(q, r));
            if (hex) {
                hex.dungeon = currentEditingDungeon;
            }
        }

        updateDungeonEditorStats();
        renderDungeonEditor();
    };

    /**
     * Add a new room to the dungeon
     */
    window.addDungeonRoom = function() {
        if (!currentEditingDungeon) return;

        const roomSize = 60;
        const spacing = 80;

        // Find an available grid position
        const gridSize = 4;
        const usedPositions = new Set();
        for (const room of currentEditingDungeon.rooms) {
            usedPositions.add(`${room.gridX},${room.gridY}`);
        }

        // Try to find adjacent position to existing rooms
        let newGridX = 0, newGridY = 0;
        let found = false;

        for (const room of currentEditingDungeon.rooms) {
            const adjacentPositions = [
                { x: room.gridX + 1, y: room.gridY },
                { x: room.gridX - 1, y: room.gridY },
                { x: room.gridX, y: room.gridY + 1 },
                { x: room.gridX, y: room.gridY - 1 }
            ];

            for (const pos of adjacentPositions) {
                const posKey = `${pos.x},${pos.y}`;
                if (!usedPositions.has(posKey) && pos.x >= 0 && pos.x < gridSize && pos.y >= 0 && pos.y < gridSize) {
                    newGridX = pos.x;
                    newGridY = pos.y;
                    found = true;
                    break;
                }
            }
            if (found) break;
        }

        if (!found) {
            alert('No available adjacent positions for new room!');
            return;
        }

        // Create new room
        const newRoom = {
            id: currentEditingDungeon.rooms.length,
            gridX: newGridX,
            gridY: newGridY,
            x: newGridX * spacing,
            y: newGridY * spacing,
            width: roomSize,
            height: roomSize,
            explored: false,
            current: false,
            isEntrance: false,
            encounter: null,
            difficulty: 'medium',
            description: '',
            note: '',
            content: { icon: '❓', type: 'medium' }
        };

        currentEditingDungeon.rooms.push(newRoom);
        currentEditingDungeon.totalRooms = currentEditingDungeon.rooms.length;

        updateDungeonEditorStats();
        renderDungeonEditor();
    };

    /**
     * Select a dungeon room
     */
    function selectDungeonRoom(roomId) {
        const room = currentEditingDungeon.rooms.find(r => r.id === roomId);
        if (!room) return;

        selectedRoom = room;
        firstSelectedRoomForCorridor = null; // Reset corridor selection

        renderDungeonEditor();
    }

    /**
     * Toggle room entrance status
     */
    function toggleRoomEntrance(roomId) {
        const room = currentEditingDungeon.rooms.find(r => r.id === roomId);
        if (!room) return;

        // Remove entrance status from all rooms
        for (const r of currentEditingDungeon.rooms) {
            r.isEntrance = false;
        }

        // Set this room as entrance
        room.isEntrance = true;

        updateDungeonEditorStats();
        renderDungeonEditor();
    }

    /**
     * Handle corridor toggle (Shift+click two rooms)
     */
    function handleCorridorToggle(roomId) {
        if (!firstSelectedRoomForCorridor) {
            // First room selected
            firstSelectedRoomForCorridor = roomId;
            const room = currentEditingDungeon.rooms.find(r => r.id === roomId);
            if (room) {
                console.log(`Selected room ${roomId + 1} for corridor. Shift+click another room to connect.`);
            }
        } else {
            // Second room selected - toggle corridor
            if (firstSelectedRoomForCorridor === roomId) {
                // Same room clicked twice - cancel
                firstSelectedRoomForCorridor = null;
                return;
            }

            toggleCorridor(firstSelectedRoomForCorridor, roomId);
            firstSelectedRoomForCorridor = null;
        }
    }

    /**
     * Toggle corridor between two rooms
     */
    function toggleCorridor(fromRoomId, toRoomId) {
        // Check if corridor already exists
        const existingIndex = currentEditingDungeon.corridors.findIndex(c =>
            (c.from === fromRoomId && c.to === toRoomId) ||
            (c.from === toRoomId && c.to === fromRoomId)
        );

        if (existingIndex >= 0) {
            // Remove corridor
            currentEditingDungeon.corridors.splice(existingIndex, 1);
        } else {
            // Add corridor
            currentEditingDungeon.corridors.push({
                from: fromRoomId,
                to: toRoomId,
                explored: false
            });
        }

        renderDungeonEditor();
    }

    /**
     * Start room drag (Move Rooms mode)
     */
    function startRoomDrag(room, e) {
        isDraggingRoom = true;
        draggedRoom = room;
        selectedRoom = room;

        dragStartPos = { gridX: room.gridX, gridY: room.gridY };
        e.stopPropagation();
    }

    /**
     * Handle room drag (Move Rooms mode)
     */
    function handleRoomDrag(e) {
        if (!isDraggingRoom || !draggedRoom) return;

        const mapWrapper = document.querySelector('.dungeon-editor-map-wrapper');
        if (!mapWrapper) return;

        const rect = mapWrapper.getBoundingClientRect();
        const spacing = 80 * dungeonZoom;
        const gridSize = 8;

        // Calculate grid offset with zoom and pan
        const wrapperWidth = mapWrapper.clientWidth;
        const wrapperHeight = mapWrapper.clientHeight;
        const gridWidth = gridSize * spacing;
        const gridHeight = gridSize * spacing;
        const offsetX = (wrapperWidth - gridWidth) / 2 + dungeonPanX;
        const offsetY = (wrapperHeight - gridHeight) / 2 + dungeonPanY;

        // Calculate mouse position relative to map
        const mouseX = e.clientX - rect.left - offsetX;
        const mouseY = e.clientY - rect.top - offsetY;

        // Calculate grid position
        let newGridX = Math.round(mouseX / spacing);
        let newGridY = Math.round(mouseY / spacing);

        // Constrain to grid bounds
        newGridX = Math.max(0, Math.min(newGridX, gridSize - 1));
        newGridY = Math.max(0, Math.min(newGridY, gridSize - 1));

        // Check if position is occupied by another room
        const isOccupied = currentEditingDungeon.rooms.some(r =>
            r.id !== draggedRoom.id && r.gridX === newGridX && r.gridY === newGridY
        );

        // Only update position if not occupied
        if (!isOccupied) {
            draggedRoom.gridX = newGridX;
            draggedRoom.gridY = newGridY;
            draggedRoom.x = newGridX * (80 * dungeonZoom);
            draggedRoom.y = newGridY * (80 * dungeonZoom);
            // Memory optimization: Use debounced render during drag
            requestDungeonRender();
        }
    }

    /**
     * End room drag (Move Rooms mode)
     */
    function endRoomDrag(e) {
        if (isDraggingRoom && draggedRoom) {
            isDraggingRoom = false;
            draggedRoom = null;
        }
    }

    /**
     * Start corridor drag (Connect Rooms mode)
     */
    function startCorridorDrag(room, e) {
        isDrawingCorridor = true;
        corridorStartRoom = room;
        e.stopPropagation();
    }

    /**
     * Handle corridor drag (Connect Rooms mode)
     */
    function handleCorridorDrag(e) {
        if (!isDrawingCorridor || !corridorStartRoom) return;

        const mapWrapper = document.querySelector('.dungeon-editor-map-wrapper');
        if (!mapWrapper) return;

        const rect = mapWrapper.getBoundingClientRect();
        const spacing = 80 * dungeonZoom;
        const roomSize = 60 * dungeonZoom;
        const gridSize = 8;

        // Calculate grid offset with zoom and pan
        const wrapperWidth = mapWrapper.clientWidth;
        const wrapperHeight = mapWrapper.clientHeight;
        const gridWidth = gridSize * spacing;
        const gridHeight = gridSize * spacing;
        const offsetX = (wrapperWidth - gridWidth) / 2 + dungeonPanX;
        const offsetY = (wrapperHeight - gridHeight) / 2 + dungeonPanY;

        // Remove existing temp corridor line
        if (tempCorridorLine && tempCorridorLine.parentNode) {
            tempCorridorLine.parentNode.removeChild(tempCorridorLine);
        }

        // Create new temp corridor line
        const dungeonMap = document.getElementById('dungeonEditorMap');
        if (!dungeonMap) return;

        tempCorridorLine = document.createElement('div');
        tempCorridorLine.className = 'dungeon-temp-corridor';

        const startX = corridorStartRoom.gridX * spacing + offsetX + roomSize / 2;
        const startY = corridorStartRoom.gridY * spacing + offsetY + roomSize / 2;
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        // Draw line from start room to mouse
        const deltaX = mouseX - startX;
        const deltaY = mouseY - startY;
        const length = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        const angle = Math.atan2(deltaY, deltaX);

        tempCorridorLine.style.left = startX + 'px';
        tempCorridorLine.style.top = startY + 'px';
        tempCorridorLine.style.width = length + 'px';
        tempCorridorLine.style.height = '3px';
        tempCorridorLine.style.transformOrigin = '0 0';
        tempCorridorLine.style.transform = `rotate(${angle}rad)`;

        dungeonMap.appendChild(tempCorridorLine);
    }

    /**
     * End corridor drag (Connect Rooms mode)
     */
    function endCorridorDrag(e) {
        if (!isDrawingCorridor || !corridorStartRoom) return;

        // Remove temp corridor line
        if (tempCorridorLine && tempCorridorLine.parentNode) {
            tempCorridorLine.parentNode.removeChild(tempCorridorLine);
            tempCorridorLine = null;
        }

        // Find room under mouse
        const target = document.elementFromPoint(e.clientX, e.clientY);
        if (target && target.classList.contains('dungeon-editor-room')) {
            const endRoomId = parseInt(target.dataset.roomId);
            const endRoom = currentEditingDungeon.rooms.find(r => r.id === endRoomId);

            if (endRoom && endRoom.id !== corridorStartRoom.id) {
                // Toggle corridor between start and end room
                toggleCorridor(corridorStartRoom.id, endRoom.id);
            }
        }

        isDrawingCorridor = false;
        corridorStartRoom = null;
        renderDungeonEditor();
    }

    /**
     * Unified mouse move handler
     */
    function handleMouseMove(e) {
        if (isPanningDungeon) {
            handleDungeonPan(e);
        } else if (isDrawingCorridor) {
            // Handle corridor drag (from hold or connect mode)
            handleCorridorDrag(e);
        } else if (dungeonEditorMode === 'move') {
            handleRoomDrag(e);
        } else if (dungeonEditorMode === 'connect') {
            handleCorridorDrag(e);
        }
    }

    /**
     * Unified mouse up handler
     */
    function handleMouseUp(e) {
        // Clear left-click hold timer
        if (roomLeftHoldTimer) {
            clearTimeout(roomLeftHoldTimer);
            roomLeftHoldTimer = null;
            roomLeftHoldRoom = null;
        }

        // Handle corridor end for hold-initiated connect mode
        if (isDrawingCorridor && e.button === 0) {
            endCorridorDrag(e);
            // Remove connect mode visual feedback
            const roomEls = document.querySelectorAll('.dungeon-editor-room');
            roomEls.forEach(el => {
                el.classList.remove('connect-mode');
                el.classList.remove('connect-source');
            });
            return;
        }

        if (isPanningDungeon) {
            endDungeonPan(e);
        } else if (dungeonEditorMode === 'move') {
            endRoomDrag(e);
        } else if (dungeonEditorMode === 'connect') {
            endCorridorDrag(e);
        }

        // Clear right-click tracking
        roomRightClickStart = null;
        roomRightClickRoom = null;
    }

    /**
     * Setup dungeon editor event listeners
     */
    function setupDungeonEditorListeners() {
        const mapWrapper = document.querySelector('.dungeon-editor-map-wrapper');
        if (!mapWrapper) return;

        // Mouse wheel zoom
        mapWrapper.addEventListener('wheel', handleDungeonZoom, { passive: false });

        // Right mouse button pan
        mapWrapper.addEventListener('mousedown', handleDungeonMouseDown);
        mapWrapper.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    /**
     * Handle dungeon zoom with mouse wheel
     */
    function handleDungeonZoom(e) {
        e.preventDefault();

        const zoomDelta = e.deltaY < 0 ? 0.1 : -0.1;
        const newZoom = Math.max(0.5, Math.min(2.0, dungeonZoom + zoomDelta));

        if (newZoom !== dungeonZoom) {
            dungeonZoom = newZoom;
            renderDungeonEditor();
        }
    }

    /**
     * Zoom in button handler
     */
    window.zoomDungeonIn = function() {
        const newZoom = Math.min(2.0, dungeonZoom + 0.1);
        if (newZoom !== dungeonZoom) {
            dungeonZoom = newZoom;
            renderDungeonEditor();
        }
    };

    /**
     * Zoom out button handler
     */
    window.zoomDungeonOut = function() {
        const newZoom = Math.max(0.5, dungeonZoom - 0.1);
        if (newZoom !== dungeonZoom) {
            dungeonZoom = newZoom;
            renderDungeonEditor();
        }
    };

    /**
     * Handle mouse down for panning
     */
    function handleDungeonMouseDown(e) {
        if (e.button === 2) { // Right mouse button
            e.preventDefault();
            isPanningDungeon = true;
            panStartX = e.clientX - dungeonPanX;
            panStartY = e.clientY - dungeonPanY;
        }
    }

    /**
     * Handle dungeon pan
     */
    function handleDungeonPan(e) {
        if (!isPanningDungeon) return;

        dungeonPanX = e.clientX - panStartX;
        dungeonPanY = e.clientY - panStartY;
        // Memory optimization: Use debounced render during pan
        requestDungeonRender();
    }

    /**
     * End dungeon pan
     */
    function endDungeonPan(e) {
        isPanningDungeon = false;
    }

    /**
     * Remove selected dungeon room
     */
    window.removeDungeonRoom = function() {
        if (!currentEditingDungeon) return;

        if (!selectedRoom) {
            alert('Please select a room first by clicking on it.');
            return;
        }

        if (selectedRoom.isEntrance) {
            alert('Cannot remove the entrance room!');
            return;
        }

        if (!confirm(`Delete Room ${selectedRoom.id + 1}?`)) {
            return;
        }

        // Remove room
        const roomIndex = currentEditingDungeon.rooms.findIndex(r => r.id === selectedRoom.id);
        if (roomIndex >= 0) {
            currentEditingDungeon.rooms.splice(roomIndex, 1);
        }

        // Remove associated corridors
        currentEditingDungeon.corridors = currentEditingDungeon.corridors.filter(c =>
            c.from !== selectedRoom.id && c.to !== selectedRoom.id
        );

        // Reassign room IDs
        currentEditingDungeon.rooms.forEach((room, index) => {
            room.id = index;
        });

        // Update corridor references
        const idMap = new Map();
        currentEditingDungeon.rooms.forEach((room, index) => {
            idMap.set(room.id, index);
        });

        selectedRoom = null;
        currentEditingDungeon.totalRooms = currentEditingDungeon.rooms.length;

        updateDungeonEditorStats();
        renderDungeonEditor();
    };

    /**
     * Open room detail modal
     */
    function openRoomDetailModal(roomId) {
        const room = currentEditingDungeon.rooms.find(r => r.id === roomId);
        if (!room) return;

        currentEditingRoomId = roomId;

        document.getElementById('roomDetailNumber').textContent = `Room ${roomId + 1}`;
        document.getElementById('roomIconSelect').value = room.content?.icon || '❓';
        document.getElementById('roomIsEntranceCheck').checked = room.isEntrance;
        document.getElementById('roomCustomDescription').value = room.customDescription || '';
        document.getElementById('roomCustomEncounter').value = room.customEncounter || '';

        document.getElementById('roomDetailModal').classList.add('active');
    }

    /**
     * Close room detail modal
     */
    window.closeRoomDetailModal = function() {
        document.getElementById('roomDetailModal').classList.remove('active');
        currentEditingRoomId = null;
    };

    /**
     * Save room details
     */
    window.saveRoomDetails = function() {
        if (currentEditingRoomId === null) return;

        const room = currentEditingDungeon.rooms.find(r => r.id === currentEditingRoomId);
        if (!room) return;

        const newIcon = document.getElementById('roomIconSelect').value;
        const isEntrance = document.getElementById('roomIsEntranceCheck').checked;
        const customDescription = document.getElementById('roomCustomDescription').value.trim();
        const customEncounter = document.getElementById('roomCustomEncounter').value.trim();

        // Update room icon
        if (!room.content) room.content = {};
        room.content.icon = newIcon;

        // Update custom description and encounter
        room.customDescription = customDescription || null;
        room.customEncounter = customEncounter || null;

        // Update entrance status
        if (isEntrance) {
            // Remove entrance from all rooms
            for (const r of currentEditingDungeon.rooms) {
                r.isEntrance = false;
            }
            room.isEntrance = true;
        }

        updateDungeonEditorStats();
        renderDungeonEditor();
        closeRoomDetailModal();
    };

    /**
     * Save dungeon from editor
     */
    window.saveDungeonEditor = function() {
        if (!dungeonEditorHexRef || !currentEditingDungeon) return;

        const customName = document.getElementById('dungeonEditorName').value.trim();
        if (customName) {
            currentEditingDungeon.name = customName;
        }

        const { q, r } = dungeonEditorHexRef;
        const hex = builderHexes.get(hexKey(q, r));

        if (hex) {
            hex.dungeon = currentEditingDungeon;
        }

        // Reset editor state
        selectedRoom = null;
        firstSelectedRoomForCorridor = null;

        renderBuilderMap();
        closeDungeonEditorModal();
    };

    /**
     * Initialize builder
     */
    function initBuilder() {
        console.log('Initializing Map Builder...');

        // Get template ID if editing
        const container = document.getElementById('hexgrinder-builder');
        if (container) {
            templateId = container.dataset.templateId ? parseInt(container.dataset.templateId) : null;
        }

        // Initialize grid
        initBuilderGrid();
        renderBuilderMap();
        updateStats();

        // Setup interactions
        setupMapDragging();
        setupKeyboardShortcuts();

        // Tool buttons
        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                setBuilderTool(btn.dataset.tool);
            });
        });

        // Terrain palette buttons
        document.querySelectorAll('.terrain-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                setCurrentBrush(btn.dataset.terrain);
            });
        });

        // Grid size change
        const gridSizeSelect = document.getElementById('templateGridSize');
        if (gridSizeSelect) {
            gridSizeSelect.addEventListener('change', (e) => {
                gridSize = parseInt(e.target.value);
                initBuilderGrid();
                renderBuilderMap();
                updateStats();
            });
        }

        // Load preloaded template if available
        if (window.hexgrinderPreloadTemplate) {
            setTimeout(() => loadPreloadedTemplate(), 100);
        }

        console.log('Map Builder initialized');
    }

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initBuilder);
    } else {
        initBuilder();
    }

})();
