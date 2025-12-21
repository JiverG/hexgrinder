<?php
/**
 * HexGrinder API Handler
 * 
 * Handles all AJAX requests for the HexGrinder application.
 */

if (!defined('ABSPATH')) {
    exit;
}

class HexGrinder_API {
    
    /**
     * Verify nonce and user authentication
     */
    private static function verify_request($require_login = true) {
        // Check nonce
        if (!isset($_POST['nonce']) || !wp_verify_nonce($_POST['nonce'], 'hexgrinder_nonce')) {
            wp_send_json_error(array('message' => 'Invalid security token. Please refresh the page.'), 403);
            return false;
        }
        
        // Check login
        if ($require_login && !is_user_logged_in()) {
            wp_send_json_error(array('message' => 'You must be logged in to perform this action.'), 401);
            return false;
        }
        
        return true;
    }
    
    /**
     * Save a map
     */
    public static function save_map() {
        if (!self::verify_request()) {
            return;
        }
        
        $user_id = get_current_user_id();
        $map_name = isset($_POST['map_name']) ? sanitize_text_field($_POST['map_name']) : '';
        $map_data = isset($_POST['map_data']) ? wp_unslash($_POST['map_data']) : '';
        $map_id = isset($_POST['map_id']) ? intval($_POST['map_id']) : null;
        
        // Validate
        if (empty($map_name)) {
            wp_send_json_error(array('message' => 'Map name is required.'), 400);
            return;
        }
        
        if (empty($map_data)) {
            wp_send_json_error(array('message' => 'Map data is required.'), 400);
            return;
        }
        
        // Validate JSON
        $decoded = json_decode($map_data);
        if (json_last_error() !== JSON_ERROR_NONE) {
            wp_send_json_error(array('message' => 'Invalid map data format.'), 400);
            return;
        }
        
        // Save to database
        $result = HexGrinder_DB::save_map($user_id, $map_name, $map_data, $map_id);
        
        if (is_wp_error($result)) {
            wp_send_json_error(array('message' => $result->get_error_message()), 500);
            return;
        }
        
        wp_send_json_success(array(
            'message' => 'Map saved successfully!',
            'map_id' => $result,
            'updated_at' => current_time('mysql')
        ));
    }
    
    /**
     * Auto-save a map (lighter version for frequent saves)
     */
    public static function auto_save() {
        if (!self::verify_request()) {
            return;
        }
        
        $user_id = get_current_user_id();
        $map_id = isset($_POST['map_id']) ? intval($_POST['map_id']) : null;
        $map_data = isset($_POST['map_data']) ? wp_unslash($_POST['map_data']) : '';
        
        if (!$map_id) {
            wp_send_json_error(array('message' => 'Map ID required for auto-save.'), 400);
            return;
        }
        
        // Verify user can edit this map
        if (!HexGrinder_DB::user_can_edit_map($user_id, $map_id)) {
            wp_send_json_error(array('message' => 'Permission denied.'), 403);
            return;
        }
        
        // Get existing map to preserve name
        $existing = HexGrinder_DB::get_map($map_id);
        if (!$existing) {
            wp_send_json_error(array('message' => 'Map not found.'), 404);
            return;
        }
        
        // Save with existing name
        $result = HexGrinder_DB::save_map($user_id, $existing->map_name, $map_data, $map_id);
        
        if (is_wp_error($result)) {
            wp_send_json_error(array('message' => $result->get_error_message()), 500);
            return;
        }
        
        wp_send_json_success(array(
            'message' => 'Auto-saved',
            'timestamp' => current_time('mysql')
        ));
    }
    
    /**
     * Load a map
     */
    public static function load_map() {
        if (!self::verify_request()) {
            return;
        }
        
        $user_id = get_current_user_id();
        $map_id = isset($_POST['map_id']) ? intval($_POST['map_id']) : 0;
        
        if (!$map_id) {
            wp_send_json_error(array('message' => 'Map ID is required.'), 400);
            return;
        }
        
        // Check permission
        if (!HexGrinder_DB::user_can_view_map($user_id, $map_id)) {
            wp_send_json_error(array('message' => 'You do not have permission to view this map.'), 403);
            return;
        }
        
        $map = HexGrinder_DB::get_map($map_id);
        
        if (!$map) {
            wp_send_json_error(array('message' => 'Map not found.'), 404);
            return;
        }
        
        // Determine user's access level
        $can_edit = HexGrinder_DB::user_can_edit_map($user_id, $map_id);
        $is_owner = $map->user_id == $user_id;
        
        wp_send_json_success(array(
            'map' => array(
                'id' => $map->id,
                'name' => $map->map_name,
                'data' => $map->map_data,
                'biome_set' => $map->biome_set,
                'hexes_explored' => $map->hexes_explored,
                'hexes_revealed' => $map->hexes_revealed,
                'created_at' => $map->created_at,
                'updated_at' => $map->updated_at,
                'is_public' => $map->is_public
            ),
            'permissions' => array(
                'can_edit' => $can_edit,
                'is_owner' => $is_owner
            )
        ));
    }
    
    /**
     * Delete a map
     */
    public static function delete_map() {
        if (!self::verify_request()) {
            return;
        }
        
        $user_id = get_current_user_id();
        $map_id = isset($_POST['map_id']) ? intval($_POST['map_id']) : 0;
        
        if (!$map_id) {
            wp_send_json_error(array('message' => 'Map ID is required.'), 400);
            return;
        }
        
        $result = HexGrinder_DB::delete_map($map_id, $user_id);
        
        if (is_wp_error($result)) {
            wp_send_json_error(array('message' => $result->get_error_message()), 500);
            return;
        }
        
        if (!$result) {
            wp_send_json_error(array('message' => 'Failed to delete map.'), 500);
            return;
        }
        
        wp_send_json_success(array('message' => 'Map deleted successfully.'));
    }
    
    /**
     * List user's maps
     */
    public static function list_maps() {
        if (!self::verify_request()) {
            return;
        }
        
        $user_id = get_current_user_id();
        $limit = isset($_POST['limit']) ? intval($_POST['limit']) : 50;
        $offset = isset($_POST['offset']) ? intval($_POST['offset']) : 0;
        $include_shared = isset($_POST['include_shared']) ? (bool)$_POST['include_shared'] : true;
        
        $maps = HexGrinder_DB::get_user_maps($user_id, $limit, $offset, $include_shared);
        $total = HexGrinder_DB::count_user_maps($user_id);
        
        // Format response
        $formatted_maps = array();
        foreach ($maps as $map) {
            $formatted_maps[] = array(
                'id' => $map->id,
                'name' => $map->map_name,
                'biome_set' => $map->biome_set,
                'hexes_explored' => $map->hexes_explored,
                'hexes_revealed' => $map->hexes_revealed,
                'created_at' => $map->created_at,
                'updated_at' => $map->updated_at,
                'is_public' => $map->is_public,
                'access_type' => $map->access_type,
                'owner_name' => $map->owner_name,
                'thumbnail' => $map->thumbnail
            );
        }
        
        wp_send_json_success(array(
            'maps' => $formatted_maps,
            'total' => $total,
            'limit' => $limit,
            'offset' => $offset
        ));
    }
    
