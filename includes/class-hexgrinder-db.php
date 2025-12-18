<?php
/**
 * HexGrinder Database Handler
 * 
 * Handles all database operations for map storage, user settings, and sharing.
 */

if (!defined('ABSPATH')) {
    exit;
}

class HexGrinder_DB {
    
    /**
     * Get maps table name
     */
    public static function get_maps_table() {
        global $wpdb;
        return $wpdb->prefix . 'hexgrinder_maps';
    }
    
    /**
     * Get party notes table name
     */
    public static function get_notes_table() {
        global $wpdb;
        return $wpdb->prefix . 'hexgrinder_party_notes';
    }
    
    /**
     * Get shares table name
     */
    public static function get_shares_table() {
        global $wpdb;
        return $wpdb->prefix . 'hexgrinder_map_shares';
    }
    
    /**
     * Get user settings table name
     */
    public static function get_settings_table() {
        global $wpdb;
        return $wpdb->prefix . 'hexgrinder_user_settings';
    }
    
    // =====================
    // MAP OPERATIONS
    // =====================
    
    /**
     * Save a new map or update existing
     */
    public static function save_map($user_id, $map_name, $map_data, $map_id = null) {
        global $wpdb;
        $table = self::get_maps_table();
        
        // Parse map data to extract stats
        $data = json_decode($map_data, true);
        $hexes_explored = isset($data['hexesExplored']) ? intval($data['hexesExplored']) : 0;
        $hexes_revealed = isset($data['hexesRevealed']) ? intval($data['hexesRevealed']) : 0;
        $biome_set = isset($data['biomeSet']) ? sanitize_text_field($data['biomeSet']) : 'standard';
        
        // Generate thumbnail if possible (simplified version - just store map center info)
        $thumbnail = null;
        if (isset($data['currentPosition'])) {
            $thumbnail = json_encode(array(
                'position' => $data['currentPosition'],
                'explored' => $hexes_explored
            ));
        }
        
        if ($map_id) {
            // Update existing map
            // First verify ownership
            $existing = self::get_map($map_id);
            if (!$existing || $existing->user_id != $user_id) {
                // Check if user has edit permission
                if (!self::user_can_edit_map($user_id, $map_id)) {
                    return new WP_Error('unauthorized', 'You do not have permission to edit this map.');
                }
            }
            
            $result = $wpdb->update(
                $table,
                array(
                    'map_name' => $map_name,
                    'map_data' => $map_data,
                    'biome_set' => $biome_set,
                    'hexes_explored' => $hexes_explored,
                    'hexes_revealed' => $hexes_revealed,
                    'thumbnail' => $thumbnail,
                    'updated_at' => current_time('mysql')
                ),
                array('id' => $map_id),
                array('%s', '%s', '%s', '%d', '%d', '%s', '%s'),
                array('%d')
            );
            
            if ($result === false) {
                return new WP_Error('db_error', 'Database update failed.');
            }
            
            return $map_id;
        } else {
            // Insert new map
            $result = $wpdb->insert(
                $table,
                array(
                    'user_id' => $user_id,
                    'map_name' => $map_name,
                    'map_data' => $map_data,
                    'biome_set' => $biome_set,
                    'hexes_explored' => $hexes_explored,
                    'hexes_revealed' => $hexes_revealed,
                    'thumbnail' => $thumbnail,
                    'created_at' => current_time('mysql'),
                    'updated_at' => current_time('mysql')
                ),
                array('%d', '%s', '%s', '%s', '%d', '%d', '%s', '%s', '%s')
            );
            
            if ($result === false) {
                return new WP_Error('db_error', 'Database insert failed.');
            }
            
            return $wpdb->insert_id;
        }
    }
    
    /**
     * Get a single map by ID
     */
    public static function get_map($map_id) {
        global $wpdb;
        $table = self::get_maps_table();
        
        return $wpdb->get_row($wpdb->prepare(
            "SELECT * FROM $table WHERE id = %d",
            $map_id
        ));
    }
    
