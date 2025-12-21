/**
 * HexGrinder WordPress API Handler
 * 
 * Handles all AJAX communication with WordPress backend for saving/loading maps.
 */

(function() {
    'use strict';

    // Wait for hexgrinderData to be available
    if (typeof hexgrinderData === 'undefined') {
        console.error('HexGrinder: hexgrinderData not found. API functionality disabled.');
        return;
    }

    const HexGrinderAPI = {
        currentMapId: null,
        autoSaveTimer: null,
        autoSaveInterval: 60000, // 1 minute
        hasUnsavedChanges: false,
        isAutoSaving: false,

        /**
         * Initialize the API handler
         */
        init: function() {
            // Get map ID from container
            const container = document.getElementById('hexgrinder-app');
            if (container) {
                this.currentMapId = container.dataset.mapId ? parseInt(container.dataset.mapId) : null;
            }

            // Set up event listeners
            this.setupEventListeners();
            
            // Load preloaded map if available
            if (window.hexgrinderPreloadMap) {
                this.loadPreloadedMap();
            }

            // Set up auto-save if logged in and has settings
            if (hexgrinderData.isLoggedIn) {
                this.setupAutoSave();
            }

            console.log('HexGrinder API initialized', {
                isLoggedIn: hexgrinderData.isLoggedIn,
                currentMapId: this.currentMapId
            });
        },

        /**
         * Set up event listeners
         */
        setupEventListeners: function() {
            // Save button
            const saveBtn = document.getElementById('saveMapBtn');
            if (saveBtn) {
                saveBtn.addEventListener('click', () => this.saveMap());
            }

            // Save As button
            const saveAsBtn = document.getElementById('saveAsBtn');
            if (saveAsBtn) {
                saveAsBtn.addEventListener('click', () => this.openSaveModal(true));
            }

            // Cloud save button in sidebar
            const cloudSaveBtn = document.getElementById('cloudSaveBtn');
            if (cloudSaveBtn) {
                cloudSaveBtn.addEventListener('click', () => this.saveMap());
            }

            // Track changes for auto-save
            this.trackChanges();

            // Warn before leaving with unsaved changes
            window.addEventListener('beforeunload', (e) => {
                if (this.hasUnsavedChanges && hexgrinderData.isLoggedIn) {
                    e.preventDefault();
                    e.returnValue = '';
                }
            });
        },

        /**
         * Track changes to the map state
         */
        trackChanges: function() {
            // Hook into the main app's state changes
            const originalStartExpedition = window.startExpedition;
            window.startExpedition = (templateData) => {
                originalStartExpedition(templateData);
                this.markChanged();
            };

            // Override exploreHex if it exists
            if (typeof window.exploreHex === 'function') {
                const originalExploreHex = window.exploreHex;
                window.exploreHex = (...args) => {
                    originalExploreHex(...args);
                    this.markChanged();
                };
            }

            // Override revealHex if it exists
            if (typeof window.revealHex === 'function') {
                const originalRevealHex = window.revealHex;
                window.revealHex = (...args) => {
                    originalRevealHex(...args);
                    this.markChanged();
                };
            }

            // Override note saving
            if (typeof window.saveNote === 'function') {
                const originalSaveNote = window.saveNote;
                window.saveNote = (...args) => {
                    originalSaveNote(...args);
                    this.markChanged();
                };
            }

            // Override party notes saving
            if (typeof window.savePartyNotes === 'function') {
                const originalSavePartyNotes = window.savePartyNotes;
                window.savePartyNotes = (...args) => {
                    originalSavePartyNotes(...args);
                    this.markChanged();
                };
            }
        },

        /**
         * Mark that there are unsaved changes
         */
        markChanged: function() {
            this.hasUnsavedChanges = true;
        },

        /**
         * Set up auto-save functionality
         */
        setupAutoSave: function() {
            // Only auto-save if we have a map ID and user is logged in
            if (!this.currentMapId || !hexgrinderData.isLoggedIn) {
                return;
            }

            // Clear existing timer
            if (this.autoSaveTimer) {
                clearInterval(this.autoSaveTimer);
            }

            // Set up periodic auto-save
            this.autoSaveTimer = setInterval(() => {
                if (this.hasUnsavedChanges && !this.isAutoSaving) {
                    this.autoSave();
                }
            }, this.autoSaveInterval);
        },

        /**
         * Perform auto-save
         */
        autoSave: function() {
            if (!this.currentMapId || this.isAutoSaving) {
                return;
            }

            this.isAutoSaving = true;
            const mapData = this.getMapState();

            if (!mapData) {
                this.isAutoSaving = false;
                return;
            }

            jQuery.post(hexgrinderData.ajaxUrl, {
                action: 'hexgrinder_auto_save',
                nonce: hexgrinderData.nonce,
                map_id: this.currentMapId,
                map_data: mapData
            })
            .done((response) => {
                if (response.success) {
                    this.hasUnsavedChanges = false;
                    this.showAutoSaveStatus();
                }
            })
            .fail((error) => {
                console.error('Auto-save failed:', error);
            })
            .always(() => {
                this.isAutoSaving = false;
            });
        },

        /**
         * Show auto-save status indicator
         */
        showAutoSaveStatus: function() {
            const status = document.getElementById('autoSaveStatus');
            if (status) {
                status.textContent = hexgrinderData.strings.autoSaved + ' ' + new Date().toLocaleTimeString();
                status.classList.add('visible');
                
                setTimeout(() => {
                    status.classList.remove('visible');
                }, 3000);
            }
        },

        /**
         * Get current map state as JSON string
         * Memory optimization: Hexes NO LONGER stored in map_data JSON
         * They are stored separately in wp_hexgrinder_hexes table
         */
        getMapState: function() {
            // Check if the main app's saveMapState function exists
            if (typeof window.hexes === 'undefined') {
                return null;
            }

            try {
                // Memory optimization: DO NOT include hexes in map_data
                // Hexes are stored separately in database table
                const mapState = {
                    version: '3.0-optimized', // Updated version for new storage format
                    timestamp: new Date().toISOString(),
                    // hexes: REMOVED - now in wp_hexgrinder_hexes table
                    currentPosition: window.currentPosition,
                    travelLog: window.travelLog || [],
                    hexesRevealed: window.hexesRevealed || 0,
                    hexesExplored: window.hexesExplored || 0,
                    mapPan: window.mapPan || { x: 0, y: 0 },
                    mapZoom: window.mapZoom || 1,
                    expeditionStarted: window.expeditionStarted || false,
                    partyNotes: window.partyNotes || '',
                    biomeSet: window.currentBiomeSet || 'standard',
                    disabledTerrains: window.disabledTerrains ? Array.from(window.disabledTerrains) : []
                };

                // Add optional fields if they exist
                const maxSeaSlider = document.getElementById('maxSeaClusterSlider');
                if (maxSeaSlider) {
                    mapState.maxSeaCluster = parseInt(maxSeaSlider.value);
                }

                const tileSetSelector = document.getElementById('tileSetSelector');
                if (tileSetSelector) {
                    mapState.tileSetIndex = parseInt(tileSetSelector.value);
                    mapState.currentTileSet = window.currentTileSet ? window.currentTileSet.name : null;
                }

                return JSON.stringify(mapState, null, 2);
            } catch (error) {
                console.error('Error getting map state:', error);
                return null;
            }
        },

        /**
         * Save map to server
         */
        saveMap: function() {
            if (!hexgrinderData.isLoggedIn) {
                alert(hexgrinderData.strings.loginRequired);
                window.location.href = hexgrinderData.loginUrl;
                return;
            }

            // Check if expedition has started
            if (!window.expeditionStarted) {
                alert('No expedition to save. Start an expedition first!');
                return;
            }

            // If we have an existing map, save directly with current name
            if (this.currentMapId) {
                const currentName = this.getCurrentMapName() || 'Untitled Map';
                this.doSave(this.currentMapId, currentName, false);
            } else {
                // Open save modal for new map
                this.openSaveModal();
            }
        },

        /**
         * Open save modal
         */
        openSaveModal: function(saveAs = false) {
            const modal = document.getElementById('saveMapModal');
            const nameInput = document.getElementById('mapNameInput');
            
            if (saveAs) {
                nameInput.value = '';
                nameInput.placeholder = 'Copy of map...';
            }
            
            modal.classList.add('active');
            nameInput.focus();
        },

        /**
         * Close save modal
         */
        closeSaveModal: function() {
            document.getElementById('saveMapModal').classList.remove('active');
        },

        /**
         * Confirm save from modal
         */
        confirmSave: function() {
            const mapName = document.getElementById('mapNameInput').value.trim();
            const isPublic = document.getElementById('mapPublicCheckbox').checked;

            if (!mapName) {
                alert('Please enter a map name.');
                return;
            }

            // If Save As (no current map ID in modal context), create new
            const saveAsNew = !this.currentMapId || document.getElementById('mapNameInput').value !== this.getCurrentMapName();

            this.doSave(saveAsNew ? null : this.currentMapId, mapName, isPublic);
        },

        /**
         * Get current map name
         */
        getCurrentMapName: function() {
            const nameEl = document.getElementById('currentMapName');
            return nameEl ? nameEl.textContent : '';
        },

        /**
         * Perform the actual save
         * Memory optimization: Now saves hexes separately to database
         */
        doSave: async function(mapId, mapName, isPublic) {
            console.log('HexGrinder API: doSave called', { mapId, mapName, isPublic });

            const mapData = this.getMapState();

            if (!mapData) {
                console.error('HexGrinder API: Could not get map data');
                alert('Error: Could not get map data. Make sure you have started an expedition.');
                return;
            }

            console.log('HexGrinder API: Map metadata retrieved (hexes stored separately)');

            // Get name from input if not provided
            if (!mapName) {
                mapName = document.getElementById('mapNameInput').value.trim();
                if (!mapName) {
                    mapName = 'Map ' + new Date().toLocaleDateString();
                }
            }

            // Show loading state
            const saveBtn = document.getElementById('saveMapBtn');
            if (saveBtn) {
                saveBtn.disabled = true;
                saveBtn.textContent = '💾 Saving...';
            }

            try {
                // Step 1: Save map metadata (without hexes)
                console.log('HexGrinder API: Step 1 - Saving map metadata');
                const metaResponse = await jQuery.post(hexgrinderData.ajaxUrl, {
                    action: 'hexgrinder_save_map',
                    nonce: hexgrinderData.nonce,
                    map_id: mapId || '',
                    map_name: mapName,
                    map_data: mapData,
                    is_public: isPublic ? 1 : 0
                });

                if (!metaResponse.success) {
                    throw new Error(metaResponse.data.message || 'Failed to save map metadata');
                }

                const savedMapId = metaResponse.data.map_id;
                this.currentMapId = savedMapId;
                window.currentMapId = savedMapId; // Set global for viewport loading

                console.log('HexGrinder API: Map metadata saved, ID:', savedMapId);

                // Get hexes array for processing
                const hexesArray = window.hexes.values(); // Get from HexCache

                // Step 2: Save any pending dungeons FIRST (before hexes, so dungeonId is set)
                console.log('HexGrinder API: Step 2 - Saving pending dungeons');
                let dungeonsSaved = 0;
                for (const hex of hexesArray) {
                    if (hex.dungeon && !hex.dungeonId) {
                        // This hex has unsaved dungeon data
                        if (typeof window.saveDungeonToDatabase === 'function') {
                            try {
                                const dungeonId = await window.saveDungeonToDatabase(hex.q, hex.r, hex.dungeon);
                                if (dungeonId) {
                                    // Update the hex object with the new dungeonId
                                    hex.dungeonId = dungeonId;
                                    hex.hasDungeon = true;
                                    delete hex.dungeon; // Remove dungeon data now that it's saved
                                    dungeonsSaved++;
                                }
                            } catch (err) {
                                console.warn('Failed to save pending dungeon at', hex.q, hex.r, err);
                            }
                        }
                    }
                }
                if (dungeonsSaved > 0) {
                    console.log(`HexGrinder API: Saved ${dungeonsSaved} pending dungeons`);
                }

                // Step 3: Save all hexes to database (bulk operation)
                // Now hexes have correct dungeonId values
                console.log('HexGrinder API: Step 3 - Saving hexes to database');

                const hexSaveResponse = await jQuery.post(hexgrinderData.ajaxUrl, {
                    action: 'hexgrinder_save_hexes_bulk',
                    nonce: hexgrinderData.nonce,
                    map_id: savedMapId,
                    hexes: JSON.stringify(hexesArray)
                });

                if (!hexSaveResponse.success) {
                    console.warn('Hexes save had issues, but map metadata saved');
                }

                console.log(`HexGrinder API: Saved ${hexSaveResponse.data?.total || 0} hexes to database`);

                // Success!
                this.hasUnsavedChanges = false;

                // Update URL with map ID if new map
                if (!mapId) {
                    const newUrl = new URL(window.location);
                    newUrl.searchParams.set('map_id', this.currentMapId);
                    window.history.replaceState({}, '', newUrl);
                }

                // Update map name display
                const nameEl = document.getElementById('currentMapName');
                if (nameEl) {
                    nameEl.textContent = mapName;
                }

                // Set up auto-save for newly saved map
                this.setupAutoSave();

                alert(hexgrinderData.strings.saveSuccess || 'Map saved successfully!');
                this.closeSaveModal();

            } catch (error) {
                console.error('Save failed:', error);
                alert(hexgrinderData.strings.saveError || 'Error saving map. Please try again.');
            } finally {
                if (saveBtn) {
                    saveBtn.disabled = false;
                    saveBtn.textContent = '💾 Save';
                }
            }
        },

        /**
         * Load a map from the server
         */
        loadMap: function(mapId) {
            jQuery.post(hexgrinderData.ajaxUrl, {
                action: 'hexgrinder_load_map',
                nonce: hexgrinderData.nonce,
                map_id: mapId
            })
            .done((response) => {
                if (response.success) {
                    this.applyMapState(JSON.parse(response.data.map.data));
                    this.currentMapId = mapId;
                    this.hasUnsavedChanges = false;
                    this.setupAutoSave();
                } else {
                    alert(response.data.message || hexgrinderData.strings.loadError);
                }
            })
            .fail((error) => {
                console.error('Load failed:', error);
                alert(hexgrinderData.strings.loadError);
            });
        },

        /**
         * Load preloaded map data
         */
        loadPreloadedMap: function() {
            if (!window.hexgrinderPreloadMap) {
                return;
            }

            // Wait for DOM to be ready
            setTimeout(() => {
                const mapData = window.hexgrinderPreloadMap;

                console.log('Loading preloaded map, is_template:', mapData.is_template, 'map_type:', mapData.map_type);

                // Check if this is a template being used for exploration
                // Check both is_template flag and map_type field
                if (mapData.is_template === true || mapData.is_template === 1 || mapData.map_type === 'template') {
                    console.log('Detected template mode - loading via startExpedition');
                    console.log('About to call startExpedition with mapData:', mapData);
                    console.log('startExpedition function exists?', typeof window.startExpedition === 'function');
                    // Load as template - pass to startExpedition
                    if (typeof window.startExpedition === 'function') {
                        console.log('Calling window.startExpedition now...');
                        window.startExpedition(mapData);
                        console.log('startExpedition call completed');
                    } else {
                        console.error('startExpedition function not found!');
                    }
                } else {
                    console.log('Normal map mode - loading via applyMapState');
                    // Load as normal saved map
                    this.applyMapState(mapData);
                }

                this.hasUnsavedChanges = false;
            }, 100);
        },

        /**
         * Apply map state to the application
         * Memory optimization: Now supports version 3.0-optimized format
         * where hexes are stored in database instead of map_data JSON
         */
        applyMapState: async function(mapState) {
            if (!mapState) {
                console.error('Invalid map state');
                return;
            }

            try {
                // Check if this is new optimized format (version 3.0+) or old format
                const isOptimizedFormat = mapState.version && mapState.version.startsWith('3.0');

                // Set currentMapId from mapState (preload) or fall back to API's currentMapId
                const mapId = mapState.mapId || this.currentMapId;
                if (mapId) {
                    this.currentMapId = mapId;
                    window.currentMapId = mapId;
                    console.log('Map ID set to:', mapId);
                }

                if (isOptimizedFormat) {
                    console.log('Loading map in optimized format (hexes in database)');

                    // Clear hex cache - hexes will be loaded from database
                    window.hexes.clear();

                } else {
                    console.log('Loading map in legacy format (hexes in JSON)');

                    // Legacy format: Restore hexes from array back to Map
                    if (mapState.hexes) {
                        window.hexes.clear();
                        for (const [key, hex] of mapState.hexes) {
                            window.hexes.set(key, hex);
                        }
                        console.log(`Restored ${mapState.hexes.length} hexes from legacy format`);
                    }
                }

                // Restore all state (same for both formats)
                window.currentPosition = mapState.currentPosition;
                window.travelLog = mapState.travelLog || [];
                window.hexesRevealed = mapState.hexesRevealed || 0;
                window.hexesExplored = mapState.hexesExplored || 0;
                window.mapPan = mapState.mapPan || { x: 0, y: 0 };
                window.mapZoom = mapState.mapZoom || 1;
                window.expeditionStarted = mapState.expeditionStarted || false;
                window.partyNotes = mapState.partyNotes || '';

                // Restore max sea cluster setting if present
                if (mapState.maxSeaCluster) {
                    const slider = document.getElementById('maxSeaClusterSlider');
                    if (slider) {
                        slider.value = mapState.maxSeaCluster;
                        if (typeof updateMaxSeaClusterDisplay === 'function') {
                            updateMaxSeaClusterDisplay();
                        }
                    }
                }

                // Restore tile set if specified
                if (mapState.tileSetIndex !== undefined) {
                    const selector = document.getElementById('tileSetSelector');
                    if (selector) {
                        selector.value = mapState.tileSetIndex;
                        if (typeof switchTileSet === 'function') {
                            switchTileSet(mapState.tileSetIndex);
                        }
                    }
                }

                // Restore biome set if specified
                if (mapState.biomeSet && typeof loadHexDescriptions === 'function') {
                    const biomeSelector = document.getElementById('biomeSetSelector');
                    if (biomeSelector) {
                        biomeSelector.value = mapState.biomeSet;
                    }
                    loadHexDescriptions(mapState.biomeSet);

                    // Apply biome class to body
                    document.body.classList.forEach(cls => {
                        if (cls.startsWith('biome-')) {
                            document.body.classList.remove(cls);
                        }
                    });
                    document.body.classList.add(`biome-${mapState.biomeSet}`);
                }

                // Restore disabled terrains if present
                if (window.disabledTerrains) {
                    window.disabledTerrains.clear();
                    if (mapState.disabledTerrains && Array.isArray(mapState.disabledTerrains)) {
                        for (const terrain of mapState.disabledTerrains) {
                            window.disabledTerrains.add(terrain);
                            const legendItem = document.querySelector(`.legend-item[data-terrain="${terrain}"]`);
                            if (legendItem) {
                                legendItem.classList.add('disabled');
                                const statusIcon = legendItem.querySelector('.terrain-status');
                                if (statusIcon) statusIcon.textContent = '✗';
                            }
                        }
                    }
                }

                // Hide setup card if expedition was started
                const setupCard = document.getElementById('setupCard');
                if (setupCard) {
                    setupCard.style.display = window.expeditionStarted ? 'none' : 'block';
                }

                // Sync window state back to local variables in hexgrinder-app.js
                if (typeof window.syncStateFromWindow === 'function') {
                    window.syncStateFromWindow();
                }

                // For optimized format, load hexes from database for current viewport
                if (isOptimizedFormat) {
                    console.log('Loading hexes from database for viewport');
                    if (typeof window.loadHexesInViewport === 'function') {
                        await window.loadHexesInViewport();
                        console.log('Viewport hexes loaded from database');
                    } else {
                        console.warn('loadHexesInViewport function not found - hexes not loaded');
                    }
                }

                // Re-render everything
                if (typeof renderMap === 'function') renderMap();
                if (typeof updateCurrentDisplay === 'function') updateCurrentDisplay();
                if (typeof updateStats === 'function') updateStats();
                if (typeof renderTravelLog === 'function') renderTravelLog();

                console.log('Map state loaded successfully, currentPosition:', window.currentPosition);
            } catch (error) {
                console.error('Error applying map state:', error);
            }
        }
    };

    // Expose to window
    window.HexGrinderAPI = HexGrinderAPI;

    // Also expose modal functions
    window.closeSaveModal = function() {
        HexGrinderAPI.closeSaveModal();
    };

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => HexGrinderAPI.init());
    } else {
        HexGrinderAPI.init();
    }

})();