    /**
     * Get public maps
     */
    public static function get_public_maps() {
        // No login required for public maps
        if (!isset($_POST['nonce']) || !wp_verify_nonce($_POST['nonce'], 'hexgrinder_nonce')) {
            wp_send_json_error(array('message' => 'Invalid security token.'), 403);
            return;
        }
        
        $limit = isset($_POST['limit']) ? intval($_POST['limit']) : 20;
        $offset = isset($_POST['offset']) ? intval($_POST['offset']) : 0;
        
        $maps = HexGrinder_DB::get_public_maps($limit, $offset);
        
        wp_send_json_success(array(
            'maps' => $maps,
            'limit' => $limit,
            'offset' => $offset
        ));
    }
    
    /**
     * Share a map
     */
    public static function share_map() {
        if (!self::verify_request()) {
            return;
        }
        
        $user_id = get_current_user_id();
        $map_id = isset($_POST['map_id']) ? intval($_POST['map_id']) : 0;
        $action = isset($_POST['share_action']) ? sanitize_text_field($_POST['share_action']) : '';
        
        if (!$map_id) {
            wp_send_json_error(array('message' => 'Map ID is required.'), 400);
            return;
        }
        
        switch ($action) {
            case 'share_user':
                // Share with specific user by email
                $email = isset($_POST['email']) ? sanitize_email($_POST['email']) : '';
                $permission = isset($_POST['permission']) ? sanitize_text_field($_POST['permission']) : 'view';
                
                if (!is_email($email)) {
                    wp_send_json_error(array('message' => 'Invalid email address.'), 400);
                    return;
                }
                
                $target_user = get_user_by('email', $email);
                if (!$target_user) {
                    wp_send_json_error(array('message' => 'No user found with that email address.'), 404);
                    return;
                }
                
                $result = HexGrinder_DB::share_map($map_id, $user_id, $target_user->ID, $permission);
                
                if (is_wp_error($result)) {
                    wp_send_json_error(array('message' => $result->get_error_message()), 500);
                    return;
                }
                
                wp_send_json_success(array(
                    'message' => 'Map shared with ' . $target_user->display_name,
                    'shared_with' => array(
                        'id' => $target_user->ID,
                        'name' => $target_user->display_name,
                        'permission' => $permission
                    )
                ));
                break;
                
            case 'unshare_user':
                // Remove share from specific user
                $target_user_id = isset($_POST['target_user_id']) ? intval($_POST['target_user_id']) : 0;
                
                if (!$target_user_id) {
                    wp_send_json_error(array('message' => 'Target user ID is required.'), 400);
                    return;
                }
                
                $result = HexGrinder_DB::unshare_map($map_id, $user_id, $target_user_id);
                
                if (is_wp_error($result)) {
                    wp_send_json_error(array('message' => $result->get_error_message()), 500);
                    return;
                }
                
                wp_send_json_success(array('message' => 'Share removed.'));
                break;
                
            case 'set_public':
                // Toggle public status
                $is_public = isset($_POST['is_public']) ? (bool)$_POST['is_public'] : false;
                
                $result = HexGrinder_DB::set_map_public($map_id, $user_id, $is_public);
                
                if (is_wp_error($result)) {
                    wp_send_json_error(array('message' => $result->get_error_message()), 500);
                    return;
                }
                
                wp_send_json_success(array(
                    'message' => $is_public ? 'Map is now public.' : 'Map is now private.',
                    'is_public' => $is_public
                ));
                break;
                
            case 'get_shares':
                // Get list of users map is shared with
                $map = HexGrinder_DB::get_map($map_id);
                if (!$map || $map->user_id != $user_id) {
                    wp_send_json_error(array('message' => 'Permission denied.'), 403);
                    return;
                }
                
                $shares = HexGrinder_DB::get_map_shares($map_id);
                
                wp_send_json_success(array(
                    'shares' => $shares,
                    'is_public' => $map->is_public
                ));
                break;
                
            default:
                wp_send_json_error(array('message' => 'Invalid action.'), 400);
        }
    }
    
    /**
     * Save user settings
     */
    public static function save_settings() {
        if (!self::verify_request()) {
            return;
        }
        
        $user_id = get_current_user_id();
        
        $settings = array();
        
        if (isset($_POST['preferred_tileset'])) {
            $settings['preferred_tileset'] = sanitize_text_field($_POST['preferred_tileset']);
        }
        
        if (isset($_POST['preferred_biome'])) {
            $settings['preferred_biome'] = sanitize_text_field($_POST['preferred_biome']);
        }
        
        if (isset($_POST['auto_save'])) {
            $settings['auto_save'] = (bool)$_POST['auto_save'];
        }
        
        if (isset($_POST['settings_json'])) {
            $settings['settings_json'] = json_decode(wp_unslash($_POST['settings_json']), true);
        }
        
        $result = HexGrinder_DB::save_user_settings($user_id, $settings);
        
        if ($result === false) {
            wp_send_json_error(array('message' => 'Failed to save settings.'), 500);
            return;
        }
        
        wp_send_json_success(array('message' => 'Settings saved.'));
    }
    
    /**
     * Get user settings
     */
    public static function get_settings() {
        if (!self::verify_request()) {
            return;
        }
        
        $user_id = get_current_user_id();
        $settings = HexGrinder_DB::get_user_settings($user_id);
        
        wp_send_json_success(array(
            'settings' => array(
                'preferred_tileset' => $settings->preferred_tileset,
                'preferred_biome' => $settings->preferred_biome,
                'auto_save' => (bool)$settings->auto_save,
                'settings_json' => json_decode($settings->settings_json, true)
            )
        ));
    }