    /**
     * Get maps for a user
     */
    public static function get_user_maps($user_id, $limit = 50, $offset = 0, $include_shared = true) {
        global $wpdb;
        $maps_table = self::get_maps_table();
        $shares_table = self::get_shares_table();
        
        $maps = array();
        
        // Get user's own maps
        $own_maps = $wpdb->get_results($wpdb->prepare(
            "SELECT m.*, 'owner' as access_type, u.display_name as owner_name
             FROM $maps_table m
             LEFT JOIN {$wpdb->users} u ON m.user_id = u.ID
             WHERE m.user_id = %d
             ORDER BY m.updated_at DESC
             LIMIT %d OFFSET %d",
            $user_id,
            $limit,
            $offset
        ));
        
        if ($own_maps) {
            $maps = array_merge($maps, $own_maps);
        }
        
        // Get shared maps
        if ($include_shared) {
            $shared_maps = $wpdb->get_results($wpdb->prepare(
                "SELECT m.*, s.permission as access_type, u.display_name as owner_name
                 FROM $maps_table m
                 INNER JOIN $shares_table s ON m.id = s.map_id
                 LEFT JOIN {$wpdb->users} u ON m.user_id = u.ID
                 WHERE s.shared_with = %d
                 ORDER BY m.updated_at DESC",
                $user_id
            ));
            
            if ($shared_maps) {
                $maps = array_merge($maps, $shared_maps);
            }
        }
        
        // Sort by updated_at
        usort($maps, function($a, $b) {
            return strtotime($b->updated_at) - strtotime($a->updated_at);
        });
        
        return $maps;
    }
    
    /**
     * Get public maps
     */
    public static function get_public_maps($limit = 20, $offset = 0) {
        global $wpdb;
        $table = self::get_maps_table();
        
        return $wpdb->get_results($wpdb->prepare(
            "SELECT m.id, m.map_name, m.biome_set, m.hexes_explored, m.hexes_revealed, 
                    m.created_at, m.updated_at, m.thumbnail, u.display_name as owner_name
             FROM $table m
             LEFT JOIN {$wpdb->users} u ON m.user_id = u.ID
             WHERE m.is_public = 1
             ORDER BY m.updated_at DESC
             LIMIT %d OFFSET %d",
            $limit,
            $offset
        ));
    }
    
    /**
     * Delete a map
     */
    public static function delete_map($map_id, $user_id) {
        global $wpdb;
        $table = self::get_maps_table();
        
        // Verify ownership
        $map = self::get_map($map_id);
        if (!$map || $map->user_id != $user_id) {
            return new WP_Error('unauthorized', 'You do not have permission to delete this map.');
        }
        
        // Delete associated shares
        $wpdb->delete(self::get_shares_table(), array('map_id' => $map_id), array('%d'));
        
        // Delete associated notes
        $wpdb->delete(self::get_notes_table(), array('map_id' => $map_id), array('%d'));
        
        // Delete the map
        $result = $wpdb->delete($table, array('id' => $map_id), array('%d'));
        
        return $result !== false;
    }
    
    /**
     * Set map public/private status
     */
    public static function set_map_public($map_id, $user_id, $is_public) {
        global $wpdb;
        $table = self::get_maps_table();
        
        // Verify ownership
        $map = self::get_map($map_id);
        if (!$map || $map->user_id != $user_id) {
            return new WP_Error('unauthorized', 'You do not have permission to modify this map.');
        }
        
        return $wpdb->update(
            $table,
            array('is_public' => $is_public ? 1 : 0),
            array('id' => $map_id),
            array('%d'),
            array('%d')
        );
    }
    
    /**
     * Count user's maps
     */
    public static function count_user_maps($user_id) {
        global $wpdb;
        $table = self::get_maps_table();
        
        return $wpdb->get_var($wpdb->prepare(
            "SELECT COUNT(*) FROM $table WHERE user_id = %d",
            $user_id
        ));
    }
    
    // =====================
    // SHARING OPERATIONS
    // =====================
    
