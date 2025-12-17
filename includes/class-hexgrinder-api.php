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
     */
    public static function generate_encounter() {
        if (!self::verify_request(false)) { // No login required
            return;
        }

        $terrain = isset($_POST['terrain']) ? sanitize_text_field($_POST['terrain']) : '';

        if (empty($terrain)) {
            wp_send_json_error(array('message' => 'Terrain type is required.'), 400);
            return;
        }

        // Load encounter table from JSON file
        $encounter_file = HEXGRINDER_PLUGIN_DIR . 'encounters/' . $terrain . '.json';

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

        $encounters = $data['encounters'];
        $index = rand(0, count($encounters) - 1);
        $encounter = $encounters[$index];

        // Add roll information
        $encounter['roll'] = $index + 1;
        $encounter['maxRoll'] = count($encounters);

        wp_send_json_success(array(
            'encounter' => $encounter
        ));
    }

    /**
     * Generate random hex description (server-side)
     * Memory optimization: Description tables no longer loaded client-side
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

        // Determine biome file
        $biome_files = array(
            'standard' => 'hex_descriptions_standard.json',
            'frozen_north' => 'hex_descriptions_frozen_north.json'
        );

        $biome_file = isset($biome_files[$biome_set]) ? $biome_files[$biome_set] : $biome_files['standard'];
        $description_file = HEXGRINDER_PLUGIN_DIR . 'encounters/' . $biome_file;

        if (!file_exists($description_file)) {
            wp_send_json_success(array(
                'description' => 'You survey the surrounding terrain.'
            ));
            return;
        }

        $json_content = file_get_contents($description_file);
        $data = json_decode($json_content, true);

        if (!$data) {
            wp_send_json_success(array(
                'description' => 'You survey the surrounding terrain.'
            ));
            return;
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
            'description' => $description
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
}