    /**
     * Save a template map
     */
    public static function save_template() {
        if (!self::verify_request()) {
            return;
        }

        $user_id = get_current_user_id();
        $map_name = isset($_POST['map_name']) ? sanitize_text_field($_POST['map_name']) : '';
        $map_data = isset($_POST['map_data']) ? wp_unslash($_POST['map_data']) : '';
        $template_id = isset($_POST['template_id']) ? intval($_POST['template_id']) : null;
        $is_public = isset($_POST['is_public']) ? (bool)$_POST['is_public'] : false;

        // Validate
        if (empty($map_name)) {
            wp_send_json_error(array('message' => 'Template name is required.'), 400);
            return;
        }

        if (empty($map_data)) {
            wp_send_json_error(array('message' => 'Template data is required.'), 400);
            return;
        }

        // Validate JSON
        $decoded = json_decode($map_data, true);
        if (json_last_error() !== JSON_ERROR_NONE) {
            wp_send_json_error(array('message' => 'Invalid template data format.'), 400);
            return;
        }

        // Ensure is_template flag is set
        if (!isset($decoded['is_template']) || !$decoded['is_template']) {
            wp_send_json_error(array('message' => 'Data must be marked as a template.'), 400);
            return;
        }

        // Use the regular save_map function but ensure template flags are set
        $result = HexGrinder_DB::save_map($user_id, $map_name, $map_data, $template_id);

        if (is_wp_error($result)) {
            wp_send_json_error(array('message' => $result->get_error_message()), 500);
            return;
        }

        // Update the is_template and map_type flags
        global $wpdb;
        $table = $wpdb->prefix . 'hexgrinder_maps';
        $wpdb->update(
            $table,
            array(
                'is_template' => 1,
                'map_type' => 'template',
                'is_public' => $is_public ? 1 : 0
            ),
            array('id' => $result),
            array('%d', '%s', '%d'),
            array('%d')
        );

        wp_send_json_success(array(
            'message' => 'Template saved successfully!',
            'template_id' => $result,
            'updated_at' => current_time('mysql')
        ));
    }

    /**
     * Load a template for use in explorer
     */
    public static function use_template() {
        if (!self::verify_request()) {
            return;
        }

        $user_id = get_current_user_id();
        $template_id = isset($_POST['template_id']) ? intval($_POST['template_id']) : 0;

        if (!$template_id) {
            wp_send_json_error(array('message' => 'Template ID is required.'), 400);
            return;
        }

        // Check permission
        if (!HexGrinder_DB::user_can_view_map($user_id, $template_id)) {
            wp_send_json_error(array('message' => 'You do not have permission to use this template.'), 403);
            return;
        }

        $template = HexGrinder_DB::get_map($template_id);

        if (!$template) {
            wp_send_json_error(array('message' => 'Template not found.'), 404);
            return;
        }

        if (!$template->is_template) {
            wp_send_json_error(array('message' => 'This is not a template map.'), 400);
            return;
        }

        wp_send_json_success(array(
            'template' => array(
                'id' => $template->id,
                'name' => $template->map_name,
                'data' => $template->map_data,
                'biome_set' => $template->biome_set,
                'created_at' => $template->created_at,
                'updated_at' => $template->updated_at
            )
        ));
    }

    /**
     * Generate random encounter for a terrain (server-side)
     * Memory optimization: Encounter tables no longer loaded client-side
     * Checks for active custom encounter tables first, then biome-specific tables, then falls back to defaults
     * Supports optional chaos_bonus parameter (1-9) that shifts encounter selection toward higher entries
     */
    public static function generate_encounter() {
        if (!self::verify_request(false)) { // No login required
            return;
        }

        $terrain = isset($_POST['terrain']) ? sanitize_text_field($_POST['terrain']) : '';
        $biome_set = isset($_POST['biome_set']) ? sanitize_text_field($_POST['biome_set']) : 'standard';
        $chaos_bonus = isset($_POST['chaos_bonus']) ? intval($_POST['chaos_bonus']) : 0;

        // Clamp chaos bonus to valid range (0-9)
        $chaos_bonus = max(0, min(9, $chaos_bonus));

        if (empty($terrain)) {
            wp_send_json_error(array('message' => 'Terrain type is required.'), 400);
            return;
        }

        $encounters_data = null;
        $is_custom = false;

        // Check if logged-in user has active custom table for this terrain
        if (is_user_logged_in()) {
            $user_id = get_current_user_id();
            $custom_table = HexGrinder_DB::get_active_custom_encounters($user_id, $terrain);

            if ($custom_table) {
                $encounters_data = json_decode($custom_table->encounters_data, true);
                $is_custom = true;
            }
        }

        // Fallback to biome-specific or default encounter file if no custom table
        if (!$encounters_data) {
            // Try biome-specific encounter file first (e.g., encounters/frozen_north/forest.json)
            $biome_encounter_file = HEXGRINDER_PLUGIN_DIR . 'encounters/' . $biome_set . '/' . $terrain . '.json';
            $default_encounter_file = HEXGRINDER_PLUGIN_DIR . 'encounters/' . $terrain . '.json';

            // Use biome-specific file if it exists, otherwise fall back to default
            $encounter_file = (file_exists($biome_encounter_file) && $biome_set !== 'standard')
                ? $biome_encounter_file
                : $default_encounter_file;

            if (!file_exists($encounter_file)) {
                wp_send_json_success(array(
                    'encounter' => array(
                        'type' => 'none',
                        'text' => 'No encounter - the area is quiet'
                    )
                ));
                return;
            }

            $json_content = file_get_contents($encounter_file);
            $data = json_decode($json_content, true);

            if (!$data || !isset($data['encounters']) || empty($data['encounters'])) {
                wp_send_json_success(array(
                    'encounter' => array(
                        'type' => 'none',
                        'text' => 'No encounter - the area is quiet'
                    )
                ));
                return;
            }

            $encounters_data = $data['encounters'];
        }

        if (empty($encounters_data)) {
            wp_send_json_success(array(
                'encounter' => array(
                    'type' => 'none',
                    'text' => 'No encounter - the area is quiet'
                )
            ));
            return;
        }

        // Select random encounter with optional chaos bonus
        $max_index = count($encounters_data) - 1;
        $base_roll = rand(0, $max_index);

        // Apply chaos bonus if provided (shifts toward higher entries)
        $index = $base_roll + $chaos_bonus;

        // Clamp to valid range
        $index = min($index, $max_index);

        $encounter = $encounters_data[$index];

        // Add roll information
        $encounter['roll'] = $index + 1;
        $encounter['maxRoll'] = count($encounters_data);
        $encounter['isCustom'] = $is_custom;
        if ($chaos_bonus > 0) {
            $encounter['chaosBonus'] = $chaos_bonus;
            $encounter['baseRoll'] = $base_roll + 1;
        }

        wp_send_json_success(array(
            'encounter' => $encounter
        ));
    }