    /**
     * Share a map with another user
     */
    public static function share_map($map_id, $owner_id, $share_with_id, $permission = 'view') {
        global $wpdb;
        
        // Verify ownership
        $map = self::get_map($map_id);
        if (!$map || $map->user_id != $owner_id) {
            return new WP_Error('unauthorized', 'You do not have permission to share this map.');
        }
        
        // Can't share with yourself
        if ($owner_id == $share_with_id) {
            return new WP_Error('invalid', 'Cannot share a map with yourself.');
        }
        
        $table = self::get_shares_table();
        
        // Check if share already exists
        $existing = $wpdb->get_row($wpdb->prepare(
            "SELECT * FROM $table WHERE map_id = %d AND shared_with = %d",
            $map_id,
            $share_with_id
        ));
        
        if ($existing) {
            // Update permission
            return $wpdb->update(
                $table,
                array('permission' => $permission),
                array('id' => $existing->id),
                array('%s'),
                array('%d')
            );
        }
        
        // Create new share
        return $wpdb->insert(
            $table,
            array(
                'map_id' => $map_id,
                'shared_by' => $owner_id,
                'shared_with' => $share_with_id,
                'permission' => $permission,
                'created_at' => current_time('mysql')
            ),
            array('%d', '%d', '%d', '%s', '%s')
        );
    }
    
    /**
     * Remove a map share
     */
    public static function unshare_map($map_id, $owner_id, $shared_with_id) {
        global $wpdb;
        
        // Verify ownership
        $map = self::get_map($map_id);
        if (!$map || $map->user_id != $owner_id) {
            return new WP_Error('unauthorized', 'You do not have permission to modify this share.');
        }
        
        return $wpdb->delete(
            self::get_shares_table(),
            array('map_id' => $map_id, 'shared_with' => $shared_with_id),
            array('%d', '%d')
        );
    }
    
    /**
     * Get users a map is shared with
     */
    public static function get_map_shares($map_id) {
        global $wpdb;
        $table = self::get_shares_table();
        
        return $wpdb->get_results($wpdb->prepare(
            "SELECT s.*, u.display_name, u.user_email
             FROM $table s
             LEFT JOIN {$wpdb->users} u ON s.shared_with = u.ID
             WHERE s.map_id = %d",
            $map_id
        ));
    }
    
    /**
     * Check if user can view a map
     */
    public static function user_can_view_map($user_id, $map_id) {
        global $wpdb;
        
        $map = self::get_map($map_id);
        if (!$map) {
            return false;
        }
        
        // Owner can always view
        if ($map->user_id == $user_id) {
            return true;
        }
        
        // Public maps can be viewed by anyone
        if ($map->is_public) {
            return true;
        }
        
        // Check shares
        $table = self::get_shares_table();
        $share = $wpdb->get_row($wpdb->prepare(
            "SELECT * FROM $table WHERE map_id = %d AND shared_with = %d",
            $map_id,
            $user_id
        ));
        
        return $share !== null;
    }
    
    /**
     * Check if user can edit a map
     */
    public static function user_can_edit_map($user_id, $map_id) {
        global $wpdb;
        
        $map = self::get_map($map_id);
        if (!$map) {
            return false;
        }
        
        // Owner can always edit
        if ($map->user_id == $user_id) {
            return true;
        }
        
        // Check shares with edit permission
        $table = self::get_shares_table();
        $share = $wpdb->get_row($wpdb->prepare(
            "SELECT * FROM $table WHERE map_id = %d AND shared_with = %d AND permission = 'edit'",
            $map_id,
            $user_id
        ));
        
        return $share !== null;
    }
    
    // =====================
    // USER SETTINGS
    // =====================
    
    /**
     * Get user settings
     */
    public static function get_user_settings($user_id) {
        global $wpdb;
        $table = self::get_settings_table();
        
        $settings = $wpdb->get_row($wpdb->prepare(
            "SELECT * FROM $table WHERE user_id = %d",
            $user_id
        ));
        
        if (!$settings) {
            // Return defaults
            return (object) array(
                'user_id' => $user_id,
                'preferred_tileset' => 'default',
                'preferred_biome' => 'standard',
                'auto_save' => 1,
                'settings_json' => '{}'
            );
        }
        
        return $settings;
    }
    
