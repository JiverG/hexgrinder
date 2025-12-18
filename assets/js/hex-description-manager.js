/**
 * HexGrinder Hex Description Manager
 *
 * Handles custom hex description table management, creation, and editing.
 */

(function($) {
    'use strict';

    const HexDescriptionManager = {
        currentTableId: null,
        currentTerrain: 'all',
        currentSection: 'my-tables',
        descriptions: {
            terrains: [],
            features: [],
            atmosphere: []
        },

        /**
         * Initialize the hex description manager
         */
        init: function() {
            this.bindEvents();
            this.loadMyTables();
        },

        /**
         * Bind event handlers
         */
        bindEvents: function() {
            const self = this;

            // Create new table
            $('#createTableBtn').on('click', function() {
                self.openEditor();
            });

            // Terrain filter tabs
            $('.tab-btn[data-terrain]').on('click', function() {
                $('.tab-btn[data-terrain]').removeClass('active');
                $(this).addClass('active');
                self.currentTerrain = $(this).data('terrain');
                self.refreshCurrentSection();
            });

            // Section tabs
            $('.section-tab').on('click', function() {
                $('.section-tab').removeClass('active');
                $(this).addClass('active');
                self.currentSection = $(this).data('section');

                $('.tables-section').hide();
                if (self.currentSection === 'my-tables') {
                    $('#myTablesSection').show();
                    self.loadMyTables();
                } else {
                    $('#publicTablesSection').show();
                    self.loadPublicTables();
                }
            });

            // Modal close
            $('.hex-modal-close').on('click', function() {
                self.closeEditor();
            });

            // Save table
            $('#saveTableBtn').on('click', function() {
                self.saveTable();
            });

            // Delete table
            $('#deleteTableBtn').on('click', function() {
                self.deleteTable();
            });

            // Add description buttons
            $('#addTerrainDescBtn').on('click', function() {
                self.addItem('terrains');
            });

            $('#addFeatureBtn').on('click', function() {
                self.addItem('features');
            });

            $('#addAtmosphereBtn').on('click', function() {
                self.addItem('atmosphere');
            });

            // Load default descriptions
            $('#loadDefaultBtn').on('click', function() {
                self.loadDefaultDescriptions();
            });

            // Import JSON
            $('#importJsonBtn').on('click', function() {
                $('#jsonFileInput').click();
            });

            $('#jsonFileInput').on('change', function(e) {
                self.importJson(e.target.files[0]);
            });

            // Export JSON
            $('#exportJsonBtn').on('click', function() {
                self.exportJson();
            });

            // Close modal on overlay click
            $('.hex-modal-overlay').on('click', function() {
                self.closeEditor();
            });
        },

        /**
         * Refresh current section
         */
        refreshCurrentSection: function() {
            if (this.currentSection === 'my-tables') {
                this.loadMyTables();
            } else {
                this.loadPublicTables();
            }
        },

        /**
         * Load user's custom hex description tables
         */
        loadMyTables: function() {
            const self = this;
            const grid = $('#myTablesGrid');

            grid.html('<div class="loading-state"><div class="spinner"></div><p>Loading your hex description tables...</p></div>');

            $.ajax({
                url: hexgrinderData.ajaxUrl,
                type: 'POST',
                data: {
                    action: 'hexgrinder_list_custom_hex_descriptions',
                    nonce: hexgrinderData.nonce,
                    terrain: self.currentTerrain !== 'all' ? self.currentTerrain : null
                },
                success: function(response) {
                    if (response.success) {
                        self.renderMyTables(response.data.tables);
                    } else {
                        self.showError('Failed to load hex description tables');
                    }
                },
                error: function() {
                    self.showError('Network error while loading tables');
                }
            });
        },

        /**
         * Render user's tables
         */
        renderMyTables: function(tables) {
            const grid = $('#myTablesGrid');

            if (!tables || tables.length === 0) {
                grid.html(`
                    <div class="empty-state-large">
                        <div class="empty-icon">🏞️</div>
                        <h3>No Custom Hex Description Tables Yet</h3>
                        <p>Create your first custom hex description table to customize terrain exploration!</p>
                        <button id="createFirstTableBtn" class="dashboard-btn primary large">
                            Create Your First Table
                        </button>
                    </div>
                `);

                $('#createFirstTableBtn').on('click', () => this.openEditor());
                return;
            }

            let html = '';
            tables.forEach(table => {
                const terrainData = window.hexDescriptionManagerData.terrains[table.terrain] || { name: table.terrain, icon: '❓' };
                const isActive = parseInt(table.is_active) === 1;
                const isPublic = parseInt(table.is_public) === 1;

                html += `
                    <div class="encounter-table-card ${isActive ? 'active' : ''}" data-table-id="${table.id}">
                        <div class="card-header">
                            <div class="card-title">
                                <h3>${this.escapeHtml(table.name)}</h3>
                                <span class="terrain-badge">${terrainData.icon} ${terrainData.name}</span>
                            </div>
                            ${isActive ? '<span class="active-badge">✓ Active</span>' : ''}
                        </div>
                        <div class="card-body">
                            ${table.description ? `<p class="card-description">${this.escapeHtml(table.description)}</p>` : ''}
                            <div class="card-stats">
                                ${isPublic ? '<span class="public-badge">🌐 Public</span>' : ''}
                            </div>
                            <div class="card-meta">
                                <small>Updated ${this.formatDate(table.updated_at)}</small>
                            </div>
                        </div>
                        <div class="card-actions">
                            <button class="action-btn small toggle-active-btn" data-table-id="${table.id}" data-active="${isActive}">
                                ${isActive ? '☑️ Deactivate' : '☐ Activate'}
                            </button>
                            <button class="action-btn small edit-btn" data-table-id="${table.id}">
                                ✏️ Edit
                            </button>
                            <button class="action-btn small duplicate-btn" data-table-id="${table.id}">
                                📋 Duplicate
                            </button>
                        </div>
                    </div>
                `;
            });

            grid.html(html);

            // Bind card action events
            $('.toggle-active-btn').on('click', function() {
                const tableId = $(this).data('table-id');
                const isActive = $(this).data('active');
                HexDescriptionManager.toggleActive(tableId, !isActive);
            });

            $('.edit-btn').on('click', function() {
                const tableId = $(this).data('table-id');
                HexDescriptionManager.loadAndEditTable(tableId);
            });

            $('.duplicate-btn').on('click', function() {
                const tableId = $(this).data('table-id');
                HexDescriptionManager.duplicateTable(tableId);
            });
        },

        /**
         * Load public hex description tables
         */
        loadPublicTables: function() {
            const self = this;
            const grid = $('#publicTablesGrid');

            grid.html('<div class="loading-state"><div class="spinner"></div><p>Loading community hex description tables...</p></div>');

            $.ajax({
                url: hexgrinderData.ajaxUrl,
                type: 'POST',
                data: {
                    action: 'hexgrinder_get_public_hex_descriptions',
                    terrain: self.currentTerrain !== 'all' ? self.currentTerrain : null
                },
                success: function(response) {
                    if (response.success) {
                        self.renderPublicTables(response.data.tables);
                    } else {
                        self.showError('Failed to load public hex description tables');
                    }
                },
                error: function() {
                    self.showError('Network error while loading tables');
                }
            });
        },

        /**
         * Render public tables
         */
        renderPublicTables: function(tables) {
            const grid = $('#publicTablesGrid');

            if (!tables || tables.length === 0) {
                grid.html(`
                    <div class="empty-state-large">
                        <div class="empty-icon">🌐</div>
                        <h3>No Public Hex Description Tables</h3>
                        <p>Be the first to share a custom hex description table with the community!</p>
                    </div>
                `);
                return;
            }

            let html = '';
            tables.forEach(table => {
                const terrainData = window.hexDescriptionManagerData.terrains[table.terrain] || { name: table.terrain, icon: '❓' };

                html += `
                    <div class="encounter-table-card public" data-table-id="${table.id}">
                        <div class="card-header">
                            <div class="card-title">
                                <h3>${this.escapeHtml(table.name)}</h3>
                                <span class="terrain-badge">${terrainData.icon} ${terrainData.name}</span>
                            </div>
                        </div>
                        <div class="card-body">
                            ${table.description ? `<p class="card-description">${this.escapeHtml(table.description)}</p>` : ''}
                            <div class="card-stats">
                                <span>By ${this.escapeHtml(table.author_name)}</span>
                            </div>
                            <div class="card-meta">
                                <small>Updated ${this.formatDate(table.updated_at)}</small>
                            </div>
                        </div>
                        <div class="card-actions">
                            <button class="action-btn small copy-btn" data-table-id="${table.id}">
                                📥 Copy to My Tables
                            </button>
                        </div>
                    </div>
                `;
            });

            grid.html(html);

            // Bind copy action
            $('.copy-btn').on('click', function() {
                const tableId = $(this).data('table-id');
                HexDescriptionManager.copyTable(tableId);
            });
        },

        /**
         * Open the editor modal
         */
        openEditor: function(tableData = null) {
            this.currentTableId = tableData ? tableData.id : null;
            this.descriptions = {
                terrains: [],
                features: [],
                atmosphere: []
            };

            if (tableData) {
                $('#editorModalTitle').text('Edit Hex Description Table');
                $('#tableName').val(tableData.name);
                $('#tableTerrain').val(tableData.terrain);
                $('#tableDescription').val(tableData.description);
                $('#tableIsPublic').prop('checked', tableData.is_public);
                $('#deleteTableBtn').show();

                // Parse descriptions
                try {
                    const descriptionsData = typeof tableData.descriptions_data === 'string'
                        ? JSON.parse(tableData.descriptions_data)
                        : tableData.descriptions_data;
                    this.descriptions = {
                        terrains: descriptionsData.terrains || [],
                        features: descriptionsData.features || [],
                        atmosphere: descriptionsData.atmosphere || []
                    };
                } catch (e) {
                    console.error('Error parsing descriptions data:', e);
                    this.descriptions = { terrains: [], features: [], atmosphere: [] };
                }
            } else {
                $('#editorModalTitle').text('Create Hex Description Table');
                $('#tableName').val('');
                $('#tableTerrain').val('');
                $('#tableDescription').val('');
                $('#tableIsPublic').prop('checked', false);
                $('#deleteTableBtn').hide();
                this.descriptions = { terrains: [], features: [], atmosphere: [] };
            }

            this.renderDescriptions();
            this.updateCounts();
            $('#descriptionEditorModal').fadeIn(200);
        },

        /**
         * Close the editor modal
         */
        closeEditor: function() {
            $('#descriptionEditorModal').fadeOut(200);
            this.currentTableId = null;
            this.descriptions = { terrains: [], features: [], atmosphere: [] };
        },

        /**
         * Render all description lists
         */
        renderDescriptions: function() {
            this.renderList('terrains', '#terrainDescList');
            this.renderList('features', '#featuresList');
            this.renderList('atmosphere', '#atmosphereList');
            this.updateCounts();
        },

        /**
         * Render a specific description list
         */
        renderList: function(type, containerId) {
            const container = $(containerId);
            const items = this.descriptions[type];

            if (!items || items.length === 0) {
                container.html(`
                    <div class="empty-state">
                        <p>No ${type} yet. Add your first entry to get started!</p>
                    </div>
                `);
                return;
            }

            let html = '';
            items.forEach((item, index) => {
                html += `
                    <div class="encounter-item" data-type="${type}" data-index="${index}">
                        <div class="encounter-number">#${index + 1}</div>
                        <div class="encounter-text-input" style="flex: 1;">
                            <textarea class="description-text form-textarea" data-type="${type}" data-index="${index}"
                                   rows="2" placeholder="Enter description...">${this.escapeHtml(item)}</textarea>
                        </div>
                        <div class="encounter-actions">
                            <button class="delete-item-btn" data-type="${type}" data-index="${index}" title="Delete">
                                🗑️
                            </button>
                        </div>
                    </div>
                `;
            });

            container.html(html);

            // Bind events
            container.find('.description-text').on('input', function() {
                const type = $(this).data('type');
                const index = $(this).data('index');
                HexDescriptionManager.descriptions[type][index] = $(this).val();
            });

            container.find('.delete-item-btn').on('click', function() {
                const type = $(this).data('type');
                const index = $(this).data('index');
                HexDescriptionManager.deleteItem(type, index);
            });
        },

        /**
         * Add an item to a description list
         */
        addItem: function(type) {
            this.descriptions[type].push('');
            this.renderDescriptions();
        },

        /**
         * Delete an item from a description list
         */
        deleteItem: function(type, index) {
            if (confirm('Are you sure you want to delete this item?')) {
                this.descriptions[type].splice(index, 1);
                this.renderDescriptions();
            }
        },

        /**
         * Update counts
         */
        updateCounts: function() {
            $('#terrainDescCount').text(this.descriptions.terrains.length);
            $('#featureCount').text(this.descriptions.features.length);
            $('#atmosphereCount').text(this.descriptions.atmosphere.length);
        },

        /**
         * Save the hex description table
         */
        saveTable: function() {
            const name = $('#tableName').val().trim();
            const terrain = $('#tableTerrain').val();
            const description = $('#tableDescription').val().trim();
            const isPublic = $('#tableIsPublic').is(':checked');

            // Validate
            if (!name) {
                this.showError('Please enter a table name');
                return;
            }

            if (!terrain) {
                this.showError('Please select a terrain type');
                return;
            }

            if (this.descriptions.terrains.length < 3) {
                this.showError('Please add at least 3 terrain descriptions');
                return;
            }

            // Filter out empty entries
            const cleanedDescriptions = {
                terrains: this.descriptions.terrains.filter(d => d.trim()),
                features: this.descriptions.features.filter(d => d.trim()),
                atmosphere: this.descriptions.atmosphere.filter(d => d.trim())
            };

            if (cleanedDescriptions.terrains.length < 3) {
                this.showError('Please add at least 3 non-empty terrain descriptions');
                return;
            }

            const saveBtn = $('#saveTableBtn');
            saveBtn.prop('disabled', true).text('Saving...');

            const data = {
                action: 'hexgrinder_save_custom_hex_descriptions',
                nonce: hexgrinderData.nonce,
                name: name,
                terrain: terrain,
                description: description,
                is_public: isPublic,
                descriptions_data: JSON.stringify(cleanedDescriptions)
            };

            if (this.currentTableId) {
                data.table_id = this.currentTableId;
            }

            $.ajax({
                url: hexgrinderData.ajaxUrl,
                type: 'POST',
                data: data,
                success: (response) => {
                    if (response.success) {
                        this.showSuccess(response.data.message);
                        this.closeEditor();
                        this.loadMyTables();
                    } else {
                        this.showError(response.data.message || 'Failed to save hex description table');
                    }
                },
                error: () => {
                    this.showError('Network error while saving table');
                },
                complete: () => {
                    saveBtn.prop('disabled', false).text('💾 Save Table');
                }
            });
        },

        /**
         * Delete the current table
         */
        deleteTable: function() {
            if (!this.currentTableId) return;

            if (!confirm('Are you sure you want to delete this hex description table? This action cannot be undone.')) {
                return;
            }

            $.ajax({
                url: hexgrinderData.ajaxUrl,
                type: 'POST',
                data: {
                    action: 'hexgrinder_delete_custom_hex_descriptions',
                    nonce: hexgrinderData.nonce,
                    table_id: this.currentTableId
                },
                success: (response) => {
                    if (response.success) {
                        this.showSuccess('Hex description table deleted');
                        this.closeEditor();
                        this.loadMyTables();
                    } else {
                        this.showError(response.data.message || 'Failed to delete hex description table');
                    }
                },
                error: () => {
                    this.showError('Network error while deleting table');
                }
            });
        },

        /**
         * Load and edit a table
         */
        loadAndEditTable: function(tableId) {
            $.ajax({
                url: hexgrinderData.ajaxUrl,
                type: 'POST',
                data: {
                    action: 'hexgrinder_get_custom_hex_descriptions',
                    nonce: hexgrinderData.nonce,
                    table_id: tableId
                },
                success: (response) => {
                    if (response.success) {
                        this.openEditor(response.data.table);
                    } else {
                        this.showError('Failed to load hex description table');
                    }
                },
                error: () => {
                    this.showError('Network error while loading table');
                }
            });
        },

        /**
         * Toggle active status
         */
        toggleActive: function(tableId, active) {
            $.ajax({
                url: hexgrinderData.ajaxUrl,
                type: 'POST',
                data: {
                    action: 'hexgrinder_set_active_hex_descriptions',
                    nonce: hexgrinderData.nonce,
                    table_id: tableId,
                    active: active
                },
                success: (response) => {
                    if (response.success) {
                        this.showSuccess(response.data.message);
                        this.loadMyTables();
                    } else {
                        this.showError('Failed to update active status');
                    }
                },
                error: () => {
                    this.showError('Network error');
                }
            });
        },

        /**
         * Duplicate a table
         */
        duplicateTable: function(tableId) {
            $.ajax({
                url: hexgrinderData.ajaxUrl,
                type: 'POST',
                data: {
                    action: 'hexgrinder_copy_hex_description_table',
                    nonce: hexgrinderData.nonce,
                    source_table_id: tableId
                },
                success: (response) => {
                    if (response.success) {
                        this.showSuccess('Table duplicated successfully');
                        this.loadMyTables();
                    } else {
                        this.showError('Failed to duplicate table');
                    }
                },
                error: () => {
                    this.showError('Network error');
                }
            });
        },

        /**
         * Copy a public table
         */
        copyTable: function(tableId) {
            $.ajax({
                url: hexgrinderData.ajaxUrl,
                type: 'POST',
                data: {
                    action: 'hexgrinder_copy_hex_description_table',
                    nonce: hexgrinderData.nonce,
                    source_table_id: tableId
                },
                success: (response) => {
                    if (response.success) {
                        this.showSuccess('Table copied to your collection');
                        this.currentSection = 'my-tables';
                        $('.section-tab').removeClass('active');
                        $('.section-tab[data-section="my-tables"]').addClass('active');
                        $('.tables-section').hide();
                        $('#myTablesSection').show();
                        this.loadMyTables();
                    } else {
                        this.showError('Failed to copy table');
                    }
                },
                error: () => {
                    this.showError('Network error');
                }
            });
        },

        /**
         * Load default descriptions for selected terrain
         */
        loadDefaultDescriptions: function() {
            const terrain = $('#tableTerrain').val();
            const biomeSet = $('#biomeSetSelector').val() || 'standard';

            if (!terrain) {
                this.showError('Please select a terrain type first');
                return;
            }

            const hasContent = this.descriptions.terrains.length > 0 ||
                               this.descriptions.features.length > 0 ||
                               this.descriptions.atmosphere.length > 0;

            if (hasContent) {
                if (!confirm('This will replace all current descriptions. Continue?')) {
                    return;
                }
            }

            $.ajax({
                url: hexgrinderData.ajaxUrl,
                type: 'POST',
                data: {
                    action: 'hexgrinder_copy_default_hex_descriptions',
                    nonce: hexgrinderData.nonce,
                    terrain: terrain,
                    biome_set: biomeSet
                },
                success: (response) => {
                    if (response.success) {
                        this.descriptions = {
                            terrains: response.data.descriptions.terrains || [],
                            features: response.data.descriptions.features || [],
                            atmosphere: response.data.descriptions.atmosphere || []
                        };
                        this.renderDescriptions();
                        this.showSuccess('Default descriptions loaded from ' + response.data.biome_info.biome_set);
                    } else {
                        this.showError('Failed to load default descriptions');
                    }
                },
                error: () => {
                    this.showError('Network error');
                }
            });
        },

        /**
         * Import descriptions from JSON file
         */
        importJson: function(file) {
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target.result);

                    if (data.terrains && Array.isArray(data.terrains)) {
                        this.descriptions = {
                            terrains: data.terrains || [],
                            features: data.features || [],
                            atmosphere: data.atmosphere || []
                        };
                    } else {
                        throw new Error('Invalid JSON format');
                    }

                    this.renderDescriptions();
                    this.showSuccess('Descriptions imported successfully');
                } catch (error) {
                    this.showError('Invalid JSON file format. Expected: { terrains: [...], features: [...], atmosphere: [...] }');
                }
            };

            reader.readAsText(file);
            $('#jsonFileInput').val(''); // Reset file input
        },

        /**
         * Export descriptions to JSON file
         */
        exportJson: function() {
            if (this.descriptions.terrains.length === 0) {
                this.showError('No descriptions to export');
                return;
            }

            const data = {
                name: $('#tableName').val() || 'Custom Hex Descriptions',
                terrain: $('#tableTerrain').val() || 'unknown',
                description: $('#tableDescription').val() || '',
                terrains: this.descriptions.terrains,
                features: this.descriptions.features,
                atmosphere: this.descriptions.atmosphere
            };

            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${data.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.json`;
            a.click();
            URL.revokeObjectURL(url);

            this.showSuccess('Descriptions exported');
        },

        /**
         * Show success message
         */
        showSuccess: function(message) {
            alert(message);
        },

        /**
         * Show error message
         */
        showError: function(message) {
            alert('Error: ' + message);
        },

        /**
         * Escape HTML
         */
        escapeHtml: function(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        },

        /**
         * Format date
         */
        formatDate: function(dateString) {
            const date = new Date(dateString);
            const now = new Date();
            const diff = now - date;
            const seconds = Math.floor(diff / 1000);
            const minutes = Math.floor(seconds / 60);
            const hours = Math.floor(minutes / 60);
            const days = Math.floor(hours / 24);

            if (days > 7) {
                return date.toLocaleDateString();
            } else if (days > 0) {
                return `${days} day${days > 1 ? 's' : ''} ago`;
            } else if (hours > 0) {
                return `${hours} hour${hours > 1 ? 's' : ''} ago`;
            } else if (minutes > 0) {
                return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
            } else {
                return 'Just now';
            }
        }
    };

    // Initialize when document is ready
    $(document).ready(function() {
        if ($('#hexgrinder-hex-description-manager').length > 0) {
            HexDescriptionManager.init();
        }
    });

})(jQuery);