    /**
     * Generate random hex description (server-side)
     * Memory optimization: Description tables no longer loaded client-side
     * Checks for active custom hex description tables first, then falls back to defaults
     */
    public static function generate_hex_description() {
        if (!self::verify_request(false)) { // No login required
            return;
        }

        $terrain = isset($_POST['terrain']) ? sanitize_text_field($_POST['terrain']) : '';
        $biome_set = isset($_POST['biome_set']) ? sanitize_text_field($_POST['biome_set']) : 'standard';

        if (empty($terrain)) {
            wp_send_json_error(array('message' => 'Terrain type is required.'), 400);
            return;
        }

        $custom_data = null;
        $is_custom = false;

        // Check if logged-in user has active custom table for this terrain
        if (is_user_logged_in()) {
            $user_id = get_current_user_id();
            $custom_table = HexGrinder_DB::get_active_custom_hex_descriptions($user_id, $terrain);

            if ($custom_table) {
                $custom_data = json_decode($custom_table->descriptions_data, true);
                $is_custom = true;
            }
        }

        // Use custom data if available, otherwise load from file
        if ($custom_data) {
            $data = $custom_data;
            // Custom data structure: { terrains: [...], features: [...], atmosphere: [...] }
            // Convert to match the file structure for unified processing
            $data = array(
                'terrains' => array($terrain => isset($custom_data['terrains']) ? $custom_data['terrains'] : array()),
                'features' => array($terrain => isset($custom_data['features']) ? $custom_data['features'] : array()),
                'atmosphere' => isset($custom_data['atmosphere']) ? $custom_data['atmosphere'] : array()
            );
        } else {
            // Determine biome file
            $biome_files = array(
                'standard' => 'hex_descriptions_standard.json',
                'frozen_north' => 'hex_descriptions_frozen_north.json',
                'deep_dark' => 'hex_descriptions_deep_dark.json'
            );

            $biome_file = isset($biome_files[$biome_set]) ? $biome_files[$biome_set] : $biome_files['standard'];
            $description_file = HEXGRINDER_PLUGIN_DIR . 'encounters/' . $biome_file;

            if (!file_exists($description_file)) {
                wp_send_json_success(array(
                    'description' => 'You survey the surrounding terrain.',
                    'isCustom' => false
                ));
                return;
            }

            $json_content = file_get_contents($description_file);
            $data = json_decode($json_content, true);

            if (!$data) {
                wp_send_json_success(array(
                    'description' => 'You survey the surrounding terrain.',
                    'isCustom' => false
                ));
                return;
            }
        }

        $description = '';

        // Get terrain-specific description
        if (isset($data['terrains'][$terrain]) && !empty($data['terrains'][$terrain])) {
            $terrain_descriptions = $data['terrains'][$terrain];
            $description = $terrain_descriptions[array_rand($terrain_descriptions)];
        } else {
            $description = 'You survey the surrounding terrain.';
        }

        // Add terrain-specific feature (40% chance)
        if (isset($data['features'][$terrain]) && !empty($data['features'][$terrain]) && rand(1, 100) <= 40) {
            $terrain_features = $data['features'][$terrain];
            $feature = $terrain_features[array_rand($terrain_features)];
            $description .= ' ' . $feature;
        }

        // Add atmosphere (25% chance)
        if (isset($data['atmosphere']) && !empty($data['atmosphere']) && rand(1, 100) <= 25) {
            $atmosphere = $data['atmosphere'][array_rand($data['atmosphere'])];
            $description .= ' ' . $atmosphere;
        }

        wp_send_json_success(array(
            'description' => $description,
            'isCustom' => $is_custom
        ));
    }

    /**
     * Add travel log entry
     * Memory optimization: Travel log stored server-side instead of in client memory
     */
    public static function add_travel_log_entry() {
        if (!self::verify_request()) {
            return;
        }

        $map_id = isset($_POST['map_id']) ? intval($_POST['map_id']) : 0;
        $hex_q = isset($_POST['hex_q']) ? intval($_POST['hex_q']) : 0;
        $hex_r = isset($_POST['hex_r']) ? intval($_POST['hex_r']) : 0;
        $event_type = isset($_POST['event_type']) ? sanitize_text_field($_POST['event_type']) : 'exploration';
        $event_data = isset($_POST['event_data']) ? sanitize_textarea_field($_POST['event_data']) : '';

        if (!$map_id) {
            wp_send_json_error(array('message' => 'Map ID is required.'), 400);
            return;
        }

        global $wpdb;
        $table = $wpdb->prefix . 'hexgrinder_travel_log';

        $result = $wpdb->insert(
            $table,
            array(
                'map_id' => $map_id,
                'hex_q' => $hex_q,
                'hex_r' => $hex_r,
                'event_type' => $event_type,
                'event_data' => $event_data,
                'created_at' => current_time('mysql')
            ),
            array('%d', '%d', '%d', '%s', '%s', '%s')
        );

        if ($result === false) {
            wp_send_json_error(array('message' => 'Failed to save travel log entry.'), 500);
            return;
        }

        wp_send_json_success(array(
            'message' => 'Travel log entry saved.',
            'entry_id' => $wpdb->insert_id
        ));
    }

    /**
     * Get travel log entries (paginated)
     * Memory optimization: Only loads recent entries, not entire log
     */
    public static function get_travel_log() {
        if (!self::verify_request()) {
            return;
        }

        $map_id = isset($_POST['map_id']) ? intval($_POST['map_id']) : 0;
        $limit = isset($_POST['limit']) ? intval($_POST['limit']) : 50;
        $offset = isset($_POST['offset']) ? intval($_POST['offset']) : 0;

        if (!$map_id) {
            wp_send_json_error(array('message' => 'Map ID is required.'), 400);
            return;
        }

        global $wpdb;
        $table = $wpdb->prefix . 'hexgrinder_travel_log';

        // Get total count
        $total = $wpdb->get_var($wpdb->prepare(
            "SELECT COUNT(*) FROM $table WHERE map_id = %d",
            $map_id
        ));

        // Get paginated entries (most recent first)
        $entries = $wpdb->get_results($wpdb->prepare(
            "SELECT * FROM $table
             WHERE map_id = %d
             ORDER BY created_at DESC
             LIMIT %d OFFSET %d",
            $map_id,
            $limit,
            $offset
        ));

        wp_send_json_success(array(
            'entries' => $entries,
            'total' => intval($total),
            'limit' => $limit,
            'offset' => $offset
        ));
    }

