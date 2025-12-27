<?php
/**
 * Plugin Name: HexGrinder - Hex Map Explorer
 * Plugin URI: https://example.com/hexgrinder
 * Description: A tabletop RPG hex exploration tool with user accounts, saved maps, and dungeon generation.
 * Version: 2.0.0
 * Author: Your Name
 * Author URI: https://example.com
 * License: GPL v2 or later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: hexgrinder
 * Domain Path: /languages
 */

// Prevent direct access
if (!defined('ABSPATH')) {
    exit;
}

// Plugin Constants
define('HEXGRINDER_VERSION', '2.1.4');
define('HEXGRINDER_PLUGIN_DIR', plugin_dir_path(__FILE__));
define('HEXGRINDER_PLUGIN_URL', plugin_dir_url(__FILE__));
define('HEXGRINDER_DB_VERSION', '1.3');

/**
 * Main Plugin Class
 */
class HexGrinder {
    
    private static $instance = null;
    
    /**
     * Get singleton instance
     */
    public static function get_instance() {
        if (null === self::$instance) {
            self::$instance = new self();
        }
        return self::$instance;
    }
    
    /**
     * Constructor
     */
    private function __construct() {
        // Activation/Deactivation hooks
        register_activation_hook(__FILE__, array($this, 'activate'));
        register_deactivation_hook(__FILE__, array($this, 'deactivate'));
        
        // Initialize plugin
        add_action('plugins_loaded', array($this, 'init'));
    }
    
    /**
     * Plugin activation
     */
    public function activate() {
        $this->create_tables();
        $this->create_pages();
        flush_rewrite_rules();
    }
    
    /**
     * Plugin deactivation
     */
    public function deactivate() {
        flush_rewrite_rules();
    }
    
    /**
     * Create database tables
     */
    private function create_tables() {
        global $wpdb;
        
        $charset_collate = $wpdb->get_charset_collate();
        
        // Maps table - stores user map saves
        $table_maps = $wpdb->prefix . 'hexgrinder_maps';
        $sql_maps = "CREATE TABLE $table_maps (
            id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
            user_id bigint(20) unsigned NOT NULL,
            map_name varchar(255) NOT NULL,
            map_data longtext NOT NULL,
            biome_set varchar(100) DEFAULT 'standard',
            map_type varchar(20) DEFAULT 'explored',
            is_template tinyint(1) DEFAULT 0,
            hexes_explored int(11) DEFAULT 0,
            hexes_revealed int(11) DEFAULT 0,
            created_at datetime DEFAULT CURRENT_TIMESTAMP,
            updated_at datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            is_public tinyint(1) DEFAULT 0,
            thumbnail longtext DEFAULT NULL,
            PRIMARY KEY (id),
            KEY user_id (user_id),
            KEY is_public (is_public),
            KEY is_template (is_template),
            KEY created_at (created_at)
        ) $charset_collate;";
        