    /**
     * Save user settings
     */
    public static function save_user_settings($user_id, $settings) {
        global $wpdb;
        $table = self::get_settings_table();
        
        $existing = self::get_user_settings($user_id);
        
        $data = array(
            'preferred_tileset' => isset($settings['preferred_tileset']) ? sanitize_text_field($settings['preferred_tileset']) : $existing->preferred_tileset,
            'preferred_biome' => isset($settings['preferred_biome']) ? sanitize_text_field($settings['preferred_biome']) : $existing->preferred_biome,
            'auto_save' => isset($settings['auto_save']) ? ($settings['auto_save'] ? 1 : 0) : $existing->auto_save,
            'settings_json' => isset($settings['settings_json']) ? wp_json_encode($settings['settings_json']) : $existing->settings_json
        );
        
        // Check if record exists
        $exists = $wpdb->get_var($wpdb->prepare(
            "SELECT user_id FROM $table WHERE user_id = %d",
            $user_id
        ));
        
        if ($exists) {
            return $wpdb->update(
                $table,
                $data,
                array('user_id' => $user_id),
                array('%s', '%s', '%d', '%s'),
                array('%d')
            );
        } else {
            $data['user_id'] = $user_id;
            return $wpdb->insert(
                $table,
                $data,
                array('%d', '%s', '%s', '%d', '%s')
            );
        }
    }
    
    // =====================
    // PARTY NOTES
    // =====================
    
    /**
     * Save party notes for a map
     */
    public static function save_party_notes($map_id, $user_id, $notes) {
        global $wpdb;
        $table = self::get_notes_table();
        
        // Check if notes exist
        $existing = $wpdb->get_row($wpdb->prepare(
            "SELECT * FROM $table WHERE map_id = %d AND user_id = %d",
            $map_id,
            $user_id
        ));
        
        if ($existing) {
            return $wpdb->update(
                $table,
                array('notes' => $notes, 'updated_at' => current_time('mysql')),
                array('id' => $existing->id),
                array('%s', '%s'),
                array('%d')
            );
        } else {
            return $wpdb->insert(
                $table,
                array(
                    'map_id' => $map_id,
                    'user_id' => $user_id,
                    'notes' => $notes,
                    'updated_at' => current_time('mysql')
                ),
                array('%d', '%d', '%s', '%s')
            );
        }
    }
    
    /**
     * Get party notes for a map
     */
    public static function get_party_notes($map_id, $user_id) {
        global $wpdb;
        $table = self::get_notes_table();

        return $wpdb->get_var($wpdb->prepare(
            "SELECT notes FROM $table WHERE map_id = %d AND user_id = %d",
            $map_id,
            $user_id
        ));
    }

    // =====================
    // CUSTOM ENCOUNTER OPERATIONS
    // =====================

    /**
     * Get custom encounters table name
     */
    public static function get_custom_encounters_table() {
        global $wpdb;
        return $wpdb->prefix . 'hexgrinder_custom_encounters';
    }

    /**
     * Save custom encounter table
     */
    public static function save_custom_encounters($user_id, $name, $terrain, $encounters_data, $description = '', $is_public = false, $table_id = null) {
        global $wpdb;
        $table = self::get_custom_encounters_table();

        // Validate encounters data
        $encounters = json_decode($encounters_data, true);
        if (!$encounters || !is_array($encounters)) {
            return new WP_Error('invalid_data', 'Invalid encounters data format.');
        }

        // Validate each encounter has required fields
        foreach ($encounters as $encounter) {
            if (!isset($encounter['type']) || !isset($encounter['text'])) {
                return new WP_Error('invalid_data', 'Each encounter must have type and text fields.');
            }
        }

        // Validate minimum encounters
        if (count($encounters) < 10) {
            return new WP_Error('invalid_data', 'Encounter table must have at least 10 encounters.');
        }

        $data = array(
            'user_id' => $user_id,
            'name' => $name,
            'terrain' => $terrain,
            'description' => $description,
            'encounters_data' => $encounters_data,
            'is_public' => $is_public ? 1 : 0,
            'updated_at' => current_time('mysql')
        );

        if ($table_id) {
            // Update existing
            $existing = $wpdb->get_row($wpdb->prepare(
                "SELECT * FROM $table WHERE id = %d", $table_id
            ));

            if (!$existing || $existing->user_id != $user_id) {
                return new WP_Error('unauthorized', 'Permission denied.');
            }

            $result = $wpdb->update(
                $table,
                $data,
                array('id' => $table_id),
                array('%d', '%s', '%s', '%s', '%s', '%d', '%s'),
                array('%d')
            );

            return $result !== false ? $table_id : new WP_Error('db_error', 'Update failed.');
        } else {
            // Insert new
            $data['created_at'] = current_time('mysql');
            $result = $wpdb->insert(
                $table,
                $data,
                array('%d', '%s', '%s', '%s', '%s', '%d', '%s', '%s')
            );

            return $result !== false ? $wpdb->insert_id : new WP_Error('db_error', 'Insert failed.');
        }
    }