    /**
     * Save or update a single hex
     * Memory optimization: Hexes stored server-side, only visible ones loaded client-side
     */
    public static function save_hex() {
        if (!self::verify_request()) {
            return;
        }

        $map_id = isset($_POST['map_id']) ? intval($_POST['map_id']) : 0;
        $hex_q = isset($_POST['hex_q']) ? intval($_POST['hex_q']) : 0;
        $hex_r = isset($_POST['hex_r']) ? intval($_POST['hex_r']) : 0;
        $hex_data = isset($_POST['hex_data']) ? $_POST['hex_data'] : array();

        if (!$map_id) {
            wp_send_json_error(array('message' => 'Map ID is required.'), 400);
            return;
        }

        global $wpdb;
        $table = $wpdb->prefix . 'hexgrinder_hexes';

        // Prepare hex data
        $data = array(
            'map_id' => $map_id,
            'hex_q' => $hex_q,
            'hex_r' => $hex_r,
            'terrain' => isset($hex_data['terrain']) ? sanitize_text_field($hex_data['terrain']) : null,
            'revealed' => isset($hex_data['revealed']) ? intval($hex_data['revealed']) : 0,
            'explored' => isset($hex_data['explored']) ? intval($hex_data['explored']) : 0,
            'description' => isset($hex_data['description']) ? sanitize_textarea_field($hex_data['description']) : '',
            'note' => isset($hex_data['note']) ? sanitize_textarea_field($hex_data['note']) : '',
            'has_settlement' => isset($hex_data['hasSettlement']) ? intval($hex_data['hasSettlement']) : 0,
            'settlement_type' => isset($hex_data['settlementType']) ? sanitize_text_field($hex_data['settlementType']) : null,
            'settlement_icon' => isset($hex_data['settlementIcon']) ? sanitize_text_field($hex_data['settlementIcon']) : null,
            'settlement_data' => isset($hex_data['settlementData']) ? wp_json_encode($hex_data['settlementData']) : null,
            'dungeon_id' => isset($hex_data['dungeonId']) ? intval($hex_data['dungeonId']) : null,
            'from_template' => isset($hex_data['fromTemplate']) ? intval($hex_data['fromTemplate']) : 0
        );

        // Try to update existing hex first
        $existing = $wpdb->get_row($wpdb->prepare(
            "SELECT id FROM $table WHERE map_id = %d AND hex_q = %d AND hex_r = %d",
            $map_id, $hex_q, $hex_r
        ));

        if ($existing) {
            $result = $wpdb->update(
                $table,
                $data,
                array('id' => $existing->id),
                array('%d', '%d', '%d', '%s', '%d', '%d', '%s', '%s', '%d', '%s', '%s', '%s', '%d', '%d'),
                array('%d')
            );
        } else {
            $result = $wpdb->insert(
                $table,
                $data,
                array('%d', '%d', '%d', '%s', '%d', '%d', '%s', '%s', '%d', '%s', '%s', '%s', '%d', '%d')
            );
        }

        if ($result === false) {
            wp_send_json_error(array('message' => 'Failed to save hex.'), 500);
            return;
        }

        wp_send_json_success(array(
            'message' => 'Hex saved successfully.',
            'hex_id' => $existing ? $existing->id : $wpdb->insert_id
        ));
    }

    /**
     * Save multiple hexes in bulk (for map save)
     */
    public static function save_hexes_bulk() {
        if (!self::verify_request()) {
            return;
        }

        $map_id = isset($_POST['map_id']) ? intval($_POST['map_id']) : 0;
        $hexes_json = isset($_POST['hexes']) ? $_POST['hexes'] : '';
        $hexes_data = is_string($hexes_json) ? json_decode(stripslashes($hexes_json), true) : $hexes_json;

        if (!$map_id) {
            wp_send_json_error(array('message' => 'Map ID is required.'), 400);
            return;
        }

        if (empty($hexes_data) || !is_array($hexes_data)) {
            wp_send_json_error(array('message' => 'Hexes data is required.'), 400);
            return;
        }

        global $wpdb;
        $table = $wpdb->prefix . 'hexgrinder_hexes';
        $saved_count = 0;
        $updated_count = 0;

        foreach ($hexes_data as $hex) {
            if (!isset($hex['q']) || !isset($hex['r'])) {
                continue;
            }

            $hex_q = intval($hex['q']);
            $hex_r = intval($hex['r']);

            $data = array(
                'map_id' => $map_id,
                'hex_q' => $hex_q,
                'hex_r' => $hex_r,
                'terrain' => isset($hex['terrain']) ? sanitize_text_field($hex['terrain']) : null,
                'revealed' => isset($hex['revealed']) ? intval($hex['revealed']) : 0,
                'explored' => isset($hex['explored']) ? intval($hex['explored']) : 0,
                'description' => isset($hex['description']) ? sanitize_textarea_field($hex['description']) : '',
                'note' => isset($hex['note']) ? sanitize_textarea_field($hex['note']) : '',
                'has_settlement' => isset($hex['hasSettlement']) ? intval($hex['hasSettlement']) : 0,
                'settlement_type' => isset($hex['settlementType']) ? sanitize_text_field($hex['settlementType']) : null,
                'settlement_icon' => isset($hex['settlementIcon']) ? sanitize_text_field($hex['settlementIcon']) : null,
                'settlement_data' => isset($hex['settlementData']) ? wp_json_encode($hex['settlementData']) : null,
                'dungeon_id' => isset($hex['dungeonId']) ? intval($hex['dungeonId']) : null,
                'from_template' => isset($hex['fromTemplate']) ? intval($hex['fromTemplate']) : 0
            );

            $existing = $wpdb->get_row($wpdb->prepare(
                "SELECT id FROM $table WHERE map_id = %d AND hex_q = %d AND hex_r = %d",
                $map_id, $hex_q, $hex_r
            ));

            if ($existing) {
                $wpdb->update(
                    $table,
                    $data,
                    array('id' => $existing->id),
                    array('%d', '%d', '%d', '%s', '%d', '%d', '%s', '%s', '%d', '%s', '%s', '%s', '%d', '%d'),
                    array('%d')
                );
                $updated_count++;
            } else {
                $wpdb->insert(
                    $table,
                    $data,
                    array('%d', '%d', '%d', '%s', '%d', '%d', '%s', '%s', '%d', '%s', '%s', '%s', '%d', '%d')
                );
                $saved_count++;
            }
        }

        wp_send_json_success(array(
            'message' => 'Hexes saved successfully.',
            'saved' => $saved_count,
            'updated' => $updated_count,
            'total' => $saved_count + $updated_count
        ));
    }

    /**
     * Get hexes in viewport range
     */
    public static function get_hexes_in_range() {
        if (!self::verify_request()) {
            return;
        }

        $map_id = isset($_POST['map_id']) ? intval($_POST['map_id']) : 0;
        $min_q = isset($_POST['min_q']) ? intval($_POST['min_q']) : -50;
        $max_q = isset($_POST['max_q']) ? intval($_POST['max_q']) : 50;
        $min_r = isset($_POST['min_r']) ? intval($_POST['min_r']) : -50;
        $max_r = isset($_POST['max_r']) ? intval($_POST['max_r']) : 50;

        if (!$map_id) {
            wp_send_json_error(array('message' => 'Map ID is required.'), 400);
            return;
        }

        global $wpdb;
        $table = $wpdb->prefix . 'hexgrinder_hexes';

        $hexes = $wpdb->get_results($wpdb->prepare(
            "SELECT * FROM $table
             WHERE map_id = %d
             AND hex_q >= %d AND hex_q <= %d
             AND hex_r >= %d AND hex_r <= %d",
            $map_id, $min_q, $max_q, $min_r, $max_r
        ));

        $formatted_hexes = array();
        foreach ($hexes as $hex) {
            $dungeon_id = $hex->dungeon_id ? intval($hex->dungeon_id) : null;
            $formatted_hexes[] = array(
                'q' => intval($hex->hex_q),
                'r' => intval($hex->hex_r),
                'terrain' => $hex->terrain,
                'revealed' => (bool)$hex->revealed,
                'explored' => (bool)$hex->explored,
                'description' => $hex->description,
                'note' => $hex->note,
                'hasSettlement' => (bool)$hex->has_settlement,
                'settlementType' => $hex->settlement_type,
                'settlementIcon' => $hex->settlement_icon,
                'dungeonId' => $dungeon_id,
                'hasDungeon' => $dungeon_id !== null,
                'fromTemplate' => (bool)$hex->from_template
            );
        }

        wp_send_json_success(array(
            'hexes' => $formatted_hexes,
            'count' => count($formatted_hexes)
        ));
    }

