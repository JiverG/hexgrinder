<?php
/**
 * HexGrinder Shortcodes
 * 
 * Provides shortcodes for embedding HexGrinder in WordPress pages.
 */

if (!defined('ABSPATH')) {
    exit;
}

class HexGrinder_Shortcodes {
    
    /**
     * Initialize shortcodes
     */
    public static function init() {
        add_shortcode('hexgrinder_app', array(__CLASS__, 'render_app'));
        add_shortcode('hexgrinder_dashboard', array(__CLASS__, 'render_dashboard'));
        add_shortcode('hexgrinder_map_builder', array(__CLASS__, 'render_map_builder'));
        add_shortcode('hexgrinder_encounter_manager', array(__CLASS__, 'render_encounter_manager'));
        add_shortcode('hexgrinder_hex_description_manager', array(__CLASS__, 'render_hex_description_manager'));
        add_shortcode('hexgrinder_login_form', array(__CLASS__, 'render_login_form'));
    }
    
    /**
     * Render the main HexGrinder application
     */
    public static function render_app($atts) {
        $atts = shortcode_atts(array(
            'map_id' => 0,
            'mode' => 'full', // full, compact
        ), $atts, 'hexgrinder_app');
        
        ob_start();
        
        // Include the app template
        include HEXGRINDER_PLUGIN_DIR . 'templates/app.php';
        
        return ob_get_clean();
    }
    
    /**
     * Render the user dashboard
     */
    public static function render_dashboard($atts) {
        $atts = shortcode_atts(array(
            'per_page' => 12,
        ), $atts, 'hexgrinder_dashboard');

        // Check if user is logged in
        if (!is_user_logged_in()) {
            return self::render_login_prompt();
        }

        ob_start();

        // Include the dashboard template
        include HEXGRINDER_PLUGIN_DIR . 'templates/dashboard.php';

        return ob_get_clean();
    }

    /**
     * Render the map builder
     */
    public static function render_map_builder($atts) {
        $atts = shortcode_atts(array(
            'template_id' => 0,
        ), $atts, 'hexgrinder_map_builder');

        ob_start();

        // Include the map builder template
        include HEXGRINDER_PLUGIN_DIR . 'templates/map-builder.php';

        return ob_get_clean();
    }

    /**
     * Render the encounter manager
     */
    public static function render_encounter_manager($atts) {
        $atts = shortcode_atts(array(
        ), $atts, 'hexgrinder_encounter_manager');

        // Check if user is logged in
        if (!is_user_logged_in()) {
            return self::render_login_prompt();
        }

        ob_start();

        // Include the encounter manager template
        include HEXGRINDER_PLUGIN_DIR . 'templates/encounter-manager.php';

        return ob_get_clean();
    }

    /**
     * Render the hex description manager
     */
    public static function render_hex_description_manager($atts) {
        $atts = shortcode_atts(array(
        ), $atts, 'hexgrinder_hex_description_manager');

        // Check if user is logged in
        if (!is_user_logged_in()) {
            return self::render_login_prompt();
        }

        ob_start();

        // Include the hex description manager template
        include HEXGRINDER_PLUGIN_DIR . 'templates/hex-description-manager.php';

        return ob_get_clean();
    }

    /**
     * Render login form
     */
    public static function render_login_form($atts) {
        if (is_user_logged_in()) {
            return '<p>' . __('You are already logged in.', 'hexgrinder') . '</p>';
        }
        
        ob_start();
        
        // Include the login template
        include HEXGRINDER_PLUGIN_DIR . 'templates/login-form.php';
        
        return ob_get_clean();
    }
    
    /**
     * Render login prompt for non-logged-in users
     */
    private static function render_login_prompt() {
        $login_url = wp_login_url(get_permalink());
        $register_url = wp_registration_url();
        
        ob_start();
        ?>
        <div class="hexgrinder-login-prompt">
            <div class="login-prompt-content">
                <div class="login-prompt-icon">🗺️</div>
                <h2><?php _e('Welcome to HexGrinder', 'hexgrinder'); ?></h2>
                <p><?php _e('Log in or create an account to save your maps and track your expeditions.', 'hexgrinder'); ?></p>
                <div class="login-prompt-buttons">
                    <a href="<?php echo esc_url($login_url); ?>" class="btn btn-primary">
                        <?php _e('Log In', 'hexgrinder'); ?>
                    </a>
                    <?php if (get_option('users_can_register')) : ?>
                    <a href="<?php echo esc_url($register_url); ?>" class="btn btn-secondary">
                        <?php _e('Create Account', 'hexgrinder'); ?>
                    </a>
                    <?php endif; ?>
                </div>
                <p class="login-prompt-guest">
                    <a href="<?php echo esc_url(add_query_arg('guest', '1', get_permalink())); ?>">
                        <?php _e('Continue as guest (maps won\'t be saved)', 'hexgrinder'); ?>
                    </a>
                </p>
            </div>
        </div>
        <style>
            .hexgrinder-login-prompt {
                display: flex;
                justify-content: center;
                align-items: center;
                min-height: 60vh;
                padding: 2rem;
            }
            .login-prompt-content {
                text-align: center;
                max-width: 400px;
                background: #12121a;
                padding: 3rem;
                border-radius: 8px;
                border: 1px solid #2a2a3a;
            }
            .login-prompt-icon {
                font-size: 4rem;
                margin-bottom: 1rem;
            }
            .login-prompt-content h2 {
                font-family: 'Cinzel', serif;
                color: #c9a84c;
                margin-bottom: 1rem;
            }
            .login-prompt-content p {
                color: #9a94a8;
                margin-bottom: 1.5rem;
            }
            .login-prompt-buttons {
                display: flex;
                gap: 1rem;
                justify-content: center;
                flex-wrap: wrap;
            }
            .login-prompt-buttons .btn {
                padding: 0.75rem 1.5rem;
                border-radius: 4px;
                text-decoration: none;
                font-family: 'Cinzel', serif;
                font-weight: 600;
                transition: all 0.2s;
            }
            .btn-primary {
                background: #7c5cbf;
                color: white;
            }
            .btn-primary:hover {
                background: #9370db;
            }
            .btn-secondary {
                background: transparent;
                color: #c9a84c;
                border: 1px solid #c9a84c;
            }
            .btn-secondary:hover {
                background: rgba(201, 168, 76, 0.1);
            }
            .login-prompt-guest {
                margin-top: 1.5rem;
                font-size: 0.9rem;
            }
            .login-prompt-guest a {
                color: #6a6478;
            }
            .login-prompt-guest a:hover {
                color: #9a94a8;
            }
        </style>
        <?php
        return ob_get_clean();
    }
}