    /**
     * Get user's custom encounter tables
     */
    public static function get_user_custom_encounters($user_id, $terrain = null) {
        global $wpdb;
        $table = self::get_custom_encounters_table();

        $sql = "SELECT id, name, terrain, description, is_active, is_public,
                JSON_LENGTH(encounters_data) as encounter_count,
                created_at, updated_at
                FROM $table WHERE user_id = %d";

        $params = array($user_id);

        if ($terrain) {
            $sql .= " AND terrain = %s";
            $params[] = $terrain;
        }

        $sql .= " ORDER BY terrain ASC, updated_at DESC";

        return $wpdb->get_results($wpdb->prepare($sql, $params));
    }

    /**
     * Get a single custom encounter table by ID
     */
    public static function get_custom_encounter_table($table_id) {
        global $wpdb;
        $table = self::get_custom_encounters_table();

        return $wpdb->get_row($wpdb->prepare(
            "SELECT * FROM $table WHERE id = %d",
            $table_id
        ));
    }

    /**
     * Set active encounter table
     */
    public static function set_active_custom_encounters($user_id, $table_id, $active) {
        global $wpdb;
        $table_name = self::get_custom_encounters_table();

        $encounter_table = $wpdb->get_row($wpdb->prepare(
            "SELECT * FROM $table_name WHERE id = %d", $table_id
        ));

        if (!$encounter_table || $encounter_table->user_id != $user_id) {
            return new WP_Error('unauthorized', 'Permission denied.');
        }

        if ($active) {
            // Deactivate other tables for same terrain
            $wpdb->update(
                $table_name,
                array('is_active' => 0),
                array('user_id' => $user_id, 'terrain' => $encounter_table->terrain),
                array('%d'),
                array('%d', '%s')
            );
        }

        $result = $wpdb->update(
            $table_name,
            array('is_active' => $active ? 1 : 0),
            array('id' => $table_id),
            array('%d'),
            array('%d')
        );

        return $result !== false;
    }

    /**
     * Get active custom encounter table for user and terrain
     */
    public static function get_active_custom_encounters($user_id, $terrain) {
        global $wpdb;
        $table = self::get_custom_encounters_table();

        return $wpdb->get_row($wpdb->prepare(
            "SELECT * FROM $table WHERE user_id = %d AND terrain = %s AND is_active = 1 LIMIT 1",
            $user_id,
            $terrain
        ));
    }

    /**
     * Delete custom encounter table
     */
    public static function delete_custom_encounter_table($table_id, $user_id) {
        global $wpdb;
        $table = self::get_custom_encounters_table();

        // Verify ownership
        $encounter_table = self::get_custom_encounter_table($table_id);
        if (!$encounter_table || $encounter_table->user_id != $user_id) {
            return new WP_Error('unauthorized', 'Permission denied.');
        }

        $result = $wpdb->delete(
            $table,
            array('id' => $table_id),
            array('%d')
        );

        return $result !== false;
    }

    /**
     * Get public custom encounter tables
     */
    public static function get_public_custom_encounters($terrain = null, $limit = 50, $offset = 0) {
        global $wpdb;
        $table = self::get_custom_encounters_table();

        $sql = "SELECT e.id, e.name, e.terrain, e.description, e.user_id,
                JSON_LENGTH(e.encounters_data) as encounter_count,
                e.created_at, e.updated_at, u.display_name as author_name
                FROM $table e
                LEFT JOIN {$wpdb->users} u ON e.user_id = u.ID
                WHERE e.is_public = 1";

        $params = array();

        if ($terrain) {
            $sql .= " AND e.terrain = %s";
            $params[] = $terrain;
        }

        $sql .= " ORDER BY e.updated_at DESC LIMIT %d OFFSET %d";
        $params[] = $limit;
        $params[] = $offset;

        if (empty($params)) {
            return $wpdb->get_results($sql);
        }

        return $wpdb->get_results($wpdb->prepare($sql, $params));
    }