    /**
     * Save dungeon
     */
    public static function save_dungeon() {
        if (!self::verify_request()) {
            return;
        }

        $map_id = isset($_POST['map_id']) ? intval($_POST['map_id']) : 0;
        $hex_q = isset($_POST['hex_q']) ? intval($_POST['hex_q']) : 0;
        $hex_r = isset($_POST['hex_r']) ? intval($_POST['hex_r']) : 0;
        $dungeon_data = isset($_POST['dungeon_data']) ? wp_unslash($_POST['dungeon_data']) : '';
        $name = isset($_POST['name']) ? sanitize_text_field($_POST['name']) : 'Unnamed Dungeon';
        $current_room = isset($_POST['current_room']) ? intval($_POST['current_room']) : 0;

        if (!$map_id) {
            wp_send_json_error(array('message' => 'Map ID is required.'), 400);
            return;
        }

        global $wpdb;
        $table = $wpdb->prefix . 'hexgrinder_dungeons';

        $data = array(
            'map_id' => $map_id,
            'hex_q' => $hex_q,
            'hex_r' => $hex_r,
            'name' => $name,
            'dungeon_data' => $dungeon_data,
            'current_room' => $current_room
        );

        $existing = $wpdb->get_row($wpdb->prepare(
            "SELECT id FROM $table WHERE map_id = %d AND hex_q = %d AND hex_r = %d",
            $map_id, $hex_q, $hex_r
        ));

        if ($existing) {
            $wpdb->update(
                $table,
                $data,
                array('id' => $existing->id),
                array('%d', '%d', '%d', '%s', '%s', '%d'),
                array('%d')
            );
            $dungeon_id = $existing->id;
        } else {
            $wpdb->insert(
                $table,
                $data,
                array('%d', '%d', '%d', '%s', '%s', '%d')
            );
            $dungeon_id = $wpdb->insert_id;
        }

        wp_send_json_success(array(
            'message' => 'Dungeon saved.',
            'dungeon_id' => $dungeon_id
        ));
    }

    /**
     * Get dungeon
     */
    public static function get_dungeon() {
        if (!self::verify_request()) {
            return;
        }

        $map_id = isset($_POST['map_id']) ? intval($_POST['map_id']) : 0;
        $hex_q = isset($_POST['hex_q']) ? intval($_POST['hex_q']) : 0;
        $hex_r = isset($_POST['hex_r']) ? intval($_POST['hex_r']) : 0;

        if (!$map_id) {
            wp_send_json_error(array('message' => 'Map ID is required.'), 400);
            return;
        }

        global $wpdb;
        $table = $wpdb->prefix . 'hexgrinder_dungeons';

        $dungeon = $wpdb->get_row($wpdb->prepare(
            "SELECT * FROM $table WHERE map_id = %d AND hex_q = %d AND hex_r = %d",
            $map_id, $hex_q, $hex_r
        ));

        if (!$dungeon) {
            wp_send_json_error(array('message' => 'Dungeon not found.'), 404);
            return;
        }

        wp_send_json_success(array(
            'dungeon' => array(
                'id' => intval($dungeon->id),
                'name' => $dungeon->name,
                'data' => $dungeon->dungeon_data,
                'currentRoom' => intval($dungeon->current_room)
            )
        ));
    }

    // =====================
    // CUSTOM ENCOUNTER TABLE ENDPOINTS
    // =====================

    /**
     * Save custom encounter table
     */
    public static function save_custom_encounter_table() {
        if (!self::verify_request()) {
            return;
        }

        $user_id = get_current_user_id();
        $name = isset($_POST['name']) ? sanitize_text_field($_POST['name']) : '';
        $terrain = isset($_POST['terrain']) ? sanitize_text_field($_POST['terrain']) : '';
        $encounters_data = isset($_POST['encounters_data']) ? wp_unslash($_POST['encounters_data']) : '';
        $description = isset($_POST['description']) ? sanitize_textarea_field($_POST['description']) : '';
        $is_public = isset($_POST['is_public']) ? (bool) $_POST['is_public'] : false;
        $table_id = isset($_POST['table_id']) ? intval($_POST['table_id']) : null;

        // Validate
        if (empty($name)) {
            wp_send_json_error(array('message' => 'Table name is required.'), 400);
            return;
        }

        if (empty($terrain)) {
            wp_send_json_error(array('message' => 'Terrain type is required.'), 400);
            return;
        }

        if (empty($encounters_data)) {
            wp_send_json_error(array('message' => 'Encounters data is required.'), 400);
            return;
        }

        // Validate terrain type
        $valid_terrains = array('plains', 'forest', 'hills', 'mountains', 'swamp', 'desert', 'water', 'tundra', 'jungle', 'wasteland');
        if (!in_array($terrain, $valid_terrains)) {
            wp_send_json_error(array('message' => 'Invalid terrain type.'), 400);
            return;
        }

        // Save to database
        $result = HexGrinder_DB::save_custom_encounters($user_id, $name, $terrain, $encounters_data, $description, $is_public, $table_id);

        if (is_wp_error($result)) {
            wp_send_json_error(array('message' => $result->get_error_message()), 500);
            return;
        }

        wp_send_json_success(array(
            'message' => 'Encounter table saved successfully!',
            'table_id' => $result
        ));
    }

    /**
     * Delete custom encounter table
     */
    public static function delete_custom_encounter_table() {
        if (!self::verify_request()) {
            return;
        }

        $user_id = get_current_user_id();
        $table_id = isset($_POST['table_id']) ? intval($_POST['table_id']) : 0;

        if (!$table_id) {
            wp_send_json_error(array('message' => 'Table ID is required.'), 400);
            return;
        }

        $result = HexGrinder_DB::delete_custom_encounter_table($table_id, $user_id);

        if (is_wp_error($result)) {
            wp_send_json_error(array('message' => $result->get_error_message()), 500);
            return;
        }

        wp_send_json_success(array(
            'message' => 'Encounter table deleted successfully!'
        ));
    }