        // Party notes table - stores party-wide notes per map
        $table_notes = $wpdb->prefix . 'hexgrinder_party_notes';
        $sql_notes = "CREATE TABLE $table_notes (
            id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
            map_id bigint(20) unsigned NOT NULL,
            user_id bigint(20) unsigned NOT NULL,
            notes longtext,
            updated_at datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY map_id (map_id),
            KEY user_id (user_id)
        ) $charset_collate;";
        
        // Map shares table - for sharing maps between users
        $table_shares = $wpdb->prefix . 'hexgrinder_map_shares';
        $sql_shares = "CREATE TABLE $table_shares (
            id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
            map_id bigint(20) unsigned NOT NULL,
            shared_by bigint(20) unsigned NOT NULL,
            shared_with bigint(20) unsigned NOT NULL,
            permission varchar(20) DEFAULT 'view',
            created_at datetime DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY unique_share (map_id, shared_with),
            KEY map_id (map_id),
            KEY shared_with (shared_with)
        ) $charset_collate;";
        
        // User settings table
        $table_settings = $wpdb->prefix . 'hexgrinder_user_settings';
        $sql_settings = "CREATE TABLE $table_settings (
            user_id bigint(20) unsigned NOT NULL,
            preferred_tileset varchar(100) DEFAULT 'default',
            preferred_biome varchar(100) DEFAULT 'standard',
            auto_save tinyint(1) DEFAULT 1,
            settings_json longtext,
            PRIMARY KEY (user_id)
        ) $charset_collate;";

        // Travel log table - stores exploration history per map
        $table_travel_log = $wpdb->prefix . 'hexgrinder_travel_log';
        $sql_travel_log = "CREATE TABLE $table_travel_log (
            id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
            map_id bigint(20) unsigned NOT NULL,
            hex_q int(11) NOT NULL,
            hex_r int(11) NOT NULL,
            event_type varchar(50) DEFAULT 'exploration',
            event_data text,
            created_at datetime DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY map_id (map_id),
            KEY created_at (created_at),
            KEY hex_coords (map_id, hex_q, hex_r)
        ) $charset_collate;";

        // Hexes table - stores individual hex data for lazy loading
        // This is the primary memory optimization - only visible hexes loaded client-side
        $table_hexes = $wpdb->prefix . 'hexgrinder_hexes';
        $sql_hexes = "CREATE TABLE $table_hexes (
            id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
            map_id bigint(20) unsigned NOT NULL,
            hex_q int(11) NOT NULL,
            hex_r int(11) NOT NULL,
            terrain varchar(20),
            revealed tinyint(1) DEFAULT 0,
            explored tinyint(1) DEFAULT 0,
            description text,
            note text,
            has_settlement tinyint(1) DEFAULT 0,
            settlement_type varchar(100),
            settlement_icon varchar(10),
            settlement_data text,
            dungeon_id bigint(20) unsigned,
            from_template tinyint(1) DEFAULT 0,
            created_at datetime DEFAULT CURRENT_TIMESTAMP,
            updated_at datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY unique_hex (map_id, hex_q, hex_r),
            KEY map_id (map_id),
            KEY hex_coords (hex_q, hex_r),
            KEY terrain (terrain),
            KEY explored (explored)
        ) $charset_collate;";

        // Dungeons table - stores dungeon data separately from hexes
        $table_dungeons = $wpdb->prefix . 'hexgrinder_dungeons';
        $sql_dungeons = "CREATE TABLE $table_dungeons (
            id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
            map_id bigint(20) unsigned NOT NULL,
            hex_q int(11) NOT NULL,
            hex_r int(11) NOT NULL,
            name varchar(255),
            dungeon_data longtext,
            current_room int(11) DEFAULT 0,
            created_at datetime DEFAULT CURRENT_TIMESTAMP,
            updated_at datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY unique_dungeon (map_id, hex_q, hex_r),
            KEY map_id (map_id),
            KEY hex_location (hex_q, hex_r)
        ) $charset_collate;";

        // Custom encounters table - stores user-created encounter tables
        $table_custom_encounters = $wpdb->prefix . 'hexgrinder_custom_encounters';
        $sql_custom_encounters = "CREATE TABLE $table_custom_encounters (
            id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
            user_id bigint(20) unsigned NOT NULL,
            name varchar(255) NOT NULL,
            description text,
            terrain varchar(20) NOT NULL,
            is_active tinyint(1) DEFAULT 0,
            is_public tinyint(1) DEFAULT 0,
            encounters_data longtext NOT NULL,
            created_at datetime DEFAULT CURRENT_TIMESTAMP,
            updated_at datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY user_id (user_id),
            KEY terrain (terrain),
            KEY is_active (is_active),
            KEY user_terrain_active (user_id, terrain, is_active)
        ) $charset_collate;";

        // Custom hex descriptions table - stores user-created hex description sets
        $table_custom_hex_descriptions = $wpdb->prefix . 'hexgrinder_custom_hex_descriptions';
        $sql_custom_hex_descriptions = "CREATE TABLE $table_custom_hex_descriptions (
            id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
            user_id bigint(20) unsigned NOT NULL,
            name varchar(255) NOT NULL,
            description text,
            terrain varchar(20) NOT NULL,
            is_active tinyint(1) DEFAULT 0,
            is_public tinyint(1) DEFAULT 0,
            descriptions_data longtext NOT NULL,
            created_at datetime DEFAULT CURRENT_TIMESTAMP,
            updated_at datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY user_id (user_id),
            KEY terrain (terrain),
            KEY is_active (is_active),
            KEY user_terrain_active (user_id, terrain, is_active)
        ) $charset_collate;";

        require_once(ABSPATH . 'wp-admin/includes/upgrade.php');
        dbDelta($sql_maps);
        dbDelta($sql_notes);
        dbDelta($sql_shares);
        dbDelta($sql_settings);
        dbDelta($sql_travel_log);
        dbDelta($sql_hexes);
        dbDelta($sql_dungeons);
        dbDelta($sql_custom_encounters);
        dbDelta($sql_custom_hex_descriptions);

        update_option('hexgrinder_db_version', HEXGRINDER_DB_VERSION);
    }
    
    /**
     * Create default pages
     */
    private function create_pages() {
        // Check if pages already exist
        $explorer_page = get_page_by_path('hex-explorer');
        $dashboard_page = get_page_by_path('hex-explorer-dashboard');
        $builder_page = get_page_by_path('hex-map-builder');
        $encounters_page = get_page_by_path('hex-encounter-tables');
        $hex_descriptions_page = get_page_by_path('hex-description-tables');

        if (!$explorer_page) {
            wp_insert_post(array(
                'post_title' => 'Hex Explorer',
                'post_name' => 'hex-explorer',
                'post_content' => '[hexgrinder_app]',
                'post_status' => 'publish',
                'post_type' => 'page',
                'comment_status' => 'closed'
            ));
        }

        if (!$dashboard_page) {
            wp_insert_post(array(
                'post_title' => 'My Maps',
                'post_name' => 'hex-explorer-dashboard',
                'post_content' => '[hexgrinder_dashboard]',
                'post_status' => 'publish',
                'post_type' => 'page',
                'comment_status' => 'closed'
            ));
        }

        if (!$builder_page) {
            wp_insert_post(array(
                'post_title' => 'Map Builder',
                'post_name' => 'hex-map-builder',
                'post_content' => '[hexgrinder_map_builder]',
                'post_status' => 'publish',
                'post_type' => 'page',
                'comment_status' => 'closed'
            ));
        }

        if (!$encounters_page) {
            wp_insert_post(array(
                'post_title' => 'Encounter Tables',
                'post_name' => 'hex-encounter-tables',
                'post_content' => '[hexgrinder_encounter_manager]',
                'post_status' => 'publish',
                'post_type' => 'page',
                'comment_status' => 'closed'
            ));
        }

        if (!$hex_descriptions_page) {
            wp_insert_post(array(
                'post_title' => 'Hex Descriptions',
                'post_name' => 'hex-description-tables',
                'post_content' => '[hexgrinder_hex_description_manager]',
                'post_status' => 'publish',
                'post_type' => 'page',
                'comment_status' => 'closed'
            ));
        }
    }
    
    /**
     * Initialize plugin
     */
    public function init() {
        // Check for database upgrades
        $this->check_db_upgrade();

        // Load text domain
        load_plugin_textdomain('hexgrinder', false, dirname(plugin_basename(__FILE__)) . '/languages');

        // Include required files
        $this->includes();

        // Register hooks
        $this->register_hooks();
    }

    /**
     * Check and perform database upgrades
     */
    private function check_db_upgrade() {
        $current_version = get_option('hexgrinder_db_version', '1.0');

        if (version_compare($current_version, HEXGRINDER_DB_VERSION, '<')) {
            $this->upgrade_database($current_version);
        }
    }

    /**
     * Upgrade database from old version
     */
    private function upgrade_database($from_version) {
        global $wpdb;
        $charset_collate = $wpdb->get_charset_collate();
        $table_maps = $wpdb->prefix . 'hexgrinder_maps';

        // Upgrade from 1.0 to 1.1 - Add template support
        if (version_compare($from_version, '1.1', '<')) {
            // Add map_type column
            $wpdb->query("ALTER TABLE $table_maps ADD COLUMN map_type varchar(20) DEFAULT 'explored' AFTER biome_set");

            // Add is_template column
            $wpdb->query("ALTER TABLE $table_maps ADD COLUMN is_template tinyint(1) DEFAULT 0 AFTER map_type");

            // Add index on is_template
            $wpdb->query("ALTER TABLE $table_maps ADD KEY is_template (is_template)");

            update_option('hexgrinder_db_version', '1.1');
        }

        // Upgrade to version 1.2 - Add custom encounters
        if (version_compare($from_version, '1.2', '<')) {
            $table_custom_encounters = $wpdb->prefix . 'hexgrinder_custom_encounters';
            $sql_custom_encounters = "CREATE TABLE $table_custom_encounters (
                id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
                user_id bigint(20) unsigned NOT NULL,
                name varchar(255) NOT NULL,
                description text,
                terrain varchar(20) NOT NULL,
                is_active tinyint(1) DEFAULT 0,
                is_public tinyint(1) DEFAULT 0,
                encounters_data longtext NOT NULL,
                created_at datetime DEFAULT CURRENT_TIMESTAMP,
                updated_at datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                PRIMARY KEY (id),
                KEY user_id (user_id),
                KEY terrain (terrain),
                KEY is_active (is_active),
                KEY user_terrain_active (user_id, terrain, is_active)
            ) $charset_collate;";

            require_once(ABSPATH . 'wp-admin/includes/upgrade.php');
            dbDelta($sql_custom_encounters);

            update_option('hexgrinder_db_version', '1.2');
        }

        // Upgrade to version 1.3 - Add custom hex descriptions
        if (version_compare($from_version, '1.3', '<')) {
            $table_custom_hex_descriptions = $wpdb->prefix . 'hexgrinder_custom_hex_descriptions';
            $sql_custom_hex_descriptions = "CREATE TABLE $table_custom_hex_descriptions (
                id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
                user_id bigint(20) unsigned NOT NULL,
                name varchar(255) NOT NULL,
                description text,
                terrain varchar(20) NOT NULL,
                is_active tinyint(1) DEFAULT 0,
                is_public tinyint(1) DEFAULT 0,
                descriptions_data longtext NOT NULL,
                created_at datetime DEFAULT CURRENT_TIMESTAMP,
                updated_at datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                PRIMARY KEY (id),
                KEY user_id (user_id),
                KEY terrain (terrain),
                KEY is_active (is_active),
                KEY user_terrain_active (user_id, terrain, is_active)
            ) $charset_collate;";

            require_once(ABSPATH . 'wp-admin/includes/upgrade.php');
            dbDelta($sql_custom_hex_descriptions);

            update_option('hexgrinder_db_version', '1.3');
        }
    }
    
    /**
     * Include required files
     */
    private function includes() {
        require_once HEXGRINDER_PLUGIN_DIR . 'includes/class-hexgrinder-db.php';
        require_once HEXGRINDER_PLUGIN_DIR . 'includes/class-hexgrinder-api.php';
        require_once HEXGRINDER_PLUGIN_DIR . 'includes/class-hexgrinder-shortcodes.php';
        
        if (is_admin()) {
            require_once HEXGRINDER_PLUGIN_DIR . 'admin/class-hexgrinder-admin.php';
        }
    }
    
    /**
     * Register hooks
     */
    private function register_hooks() {
        // Enqueue scripts and styles
        add_action('wp_enqueue_scripts', array($this, 'enqueue_public_assets'));
        add_action('admin_enqueue_scripts', array($this, 'enqueue_admin_assets'));

        // Add global tabs to footer on all HexGrinder pages (except main app which includes them directly)
        add_action('wp_footer', array($this, 'render_global_tabs'));
        
        // AJAX handlers
        add_action('wp_ajax_hexgrinder_save_map', array('HexGrinder_API', 'save_map'));
        add_action('wp_ajax_hexgrinder_load_map', array('HexGrinder_API', 'load_map'));
        add_action('wp_ajax_hexgrinder_delete_map', array('HexGrinder_API', 'delete_map'));
        add_action('wp_ajax_hexgrinder_list_maps', array('HexGrinder_API', 'list_maps'));
        add_action('wp_ajax_hexgrinder_share_map', array('HexGrinder_API', 'share_map'));
        add_action('wp_ajax_hexgrinder_save_settings', array('HexGrinder_API', 'save_settings'));
        add_action('wp_ajax_hexgrinder_get_settings', array('HexGrinder_API', 'get_settings'));
        add_action('wp_ajax_hexgrinder_auto_save', array('HexGrinder_API', 'auto_save'));
        add_action('wp_ajax_hexgrinder_save_template', array('HexGrinder_API', 'save_template'));
        add_action('wp_ajax_hexgrinder_use_template', array('HexGrinder_API', 'use_template'));
        add_action('wp_ajax_hexgrinder_generate_encounter', array('HexGrinder_API', 'generate_encounter'));
        add_action('wp_ajax_hexgrinder_generate_hex_description', array('HexGrinder_API', 'generate_hex_description'));
        add_action('wp_ajax_hexgrinder_add_travel_log_entry', array('HexGrinder_API', 'add_travel_log_entry'));
        add_action('wp_ajax_hexgrinder_get_travel_log', array('HexGrinder_API', 'get_travel_log'));
        add_action('wp_ajax_hexgrinder_save_hex', array('HexGrinder_API', 'save_hex'));
        add_action('wp_ajax_hexgrinder_save_hexes_bulk', array('HexGrinder_API', 'save_hexes_bulk'));
        add_action('wp_ajax_hexgrinder_get_hexes_in_range', array('HexGrinder_API', 'get_hexes_in_range'));
        add_action('wp_ajax_hexgrinder_save_dungeon', array('HexGrinder_API', 'save_dungeon'));
        add_action('wp_ajax_hexgrinder_get_dungeon', array('HexGrinder_API', 'get_dungeon'));

        // Custom encounter table handlers
        add_action('wp_ajax_hexgrinder_save_custom_encounters', array('HexGrinder_API', 'save_custom_encounter_table'));
        add_action('wp_ajax_hexgrinder_delete_custom_encounters', array('HexGrinder_API', 'delete_custom_encounter_table'));
        add_action('wp_ajax_hexgrinder_list_custom_encounters', array('HexGrinder_API', 'list_custom_encounter_tables'));
        add_action('wp_ajax_hexgrinder_set_active_encounters', array('HexGrinder_API', 'set_active_encounter_table'));
        add_action('wp_ajax_hexgrinder_get_custom_encounters', array('HexGrinder_API', 'get_custom_encounter_table'));
        add_action('wp_ajax_hexgrinder_copy_default_encounters', array('HexGrinder_API', 'copy_default_encounters'));
        add_action('wp_ajax_hexgrinder_get_public_encounters', array('HexGrinder_API', 'get_public_encounter_tables'));
        add_action('wp_ajax_hexgrinder_copy_encounter_table', array('HexGrinder_API', 'copy_encounter_table'));

        // Custom hex description table handlers
        add_action('wp_ajax_hexgrinder_save_custom_hex_descriptions', array('HexGrinder_API', 'save_custom_hex_description_table'));
        add_action('wp_ajax_hexgrinder_delete_custom_hex_descriptions', array('HexGrinder_API', 'delete_custom_hex_description_table'));
        add_action('wp_ajax_hexgrinder_list_custom_hex_descriptions', array('HexGrinder_API', 'list_custom_hex_description_tables'));
        add_action('wp_ajax_hexgrinder_set_active_hex_descriptions', array('HexGrinder_API', 'set_active_hex_description_table'));
        add_action('wp_ajax_hexgrinder_get_custom_hex_descriptions', array('HexGrinder_API', 'get_custom_hex_description_table'));
        add_action('wp_ajax_hexgrinder_copy_default_hex_descriptions', array('HexGrinder_API', 'copy_default_hex_descriptions'));
        add_action('wp_ajax_hexgrinder_get_public_hex_descriptions', array('HexGrinder_API', 'get_public_hex_description_tables'));
        add_action('wp_ajax_hexgrinder_copy_hex_description_table', array('HexGrinder_API', 'copy_hex_description_table'));

        // Non-logged in users - limited access
        add_action('wp_ajax_nopriv_hexgrinder_get_public_maps', array('HexGrinder_API', 'get_public_maps'));
        add_action('wp_ajax_nopriv_hexgrinder_generate_encounter', array('HexGrinder_API', 'generate_encounter'));
        add_action('wp_ajax_nopriv_hexgrinder_generate_hex_description', array('HexGrinder_API', 'generate_hex_description'));
        add_action('wp_ajax_nopriv_hexgrinder_get_public_encounters', array('HexGrinder_API', 'get_public_encounter_tables'));
        add_action('wp_ajax_nopriv_hexgrinder_get_public_hex_descriptions', array('HexGrinder_API', 'get_public_hex_description_tables'));
        
        // Initialize shortcodes
        HexGrinder_Shortcodes::init();
    }
    
    /**
     * Enqueue public assets
     */
    public function enqueue_public_assets() {
        global $post;
        
        // Only load on pages with our shortcodes
        if (!is_a($post, 'WP_Post') || 
            (strpos($post->post_content, '[hexgrinder') === false)) {
            return;
        }
        
        // Google Fonts
        wp_enqueue_style(
            'hexgrinder-fonts',
            'https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=JetBrains+Mono:wght@400;500&display=swap',
            array(),
            null
        );
        
        // Main styles
        wp_enqueue_style(
            'hexgrinder-styles',
            HEXGRINDER_PLUGIN_URL . 'assets/css/hexgrinder.css',
            array(),
            HEXGRINDER_VERSION
        );
        
        // Dice roller styles
        wp_enqueue_style(
            'hexgrinder-dice',
            HEXGRINDER_PLUGIN_URL . 'assets/css/dice-roller.css',
            array(),
            HEXGRINDER_VERSION
        );

        // Oracle styles
        wp_enqueue_style(
            'hexgrinder-oracle',
            HEXGRINDER_PLUGIN_URL . 'assets/css/oracle.css',
            array(),
            HEXGRINDER_VERSION
        );

        // Weather styles
        wp_enqueue_style(
            'hexgrinder-weather',
            HEXGRINDER_PLUGIN_URL . 'assets/css/weather.css',
            array(),
            HEXGRINDER_VERSION
        );

        // Dashboard styles (if on dashboard page)
        if (strpos($post->post_content, '[hexgrinder_dashboard]') !== false) {
            wp_enqueue_style(
                'hexgrinder-dashboard',
                HEXGRINDER_PLUGIN_URL . 'assets/css/dashboard.css',
                array('hexgrinder-styles'),
                HEXGRINDER_VERSION
            );
        }

        // Map Builder styles (if on builder page)
        if (strpos($post->post_content, '[hexgrinder_map_builder]') !== false) {
            wp_enqueue_style(
                'hexgrinder-map-builder',
                HEXGRINDER_PLUGIN_URL . 'assets/css/map-builder.css',
                array('hexgrinder-styles'),
                HEXGRINDER_VERSION
            );
        }

        // Encounter Manager styles (if on encounter manager or hex description manager page)
        if (strpos($post->post_content, '[hexgrinder_encounter_manager]') !== false ||
            strpos($post->post_content, '[hexgrinder_hex_description_manager]') !== false) {
            wp_enqueue_style(
                'hexgrinder-encounter-manager',
                HEXGRINDER_PLUGIN_URL . 'assets/css/encounter-manager.css',
                array('hexgrinder-styles'),
                HEXGRINDER_VERSION
            );
        }

        // Main app script
        wp_enqueue_script(
            'hexgrinder-app',
            HEXGRINDER_PLUGIN_URL . 'assets/js/hexgrinder-app.js',
            array('jquery'),
            HEXGRINDER_VERSION,
            true
        );
        
        // Localize script with AJAX data and paths (must be on hexgrinder-app for early access)
        wp_localize_script('hexgrinder-app', 'hexgrinderData', array(
            'ajaxUrl' => admin_url('admin-ajax.php'),
            'nonce' => wp_create_nonce('hexgrinder_nonce'),
            'isLoggedIn' => is_user_logged_in(),
            'userId' => get_current_user_id(),
            'userName' => is_user_logged_in() ? wp_get_current_user()->display_name : '',
            'loginUrl' => wp_login_url(get_permalink()),
            'registerUrl' => wp_registration_url(),
            'dashboardUrl' => get_permalink(get_page_by_path('hex-explorer-dashboard')),
            'pluginUrl' => HEXGRINDER_PLUGIN_URL,
            'encountersPath' => HEXGRINDER_PLUGIN_URL . 'encounters/',
            'tilesetsPath' => HEXGRINDER_PLUGIN_URL . 'tilesets/',
            'strings' => array(
                'loginRequired' => __('Please log in to save your maps.', 'hexgrinder'),
                'saveSuccess' => __('Map saved successfully!', 'hexgrinder'),
                'saveError' => __('Error saving map. Please try again.', 'hexgrinder'),
                'loadError' => __('Error loading map.', 'hexgrinder'),
                'deleteConfirm' => __('Are you sure you want to delete this map?', 'hexgrinder'),
                'deleteSuccess' => __('Map deleted successfully.', 'hexgrinder'),
                'autoSaved' => __('Auto-saved', 'hexgrinder'),
            )
        ));
        
        // Dungeon generation script
        wp_enqueue_script(
            'hexgrinder-dungeon',
            HEXGRINDER_PLUGIN_URL . 'assets/js/dungeon.js',
            array('hexgrinder-app'),
            HEXGRINDER_VERSION,
            true
        );
        
        // Dice roller script
        wp_enqueue_script(
            'hexgrinder-dice',
            HEXGRINDER_PLUGIN_URL . 'assets/js/dice-roller.js',
            array('hexgrinder-app'),
            HEXGRINDER_VERSION,
            true
        );

        // Oracle script
        wp_enqueue_script(
            'hexgrinder-oracle',
            HEXGRINDER_PLUGIN_URL . 'assets/js/oracle.js',
            array('hexgrinder-app'),
            HEXGRINDER_VERSION,
            true
        );

        // Weather script
        wp_enqueue_script(
            'hexgrinder-weather',
            HEXGRINDER_PLUGIN_URL . 'assets/js/weather.js',
            array('hexgrinder-app'),
            HEXGRINDER_VERSION,
            true
        );

        // API handler script
        wp_enqueue_script(
            'hexgrinder-api',
            HEXGRINDER_PLUGIN_URL . 'assets/js/hexgrinder-api.js',
            array('jquery', 'hexgrinder-app'),
            HEXGRINDER_VERSION,
            true
        );

        // Map Builder script (if on builder page)
        if (strpos($post->post_content, '[hexgrinder_map_builder]') !== false) {
            wp_enqueue_script(
                'hexgrinder-map-builder',
                HEXGRINDER_PLUGIN_URL . 'assets/js/map-builder.js',
                array('jquery', 'hexgrinder-app', 'hexgrinder-dungeon'),
                HEXGRINDER_VERSION,
                true
            );
        }

        // Encounter Manager script (if on encounter manager page)
        if (strpos($post->post_content, '[hexgrinder_encounter_manager]') !== false) {
            wp_enqueue_script(
                'hexgrinder-encounter-manager',
                HEXGRINDER_PLUGIN_URL . 'assets/js/encounter-manager.js',
                array('jquery', 'hexgrinder-app'),
                HEXGRINDER_VERSION,
                true
            );
        }

        // Hex Description Manager script (if on hex description manager page)
        if (strpos($post->post_content, '[hexgrinder_hex_description_manager]') !== false) {
            wp_enqueue_script(
                'hexgrinder-hex-description-manager',
                HEXGRINDER_PLUGIN_URL . 'assets/js/hex-description-manager.js',
                array('jquery', 'hexgrinder-app'),
                HEXGRINDER_VERSION,
                true
            );
        }
    }
    
    /**
     * Enqueue admin assets
     */
    public function enqueue_admin_assets($hook) {
        if (strpos($hook, 'hexgrinder') === false) {
            return;
        }

        wp_enqueue_style(
            'hexgrinder-admin',
            HEXGRINDER_PLUGIN_URL . 'admin/css/admin.css',
            array(),
            HEXGRINDER_VERSION
        );

        wp_enqueue_script(
            'hexgrinder-admin',
            HEXGRINDER_PLUGIN_URL . 'admin/js/admin.js',
            array('jquery'),
            HEXGRINDER_VERSION,
            true
        );
    }

    /**
     * Render global tabs in footer for non-app HexGrinder pages
     */
    public function render_global_tabs() {
        global $post;

        // Only render on pages with hexgrinder shortcodes
        if (!is_a($post, 'WP_Post') ||
            (strpos($post->post_content, '[hexgrinder') === false)) {
            return;
        }

        // Skip if this is the main app page (it includes tabs directly)
        if (strpos($post->post_content, '[hexgrinder_app') !== false) {
            return;
        }

        // Include the global tabs template
        $show_save_buttons = false;
        include HEXGRINDER_PLUGIN_DIR . 'templates/global-tabs.php';
    }
}

// Initialize plugin
HexGrinder::get_instance();
