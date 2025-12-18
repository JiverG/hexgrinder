/**
 * HexGrinder Encounter Manager
 *
 * Handles custom encounter table management, creation, and editing.
 */

(function($) {
    'use strict';

    const EncounterManager = {
        currentTableId: null,
        currentTerrain: 'all',
        currentSection: 'my-tables',
        encounters: [],

        /**
         * Initialize the encounter manager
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

            // Add encounter
            $('#addEncounterBtn').on('click', function() {
                self.addEncounter();
            });

            // Load default encounters
            $('#loadDefaultBtn').on('click', function() {
                self.loadDefaultEncounters();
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
         * Load user's custom encounter tables
         */
        loadMyTables: function() {
            const self = this;
            const grid = $('#myTablesGrid');

            grid.html('<div class="loading-state"><div class="spinner"></div><p>Loading your encounter tables...</p></div>');

            $.ajax({
                url: hexgrinderData.ajaxUrl,
                type: 'POST',
                data: {
                    action: 'hexgrinder_list_custom_encounters',
                    nonce: hexgrinderData.nonce,
                    terrain: self.currentTerrain !== 'all' ? self.currentTerrain : null
                },
                success: function(response) {
                    if (response.success) {
                        self.renderMyTables(response.data.tables);
                    } else {
                        self.showError('Failed to load encounter tables');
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
                        <div class="empty-icon">📖</div>
                        <h3>No Custom Encounter Tables Yet</h3>
                        <p>Create your first custom encounter table to replace default encounters!</p>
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
                const terrainData = window.encounterManagerData.terrains[table.terrain] || { name: table.terrain, icon: '❓' };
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
                                <span>${table.encounter_count} encounters</span>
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
                EncounterManager.toggleActive(tableId, !isActive);
            });

            $('.edit-btn').on('click', function() {
                const tableId = $(this).data('table-id');
                EncounterManager.loadAndEditTable(tableId);
            });

            $('.duplicate-btn').on('click', function() {
                const tableId = $(this).data('table-id');
                EncounterManager.duplicateTable(tableId);
            });
        },

        /**
         * Load public encounter tables
         */
        loadPublicTables: function() {
            const self = this;
            const grid = $('#publicTablesGrid');

            grid.html('<div class="loading-state"><div class="spinner"></div><p>Loading community encounter tables...</p></div>');

            $.ajax({
                url: hexgrinderData.ajaxUrl,
                type: 'POST',
                data: {
                    action: 'hexgrinder_get_public_encounters',
                    terrain: self.currentTerrain !== 'all' ? self.currentTerrain : null
                },
                success: function(response) {
                    if (response.success) {
                        self.renderPublicTables(response.data.tables);
                    } else {
                        self.showError('Failed to load public encounter tables');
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
                        <h3>No Public Encounter Tables</h3>
                        <p>Be the first to share a custom encounter table with the community!</p>
                    </div>
                `);
                return;
            }

            let html = '';
            tables.forEach(table => {
                const terrainData = window.encounterManagerData.terrains[table.terrain] || { name: table.terrain, icon: '❓' };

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
                                <span>${table.encounter_count} encounters</span>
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
                EncounterManager.copyTable(tableId);
            });
        },

        /**
         * Open the editor modal
         */
        openEditor: function(tableData = null) {
            this.currentTableId = tableData ? tableData.id : null;
            this.encounters = [];

            if (tableData) {
                $('#editorModalTitle').text('Edit Encounter Table');
                $('#tableName').val(tableData.name);
                $('#tableTerrain').val(tableData.terrain);
                $('#tableDescription').val(tableData.description);
                $('#tableIsPublic').prop('checked', tableData.is_public);
                $('#deleteTableBtn').show();

                // Parse encounters
                try {
                    const encountersData = typeof tableData.encounters_data === 'string'
                        ? JSON.parse(tableData.encounters_data)
                        : tableData.encounters_data;
                    this.encounters = encountersData || [];
                } catch (e) {
                    console.error('Error parsing encounters data:', e);
                    this.encounters = [];
                }
            } else {
                $('#editorModalTitle').text('Create Encounter Table');
                $('#tableName').val('');
                $('#tableTerrain').val('');
                $('#tableDescription').val('');
                $('#tableIsPublic').prop('checked', false);
                $('#deleteTableBtn').hide();
                this.encounters = [];
            }

            this.renderEncounters();
            this.updateStats();
            $('#encounterEditorModal').fadeIn(200);
        },

        /**
         * Close the editor modal
         */
        closeEditor: function() {
            $('#encounterEditorModal').fadeOut(200);
            this.currentTableId = null;
            this.encounters = [];
        },

        /**
         * Render encounters list
         */
        renderEncounters: function() {
            const container = $('#encountersList');

            if (this.encounters.length === 0) {
                container.html(`
                    <div class="empty-state">
                        <p>No encounters yet. Add your first encounter to get started!</p>
                    </div>
                `);
                return;
            }

            let html = '';
            this.encounters.forEach((enc, index) => {
                html += `
                    <div class="encounter-item" data-index="${index}">
                        <div class="encounter-number">#${index + 1}</div>
                        <div class="encounter-type-select">
                            <select class="encounter-type" data-index="${index}">
                                <option value="none" ${enc.type === 'none' ? 'selected' : ''}>None</option>
                                <option value="neutral" ${enc.type === 'neutral' ? 'selected' : ''}>Neutral</option>
                                <option value="danger" ${enc.type === 'danger' ? 'selected' : ''}>Danger</option>
                                <option value="deadly" ${enc.type === 'deadly' ? 'selected' : ''}>Deadly</option>
                                <option value="settlement" ${enc.type === 'settlement' ? 'selected' : ''}>Settlement</option>
                            </select>
                        </div>
                        <div class="encounter-text-input">
                            <input type="text" class="encounter-text" data-index="${index}"
                                   value="${this.escapeHtml(enc.text)}"
                                   placeholder="Encounter description...">
                        </div>
                        <div class="encounter-actions">
                            <button class="delete-encounter-btn" data-index="${index}" title="Delete">
                                🗑️
                            </button>
                        </div>
                    </div>
                `;
            });

            container.html(html);

            // Bind events
            $('.encounter-type').on('change', function() {
                const index = $(this).data('index');
                EncounterManager.encounters[index].type = $(this).val();
                EncounterManager.updateStats();
            });

            $('.encounter-text').on('input', function() {
                const index = $(this).data('index');
                EncounterManager.encounters[index].text = $(this).val();
            });

            $('.delete-encounter-btn').on('click', function() {
                const index = $(this).data('index');
                EncounterManager.deleteEncounter(index);
            });

            this.updateStats();
        },

        /**
         * Add a new encounter
         */
        addEncounter: function() {
            this.encounters.push({
                type: 'none',
                text: ''
            });
            this.renderEncounters();
        },

        /**
         * Delete an encounter
         */
        deleteEncounter: function(index) {
            if (confirm('Are you sure you want to delete this encounter?')) {
                this.encounters.splice(index, 1);
                this.renderEncounters();
            }
        },

        /**
         * Update statistics panel
         */
        updateStats: function() {
            const total = this.encounters.length;
            const counts = {
                none: 0,
                neutral: 0,
                danger: 0,
                deadly: 0,
                settlement: 0
            };

            this.encounters.forEach(enc => {
                counts[enc.type] = (counts[enc.type] || 0) + 1;
            });

            $('#encounterCount').text(total);

            Object.keys(counts).forEach(type => {
                const count = counts[type];
                const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
                $(`#stat-${type}`).text(`${count} (${percentage}%)`);
            });
        },

        /**
         * Save the encounter table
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

            if (this.encounters.length < 10) {
                this.showError('Please add at least 10 encounters');
                return;
            }

            // Validate all encounters have text
            const hasEmptyText = this.encounters.some(enc => !enc.text.trim());
            if (hasEmptyText) {
                this.showError('All encounters must have description text');
                return;
            }

            const saveBtn = $('#saveTableBtn');
            saveBtn.prop('disabled', true).text('Saving...');

            const data = {
                action: 'hexgrinder_save_custom_encounters',
                nonce: hexgrinderData.nonce,
                name: name,
                terrain: terrain,
                description: description,
                is_public: isPublic,
                encounters_data: JSON.stringify(this.encounters)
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
                        this.showError(response.data.message || 'Failed to save encounter table');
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

            if (!confirm('Are you sure you want to delete this encounter table? This action cannot be undone.')) {
                return;
            }

            $.ajax({
                url: hexgrinderData.ajaxUrl,
                type: 'POST',
                data: {
                    action: 'hexgrinder_delete_custom_encounters',
                    nonce: hexgrinderData.nonce,
                    table_id: this.currentTableId
                },
                success: (response) => {
                    if (response.success) {
                        this.showSuccess('Encounter table deleted');
                        this.closeEditor();
                        this.loadMyTables();
                    } else {
                        this.showError(response.data.message || 'Failed to delete encounter table');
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
                    action: 'hexgrinder_get_custom_encounters',
                    nonce: hexgrinderData.nonce,
                    table_id: tableId
                },
                success: (response) => {
                    if (response.success) {
                        this.openEditor(response.data.table);
                    } else {
                        this.showError('Failed to load encounter table');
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
                    action: 'hexgrinder_set_active_encounters',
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
                    action: 'hexgrinder_copy_encounter_table',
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
                    action: 'hexgrinder_copy_encounter_table',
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
         * Load default encounters for selected terrain
         */
        loadDefaultEncounters: function() {
            const terrain = $('#tableTerrain').val();

            if (!terrain) {
                this.showError('Please select a terrain type first');
                return;
            }

            if (this.encounters.length > 0) {
                if (!confirm('This will replace all current encounters. Continue?')) {
                    return;
                }
            }

            $.ajax({
                url: hexgrinderData.ajaxUrl,
                type: 'POST',
                data: {
                    action: 'hexgrinder_copy_default_encounters',
                    nonce: hexgrinderData.nonce,
                    terrain: terrain
                },
                success: (response) => {
                    if (response.success) {
                        this.encounters = response.data.encounters;
                        this.renderEncounters();
                        this.showSuccess('Default encounters loaded');
                    } else {
                        this.showError('Failed to load default encounters');
                    }
                },
                error: () => {
                    this.showError('Network error');
                }
            });
        },

        /**
         * Import encounters from JSON file
         */
        importJson: function(file) {
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target.result);

                    if (Array.isArray(data)) {
                        this.encounters = data;
                    } else if (data.encounters && Array.isArray(data.encounters)) {
                        this.encounters = data.encounters;
                    } else {
                        throw new Error('Invalid JSON format');
                    }

                    this.renderEncounters();
                    this.showSuccess('Encounters imported successfully');
                } catch (error) {
                    this.showError('Invalid JSON file format');
                }
            };

            reader.readAsText(file);
            $('#jsonFileInput').val(''); // Reset file input
        },

        /**
         * Export encounters to JSON file
         */
        exportJson: function() {
            if (this.encounters.length === 0) {
                this.showError('No encounters to export');
                return;
            }

            const data = {
                name: $('#tableName').val() || 'Custom Encounters',
                terrain: $('#tableTerrain').val() || 'unknown',
                description: $('#tableDescription').val() || '',
                encounters: this.encounters
            };

            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${data.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.json`;
            a.click();
            URL.revokeObjectURL(url);

            this.showSuccess('Encounters exported');
        },

        /**
         * Show success message
         */
        showSuccess: function(message) {
            // You can implement a toast notification system here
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
        if ($('#hexgrinder-encounter-manager').length > 0) {
            EncounterManager.init();
        }
    });

})(jQuery);