    /**
     * List user's custom encounter tables
     */
    public static function list_custom_encounter_tables() {
        if (!self::verify_request()) {
            return;
        }

        $user_id = get_current_user_id();
        $terrain = isset($_POST['terrain']) ? sanitize_text_field($_POST['terrain']) : null;

        $tables = HexGrinder_DB::get_user_custom_encounters($user_id, $terrain);

        wp_send_json_success(array(
            'tables' => $tables
        ));
    }

    /**
     * Set active encounter table
     */
    public static function set_active_encounter_table() {
        if (!self::verify_request()) {
            return;
        }

        $user_id = get_current_user_id();
        $table_id = isset($_POST['table_id']) ? intval($_POST['table_id']) : 0;
        $active = isset($_POST['active']) ? (bool) $_POST['active'] : false;

        if (!$table_id) {
            wp_send_json_error(array('message' => 'Table ID is required.'), 400);
            return;
        }

        $result = HexGrinder_DB::set_active_custom_encounters($user_id, $table_id, $active);

        if (is_wp_error($result)) {
            wp_send_json_error(array('message' => $result->get_error_message()), 500);
            return;
        }

        wp_send_json_success(array(
            'message' => $active ? 'Encounter table activated!' : 'Encounter table deactivated!'
        ));
    }

    /**
     * Get a single custom encounter table
     */
    public static function get_custom_encounter_table() {
        if (!self::verify_request()) {
            return;
        }

        $user_id = get_current_user_id();
        $table_id = isset($_POST['table_id']) ? intval($_POST['table_id']) : 0;

        if (!$table_id) {
            wp_send_json_error(array('message' => 'Table ID is required.'), 400);
            return;
        }

        $table = HexGrinder_DB::get_custom_encounter_table($table_id);

        if (!$table) {
            wp_send_json_error(array('message' => 'Encounter table not found.'), 404);
            return;
        }

        // Verify ownership or public status
        if ($table->user_id != $user_id && !$table->is_public) {
            wp_send_json_error(array('message' => 'Permission denied.'), 403);
            return;
        }

        wp_send_json_success(array(
            'table' => array(
                'id' => $table->id,
                'name' => $table->name,
                'terrain' => $table->terrain,
                'description' => $table->description,
                'is_active' => (bool) $table->is_active,
                'is_public' => (bool) $table->is_public,
                'encounters_data' => $table->encounters_data,
                'created_at' => $table->created_at,
                'updated_at' => $table->updated_at
            )
        ));
    }

    /**
     * Copy default encounters as starting template
     */
    public static function copy_default_encounters() {
        if (!self::verify_request()) {
            return;
        }

        $terrain = isset($_POST['terrain']) ? sanitize_text_field($_POST['terrain']) : '';

        if (empty($terrain)) {
            wp_send_json_error(array('message' => 'Terrain type is required.'), 400);
            return;
        }

        $encounter_file = HEXGRINDER_PLUGIN_DIR . 'encounters/' . $terrain . '.json';

        if (!file_exists($encounter_file)) {
            wp_send_json_error(array('message' => 'Default encounter file not found for this terrain.'), 404);
            return;
        }

        $json_content = file_get_contents($encounter_file);
        $data = json_decode($json_content, true);

        if (!$data || !isset($data['encounters'])) {
            wp_send_json_error(array('message' => 'Invalid encounter file format.'), 500);
            return;
        }

        wp_send_json_success(array(
            'encounters' => $data['encounters'],
            'terrain_info' => array(
                'terrain' => $data['terrain'],
                'name' => $data['name'],
                'icon' => $data['icon']
            )
        ));
    }

    /**
     * Get public encounter tables (no auth required)
     */
    public static function get_public_encounter_tables() {
        // No verify_request - public endpoint
        $terrain = isset($_POST['terrain']) ? sanitize_text_field($_POST['terrain']) : null;
        $limit = isset($_POST['limit']) ? intval($_POST['limit']) : 50;
        $offset = isset($_POST['offset']) ? intval($_POST['offset']) : 0;

        $tables = HexGrinder_DB::get_public_custom_encounters($terrain, $limit, $offset);

        wp_send_json_success(array(
            'tables' => $tables
        ));
    }

    /**
     * Copy another user's encounter table
     */
    public static function copy_encounter_table() {
        if (!self::verify_request()) {
            return;
        }

        $user_id = get_current_user_id();
        $source_table_id = isset($_POST['source_table_id']) ? intval($_POST['source_table_id']) : 0;
        $new_name = isset($_POST['new_name']) ? sanitize_text_field($_POST['new_name']) : null;

        if (!$source_table_id) {
            wp_send_json_error(array('message' => 'Source table ID is required.'), 400);
            return;
        }

        $result = HexGrinder_DB::copy_encounter_table($source_table_id, $user_id, $new_name);

        if (is_wp_error($result)) {
            wp_send_json_error(array('message' => $result->get_error_message()), 500);
            return;
        }

        wp_send_json_success(array(
            'message' => 'Encounter table copied successfully!',
            'table_id' => $result
        ));
    }

    // =====================
    // CUSTOM HEX DESCRIPTION ENDPOINTS
    // =====================

    /**
     * Save custom hex description table
     */
    public static function save_custom_hex_description_table() {
        if (!self::verify_request()) {
            return;
        }

        $user_id = get_current_user_id();
        $name = isset($_POST['name']) ? sanitize_text_field($_POST['name']) : '';
        $terrain = isset($_POST['terrain']) ? sanitize_text_field($_POST['terrain']) : '';
        $descriptions_data = isset($_POST['descriptions_data']) ? wp_unslash($_POST['descriptions_data']) : '';
        $description = isset($_POST['description']) ? sanitize_textarea_field($_POST['description']) : '';
        $is_public = isset($_POST['is_public']) ? (bool) $_POST['is_public'] : false;
        $table_id = isset($_POST['table_id']) ? intval($_POST['table_id']) : null;

        // Validate
        if (empty($name)) {
            wp_send_json_error(array('message' => 'Table name is required.'), 400);
            return;
        }

        if (empty($terrain)) {
            wp_send_json_error(array('message' => 'Terrain type is required.'), 400);
            return;
        }

        if (empty($descriptions_data)) {
            wp_send_json_error(array('message' => 'Descriptions data is required.'), 400);
            return;
        }

        // Validate terrain type
        $valid_terrains = array('plains', 'forest', 'hills', 'mountains', 'swamp', 'desert', 'water', 'tundra', 'jungle', 'wasteland');
        if (!in_array($terrain, $valid_terrains)) {
            wp_send_json_error(array('message' => 'Invalid terrain type.'), 400);
            return;
        }

        // Save to database
        $result = HexGrinder_DB::save_custom_hex_descriptions($user_id, $name, $terrain, $descriptions_data, $description, $is_public, $table_id);

        if (is_wp_error($result)) {
            wp_send_json_error(array('message' => $result->get_error_message()), 500);
            return;
        }

        wp_send_json_success(array(
            'message' => 'Hex description table saved successfully!',
            'table_id' => $result
        ));
    }

