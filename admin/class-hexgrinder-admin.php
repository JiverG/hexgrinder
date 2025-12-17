<?php
/**
 * HexGrinder Admin
 * 
 * Handles admin functionality for the HexGrinder plugin.
 */

if (!defined('ABSPATH')) {
    exit;
}

class HexGrinder_Admin {
    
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
        add_action('admin_menu', array($this, 'add_admin_menu'));
        add_action('admin_init', array($this, 'register_settings'));
    }
    
    /**
     * Add admin menu
     */
    public function add_admin_menu() {
        add_menu_page(
            __('HexGrinder', 'hexgrinder'),
            __('HexGrinder', 'hexgrinder'),
            'manage_options',
            'hexgrinder',
            array($this, 'render_dashboard'),
            'dashicons-location-alt',
            30
        );
        
        add_submenu_page(
            'hexgrinder',
            __('Dashboard', 'hexgrinder'),
            __('Dashboard', 'hexgrinder'),
            'manage_options',
            'hexgrinder',
            array($this, 'render_dashboard')
        );
        
        add_submenu_page(
            'hexgrinder',
            __('Settings', 'hexgrinder'),
            __('Settings', 'hexgrinder'),
            'manage_options',
            'hexgrinder-settings',
            array($this, 'render_settings')
        );
        
        add_submenu_page(
            'hexgrinder',
            __('All Maps', 'hexgrinder'),
            __('All Maps', 'hexgrinder'),
            'manage_options',
            'hexgrinder-maps',
            array($this, 'render_maps')
        );
    }
    
    /**
     * Register settings
     */
    public function register_settings() {
        register_setting('hexgrinder_settings', 'hexgrinder_options');
        
        add_settings_section(
            'hexgrinder_general',
            __('General Settings', 'hexgrinder'),
            array($this, 'render_general_section'),
            'hexgrinder-settings'
        );
        
        add_settings_field(
            'max_maps_per_user',
            __('Max Maps Per User', 'hexgrinder'),
            array($this, 'render_max_maps_field'),
            'hexgrinder-settings',
            'hexgrinder_general'
        );
        
        add_settings_field(
            'allow_public_maps',
            __('Allow Public Maps', 'hexgrinder'),
            array($this, 'render_public_maps_field'),
            'hexgrinder-settings',
            'hexgrinder_general'
        );
        
        add_settings_field(
            'enable_auto_save',
            __('Enable Auto-Save', 'hexgrinder'),
            array($this, 'render_auto_save_field'),
            'hexgrinder-settings',
            'hexgrinder_general'
        );
    }
    
    /**
     * Render admin dashboard
     */
    public function render_dashboard() {
        global $wpdb;
        
        // Get stats
        $maps_table = $wpdb->prefix . 'hexgrinder_maps';
        $total_maps = $wpdb->get_var("SELECT COUNT(*) FROM $maps_table");
        $total_users = $wpdb->get_var("SELECT COUNT(DISTINCT user_id) FROM $maps_table");
        $public_maps = $wpdb->get_var("SELECT COUNT(*) FROM $maps_table WHERE is_public = 1");
        $total_hexes = $wpdb->get_var("SELECT SUM(hexes_explored) FROM $maps_table");
        
        ?>
        <div class="wrap">
            <h1><?php _e('HexGrinder Dashboard', 'hexgrinder'); ?></h1>
            
            <div class="hexgrinder-admin-stats">
                <div class="stat-box">
                    <h3><?php echo number_format($total_maps); ?></h3>
                    <p><?php _e('Total Maps', 'hexgrinder'); ?></p>
                </div>
                <div class="stat-box">
                    <h3><?php echo number_format($total_users); ?></h3>
                    <p><?php _e('Active Users', 'hexgrinder'); ?></p>
                </div>
                <div class="stat-box">
                    <h3><?php echo number_format($public_maps); ?></h3>
                    <p><?php _e('Public Maps', 'hexgrinder'); ?></p>
                </div>
                <div class="stat-box">
                    <h3><?php echo number_format($total_hexes); ?></h3>
                    <p><?php _e('Hexes Explored', 'hexgrinder'); ?></p>
                </div>
            </div>
            
            <div class="hexgrinder-admin-links">
                <h2><?php _e('Quick Links', 'hexgrinder'); ?></h2>
                <p>
                    <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-explorer'))); ?>" class="button button-primary" target="_blank">
                        <?php _e('Open HexGrinder App', 'hexgrinder'); ?>
                    </a>
                    <a href="<?php echo admin_url('admin.php?page=hexgrinder-settings'); ?>" class="button">
                        <?php _e('Settings', 'hexgrinder'); ?>
                    </a>
                    <a href="<?php echo admin_url('admin.php?page=hexgrinder-maps'); ?>" class="button">
                        <?php _e('View All Maps', 'hexgrinder'); ?>
                    </a>
                </p>
            </div>
            
            <div class="hexgrinder-admin-recent">
                <h2><?php _e('Recent Maps', 'hexgrinder'); ?></h2>
                <?php
                $recent_maps = $wpdb->get_results(
                    "SELECT m.*, u.display_name 
                     FROM $maps_table m 
                     LEFT JOIN {$wpdb->users} u ON m.user_id = u.ID 
                     ORDER BY m.updated_at DESC 
                     LIMIT 10"
                );
                
                if ($recent_maps) :
                ?>
                <table class="wp-list-table widefat fixed striped">
                    <thead>
                        <tr>
                            <th><?php _e('Map Name', 'hexgrinder'); ?></th>
                            <th><?php _e('User', 'hexgrinder'); ?></th>
                            <th><?php _e('Hexes', 'hexgrinder'); ?></th>
                            <th><?php _e('Public', 'hexgrinder'); ?></th>
                            <th><?php _e('Last Updated', 'hexgrinder'); ?></th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php foreach ($recent_maps as $map) : ?>
                        <tr>
                            <td><?php echo esc_html($map->map_name); ?></td>
                            <td><?php echo esc_html($map->display_name); ?></td>
                            <td><?php echo intval($map->hexes_explored); ?></td>
                            <td><?php echo $map->is_public ? '✓' : '—'; ?></td>
                            <td><?php echo human_time_diff(strtotime($map->updated_at), current_time('timestamp')); ?> ago</td>
                        </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
                <?php else : ?>
                <p><?php _e('No maps created yet.', 'hexgrinder'); ?></p>
                <?php endif; ?>
            </div>
        </div>
        
        <style>
            .hexgrinder-admin-stats {
                display: flex;
                gap: 20px;
                margin: 20px 0;
            }
            .stat-box {
                background: #fff;
                padding: 20px;
                border: 1px solid #ccd0d4;
                border-radius: 4px;
                text-align: center;
                min-width: 150px;
            }
            .stat-box h3 {
                font-size: 2em;
                margin: 0;
                color: #7c5cbf;
            }
            .stat-box p {
                margin: 5px 0 0;
                color: #666;
            }
            .hexgrinder-admin-links {
                margin: 30px 0;
            }
            .hexgrinder-admin-links .button {
                margin-right: 10px;
            }
            .hexgrinder-admin-recent {
                margin-top: 30px;
            }
        </style>
        <?php
    }
    
    /**
     * Render settings page
     */
    public function render_settings() {
        ?>
        <div class="wrap">
            <h1><?php _e('HexGrinder Settings', 'hexgrinder'); ?></h1>
            
            <form method="post" action="options.php">
                <?php
                settings_fields('hexgrinder_settings');
                do_settings_sections('hexgrinder-settings');
                submit_button();
                ?>
            </form>
        </div>
        <?php
    }
    
    /**
     * Render maps management page
     */
    public function render_maps() {
        global $wpdb;
        
        $maps_table = $wpdb->prefix . 'hexgrinder_maps';
        
        // Handle delete action
        if (isset($_GET['action']) && $_GET['action'] === 'delete' && isset($_GET['map_id'])) {
            if (wp_verify_nonce($_GET['_wpnonce'], 'delete_map_' . $_GET['map_id'])) {
                $wpdb->delete($maps_table, array('id' => intval($_GET['map_id'])));
                echo '<div class="notice notice-success"><p>' . __('Map deleted.', 'hexgrinder') . '</p></div>';
            }
        }
        
        // Pagination
        $per_page = 20;
        $current_page = isset($_GET['paged']) ? max(1, intval($_GET['paged'])) : 1;
        $offset = ($current_page - 1) * $per_page;
        
        $total_maps = $wpdb->get_var("SELECT COUNT(*) FROM $maps_table");
        $total_pages = ceil($total_maps / $per_page);
        
        $maps = $wpdb->get_results($wpdb->prepare(
            "SELECT m.*, u.display_name 
             FROM $maps_table m 
             LEFT JOIN {$wpdb->users} u ON m.user_id = u.ID 
             ORDER BY m.updated_at DESC 
             LIMIT %d OFFSET %d",
            $per_page,
            $offset
        ));
        
        ?>
        <div class="wrap">
            <h1><?php _e('All Maps', 'hexgrinder'); ?></h1>
            
            <table class="wp-list-table widefat fixed striped">
                <thead>
                    <tr>
                        <th><?php _e('ID', 'hexgrinder'); ?></th>
                        <th><?php _e('Map Name', 'hexgrinder'); ?></th>
                        <th><?php _e('User', 'hexgrinder'); ?></th>
                        <th><?php _e('Biome', 'hexgrinder'); ?></th>
                        <th><?php _e('Explored', 'hexgrinder'); ?></th>
                        <th><?php _e('Revealed', 'hexgrinder'); ?></th>
                        <th><?php _e('Public', 'hexgrinder'); ?></th>
                        <th><?php _e('Created', 'hexgrinder'); ?></th>
                        <th><?php _e('Actions', 'hexgrinder'); ?></th>
                    </tr>
                </thead>
                <tbody>
                    <?php if ($maps) : ?>
                        <?php foreach ($maps as $map) : ?>
                        <tr>
                            <td><?php echo intval($map->id); ?></td>
                            <td><strong><?php echo esc_html($map->map_name); ?></strong></td>
                            <td><?php echo esc_html($map->display_name); ?></td>
                            <td><?php echo esc_html($map->biome_set); ?></td>
                            <td><?php echo intval($map->hexes_explored); ?></td>
                            <td><?php echo intval($map->hexes_revealed); ?></td>
                            <td><?php echo $map->is_public ? '✓' : '—'; ?></td>
                            <td><?php echo date('Y-m-d', strtotime($map->created_at)); ?></td>
                            <td>
                                <a href="<?php echo esc_url(add_query_arg('map_id', $map->id, get_permalink(get_page_by_path('hex-explorer')))); ?>" target="_blank">
                                    <?php _e('View', 'hexgrinder'); ?>
                                </a>
                                |
                                <a href="<?php echo wp_nonce_url(admin_url('admin.php?page=hexgrinder-maps&action=delete&map_id=' . $map->id), 'delete_map_' . $map->id); ?>" onclick="return confirm('<?php _e('Are you sure?', 'hexgrinder'); ?>');" class="delete">
                                    <?php _e('Delete', 'hexgrinder'); ?>
                                </a>
                            </td>
                        </tr>
                        <?php endforeach; ?>
                    <?php else : ?>
                        <tr>
                            <td colspan="9"><?php _e('No maps found.', 'hexgrinder'); ?></td>
                        </tr>
                    <?php endif; ?>
                </tbody>
            </table>
            
            <?php if ($total_pages > 1) : ?>
            <div class="tablenav bottom">
                <div class="tablenav-pages">
                    <?php
                    echo paginate_links(array(
                        'base' => add_query_arg('paged', '%#%'),
                        'format' => '',
                        'prev_text' => __('&laquo;'),
                        'next_text' => __('&raquo;'),
                        'total' => $total_pages,
                        'current' => $current_page
                    ));
                    ?>
                </div>
            </div>
            <?php endif; ?>
        </div>
        <?php
    }
    
    /**
     * Render general section description
     */
    public function render_general_section() {
        echo '<p>' . __('Configure general HexGrinder settings.', 'hexgrinder') . '</p>';
    }
    
    /**
     * Render max maps field
     */
    public function render_max_maps_field() {
        $options = get_option('hexgrinder_options');
        $value = isset($options['max_maps_per_user']) ? $options['max_maps_per_user'] : 50;
        ?>
        <input type="number" name="hexgrinder_options[max_maps_per_user]" value="<?php echo esc_attr($value); ?>" min="1" max="1000">
        <p class="description"><?php _e('Maximum number of maps each user can create. Set to 0 for unlimited.', 'hexgrinder'); ?></p>
        <?php
    }
    
    /**
     * Render public maps field
     */
    public function render_public_maps_field() {
        $options = get_option('hexgrinder_options');
        $checked = isset($options['allow_public_maps']) ? $options['allow_public_maps'] : 1;
        ?>
        <label>
            <input type="checkbox" name="hexgrinder_options[allow_public_maps]" value="1" <?php checked($checked, 1); ?>>
            <?php _e('Allow users to make their maps public', 'hexgrinder'); ?>
        </label>
        <?php
    }
    
    /**
     * Render auto-save field
     */
    public function render_auto_save_field() {
        $options = get_option('hexgrinder_options');
        $checked = isset($options['enable_auto_save']) ? $options['enable_auto_save'] : 1;
        ?>
        <label>
            <input type="checkbox" name="hexgrinder_options[enable_auto_save]" value="1" <?php checked($checked, 1); ?>>
            <?php _e('Enable auto-save functionality', 'hexgrinder'); ?>
        </label>
        <p class="description"><?php _e('Automatically saves map progress every minute.', 'hexgrinder'); ?></p>
        <?php
    }
}

// Initialize admin
HexGrinder_Admin::get_instance();