    /**
     * Copy encounter table (for copying public tables)
     */
    public static function copy_encounter_table($source_table_id, $user_id, $new_name = null) {
        global $wpdb;

        $source = self::get_custom_encounter_table($source_table_id);

        if (!$source) {
            return new WP_Error('not_found', 'Source encounter table not found.');
        }

        // Can only copy public tables or own tables
        if ($source->is_public != 1 && $source->user_id != $user_id) {
            return new WP_Error('unauthorized', 'Cannot copy private encounter table.');
        }

        $name = $new_name ? $new_name : 'Copy of ' . $source->name;

        return self::save_custom_encounters(
            $user_id,
            $name,
            $source->terrain,
            $source->encounters_data,
            $source->description,
            false, // Don't make copies public by default
            null // New table
        );
    }

    // =====================
    // CUSTOM HEX DESCRIPTION OPERATIONS
    // =====================

    /**
     * Get custom hex descriptions table name
     */
    public static function get_custom_hex_descriptions_table() {
        global $wpdb;
        return $wpdb->prefix . 'hexgrinder_custom_hex_descriptions';
    }

    /**
     * Save custom hex descriptions
     *
     * descriptions_data structure:
     * {
     *   "terrains": ["description 1", "description 2", ...],
     *   "features": ["feature 1", "feature 2", ...],
     *   "atmosphere": ["atmosphere 1", "atmosphere 2", ...]
     * }
     */
    public static function save_custom_hex_descriptions($user_id, $name, $terrain, $descriptions_data, $description = '', $is_public = false, $table_id = null) {
        global $wpdb;
        $table = self::get_custom_hex_descriptions_table();

        // Validate descriptions data
        $descriptions = json_decode($descriptions_data, true);
        if (!$descriptions || !is_array($descriptions)) {
            return new WP_Error('invalid_data', 'Invalid descriptions data format.');
        }

        // Validate structure - must have at least terrains array
        if (!isset($descriptions['terrains']) || !is_array($descriptions['terrains'])) {
            return new WP_Error('invalid_data', 'Descriptions must include a terrains array.');
        }

        // Validate minimum descriptions
        if (count($descriptions['terrains']) < 3) {
            return new WP_Error('invalid_data', 'Descriptions table must have at least 3 terrain descriptions.');
        }

        $data = array(
            'user_id' => $user_id,
            'name' => $name,
            'terrain' => $terrain,
            'description' => $description,
            'descriptions_data' => $descriptions_data,
            'is_public' => $is_public ? 1 : 0,
            'updated_at' => current_time('mysql')
        );

        if ($table_id) {
            // Update existing
            $existing = $wpdb->get_row($wpdb->prepare(
                "SELECT * FROM $table WHERE id = %d", $table_id
            ));

            if (!$existing || $existing->user_id != $user_id) {
                return new WP_Error('unauthorized', 'Permission denied.');
            }

            $result = $wpdb->update(
                $table,
                $data,
                array('id' => $table_id),
                array('%d', '%s', '%s', '%s', '%s', '%d', '%s'),
                array('%d')
            );

            return $result !== false ? $table_id : new WP_Error('db_error', 'Update failed.');
        } else {
            // Insert new
            $data['created_at'] = current_time('mysql');
            $result = $wpdb->insert(
                $table,
                $data,
                array('%d', '%s', '%s', '%s', '%s', '%d', '%s', '%s')
            );

            return $result !== false ? $wpdb->insert_id : new WP_Error('db_error', 'Insert failed.');
        }
    }

    /**
     * Get user's custom hex description tables
     */
    public static function get_user_custom_hex_descriptions($user_id, $terrain = null) {
        global $wpdb;
        $table = self::get_custom_hex_descriptions_table();

        $sql = "SELECT id, name, terrain, description, is_active, is_public,
                created_at, updated_at
                FROM $table WHERE user_id = %d";

        $params = array($user_id);

        if ($terrain) {
            $sql .= " AND terrain = %s";
            $params[] = $terrain;
        }

        $sql .= " ORDER BY terrain ASC, updated_at DESC";

        return $wpdb->get_results($wpdb->prepare($sql, $params));
    }