    /**
     * Delete custom hex description table
     */
    public static function delete_custom_hex_description_table() {
        if (!self::verify_request()) {
            return;
        }

        $user_id = get_current_user_id();
        $table_id = isset($_POST['table_id']) ? intval($_POST['table_id']) : 0;

        if (!$table_id) {
            wp_send_json_error(array('message' => 'Table ID is required.'), 400);
            return;
        }

        $result = HexGrinder_DB::delete_custom_hex_description_table($table_id, $user_id);

        if (is_wp_error($result)) {
            wp_send_json_error(array('message' => $result->get_error_message()), 500);
            return;
        }

        wp_send_json_success(array(
            'message' => 'Hex description table deleted successfully!'
        ));
    }

    /**
     * List user's custom hex description tables
     */
    public static function list_custom_hex_description_tables() {
        if (!self::verify_request()) {
            return;
        }

        $user_id = get_current_user_id();
        $terrain = isset($_POST['terrain']) ? sanitize_text_field($_POST['terrain']) : null;

        $tables = HexGrinder_DB::get_user_custom_hex_descriptions($user_id, $terrain);

        wp_send_json_success(array(
            'tables' => $tables
        ));
    }

    /**
     * Set active hex description table
     */
    public static function set_active_hex_description_table() {
        if (!self::verify_request()) {
            return;
        }

        $user_id = get_current_user_id();
        $table_id = isset($_POST['table_id']) ? intval($_POST['table_id']) : 0;
        $active = isset($_POST['active']) ? (bool) $_POST['active'] : false;

        if (!$table_id) {
            wp_send_json_error(array('message' => 'Table ID is required.'), 400);
            return;
        }

        $result = HexGrinder_DB::set_active_custom_hex_descriptions($user_id, $table_id, $active);

        if (is_wp_error($result)) {
            wp_send_json_error(array('message' => $result->get_error_message()), 500);
            return;
        }

        wp_send_json_success(array(
            'message' => $active ? 'Hex description table activated!' : 'Hex description table deactivated!'
        ));
    }

    /**
     * Get a single custom hex description table
     */
    public static function get_custom_hex_description_table() {
        if (!self::verify_request()) {
            return;
        }

        $user_id = get_current_user_id();
        $table_id = isset($_POST['table_id']) ? intval($_POST['table_id']) : 0;

        if (!$table_id) {
            wp_send_json_error(array('message' => 'Table ID is required.'), 400);
            return;
        }

        $table = HexGrinder_DB::get_custom_hex_description_table($table_id);

        if (!$table) {
            wp_send_json_error(array('message' => 'Hex description table not found.'), 404);
            return;
        }

        // Verify ownership or public status
        if ($table->user_id != $user_id && !$table->is_public) {
            wp_send_json_error(array('message' => 'Permission denied.'), 403);
            return;
        }

        wp_send_json_success(array(
            'table' => array(
                'id' => $table->id,
                'name' => $table->name,
                'terrain' => $table->terrain,
                'description' => $table->description,
                'is_active' => (bool) $table->is_active,
                'is_public' => (bool) $table->is_public,
                'descriptions_data' => $table->descriptions_data,
                'created_at' => $table->created_at,
                'updated_at' => $table->updated_at
            )
        ));
    }

    /**
     * Copy default hex descriptions as starting template
     */
    public static function copy_default_hex_descriptions() {
        if (!self::verify_request()) {
            return;
        }

        $terrain = isset($_POST['terrain']) ? sanitize_text_field($_POST['terrain']) : '';
        $biome_set = isset($_POST['biome_set']) ? sanitize_text_field($_POST['biome_set']) : 'standard';

        if (empty($terrain)) {
            wp_send_json_error(array('message' => 'Terrain type is required.'), 400);
            return;
        }

        // Determine biome file
        $biome_files = array(
            'standard' => 'hex_descriptions_standard.json',
            'frozen_north' => 'hex_descriptions_frozen_north.json',
            'deep_dark' => 'hex_descriptions_deep_dark.json'
        );

        $biome_file = isset($biome_files[$biome_set]) ? $biome_files[$biome_set] : $biome_files['standard'];
        $description_file = HEXGRINDER_PLUGIN_DIR . 'encounters/' . $biome_file;

        if (!file_exists($description_file)) {
            wp_send_json_error(array('message' => 'Default descriptions file not found.'), 404);
            return;
        }

        $json_content = file_get_contents($description_file);
        $data = json_decode($json_content, true);

        if (!$data) {
            wp_send_json_error(array('message' => 'Invalid descriptions file format.'), 500);
            return;
        }

        // Extract terrain-specific data
        $terrain_data = array(
            'terrains' => isset($data['terrains'][$terrain]) ? $data['terrains'][$terrain] : array(),
            'features' => isset($data['features'][$terrain]) ? $data['features'][$terrain] : array(),
            'atmosphere' => isset($data['atmosphere']) ? $data['atmosphere'] : array()
        );

        wp_send_json_success(array(
            'descriptions' => $terrain_data,
            'biome_info' => array(
                'name' => isset($data['name']) ? $data['name'] : 'Hex Terrain Descriptions',
                'biome_set' => $biome_set
            )
        ));
    }

    /**
     * Get public hex description tables (no auth required)
     */
    public static function get_public_hex_description_tables() {
        // No verify_request - public endpoint
        $terrain = isset($_POST['terrain']) ? sanitize_text_field($_POST['terrain']) : null;
        $limit = isset($_POST['limit']) ? intval($_POST['limit']) : 50;
        $offset = isset($_POST['offset']) ? intval($_POST['offset']) : 0;

        $tables = HexGrinder_DB::get_public_custom_hex_descriptions($terrain, $limit, $offset);

        wp_send_json_success(array(
            'tables' => $tables
        ));
    }

    /**
     * Copy another user's hex description table
     */
    public static function copy_hex_description_table() {
        if (!self::verify_request()) {
            return;
        }

        $user_id = get_current_user_id();
        $source_table_id = isset($_POST['source_table_id']) ? intval($_POST['source_table_id']) : 0;
        $new_name = isset($_POST['new_name']) ? sanitize_text_field($_POST['new_name']) : null;

        if (!$source_table_id) {
            wp_send_json_error(array('message' => 'Source table ID is required.'), 400);
            return;
        }

        $result = HexGrinder_DB::copy_hex_description_table($source_table_id, $user_id, $new_name);

        if (is_wp_error($result)) {
            wp_send_json_error(array('message' => $result->get_error_message()), 500);
            return;
        }

        wp_send_json_success(array(
            'message' => 'Hex description table copied successfully!',
            'table_id' => $result
        ));
    }
}