    /**
     * Get a single custom hex description table by ID
     */
    public static function get_custom_hex_description_table($table_id) {
        global $wpdb;
        $table = self::get_custom_hex_descriptions_table();

        return $wpdb->get_row($wpdb->prepare(
            "SELECT * FROM $table WHERE id = %d",
            $table_id
        ));
    }

    /**
     * Set active hex description table
     */
    public static function set_active_custom_hex_descriptions($user_id, $table_id, $active) {
        global $wpdb;
        $table_name = self::get_custom_hex_descriptions_table();

        $description_table = $wpdb->get_row($wpdb->prepare(
            "SELECT * FROM $table_name WHERE id = %d", $table_id
        ));

        if (!$description_table || $description_table->user_id != $user_id) {
            return new WP_Error('unauthorized', 'Permission denied.');
        }

        if ($active) {
            // Deactivate other tables for same terrain
            $wpdb->update(
                $table_name,
                array('is_active' => 0),
                array('user_id' => $user_id, 'terrain' => $description_table->terrain),
                array('%d'),
                array('%d', '%s')
            );
        }

        $result = $wpdb->update(
            $table_name,
            array('is_active' => $active ? 1 : 0),
            array('id' => $table_id),
            array('%d'),
            array('%d')
        );

        return $result !== false;
    }

    /**
     * Get active custom hex description table for user and terrain
     */
    public static function get_active_custom_hex_descriptions($user_id, $terrain) {
        global $wpdb;
        $table = self::get_custom_hex_descriptions_table();

        return $wpdb->get_row($wpdb->prepare(
            "SELECT * FROM $table WHERE user_id = %d AND terrain = %s AND is_active = 1 LIMIT 1",
            $user_id,
            $terrain
        ));
    }

    /**
     * Delete custom hex description table
     */
    public static function delete_custom_hex_description_table($table_id, $user_id) {
        global $wpdb;
        $table = self::get_custom_hex_descriptions_table();

        // Verify ownership
        $description_table = self::get_custom_hex_description_table($table_id);
        if (!$description_table || $description_table->user_id != $user_id) {
            return new WP_Error('unauthorized', 'Permission denied.');
        }

        $result = $wpdb->delete(
            $table,
            array('id' => $table_id),
            array('%d')
        );

        return $result !== false;
    }

    /**
     * Get public custom hex description tables
     */
    public static function get_public_custom_hex_descriptions($terrain = null, $limit = 50, $offset = 0) {
        global $wpdb;
        $table = self::get_custom_hex_descriptions_table();

        $sql = "SELECT e.id, e.name, e.terrain, e.description, e.user_id,
                e.created_at, e.updated_at, u.display_name as author_name
                FROM $table e
                LEFT JOIN {$wpdb->users} u ON e.user_id = u.ID
                WHERE e.is_public = 1";

        $params = array();

        if ($terrain) {
            $sql .= " AND e.terrain = %s";
            $params[] = $terrain;
        }

        $sql .= " ORDER BY e.updated_at DESC LIMIT %d OFFSET %d";
        $params[] = $limit;
        $params[] = $offset;

        if (empty($params)) {
            return $wpdb->get_results($sql);
        }

        return $wpdb->get_results($wpdb->prepare($sql, $params));
    }

    /**
     * Copy hex description table (for copying public tables)
     */
    public static function copy_hex_description_table($source_table_id, $user_id, $new_name = null) {
        global $wpdb;

        $source = self::get_custom_hex_description_table($source_table_id);

        if (!$source) {
            return new WP_Error('not_found', 'Source hex description table not found.');
        }

        // Can only copy public tables or own tables
        if ($source->is_public != 1 && $source->user_id != $user_id) {
            return new WP_Error('unauthorized', 'Cannot copy private hex description table.');
        }

        $name = $new_name ? $new_name : 'Copy of ' . $source->name;

        return self::save_custom_hex_descriptions(
            $user_id,
            $name,
            $source->terrain,
            $source->descriptions_data,
            $source->description,
            false, // Don't make copies public by default
            null // New table
        );
    }
}
