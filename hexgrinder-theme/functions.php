<?php
/**
 * HexGrinder Theme Functions
 *
 * @package HexGrinder_Theme
 * @version 1.0.0
 */

if (!defined('ABSPATH')) {
    exit;
}

// Theme version
define('HEXGRINDER_THEME_VERSION', '1.0.0');

/**
 * Theme Setup
 */
function hexgrinder_theme_setup() {
    // Add theme support
    add_theme_support('title-tag');
    add_theme_support('post-thumbnails');
    add_theme_support('custom-logo', array(
        'height'      => 60,
        'width'       => 200,
        'flex-height' => true,
        'flex-width'  => true,
    ));
    add_theme_support('html5', array(
        'search-form',
        'comment-form',
        'comment-list',
        'gallery',
        'caption',
        'style',
        'script',
    ));
    add_theme_support('customize-selective-refresh-widgets');
    add_theme_support('automatic-feed-links');
    
    // Register navigation menus
    register_nav_menus(array(
        'primary' => __('Primary Menu', 'hexgrinder-theme'),
        'footer'  => __('Footer Menu', 'hexgrinder-theme'),
    ));
    
    // Set content width
    global $content_width;
    if (!isset($content_width)) {
        $content_width = 1200;
    }
}
add_action('after_setup_theme', 'hexgrinder_theme_setup');

/**
 * Enqueue Scripts and Styles
 */
function hexgrinder_theme_scripts() {
    // Google Fonts
    wp_enqueue_style(
        'hexgrinder-fonts',
        'https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=JetBrains+Mono:wght@400;500&display=swap',
        array(),
        null
    );
    
    // Main stylesheet
    wp_enqueue_style(
        'hexgrinder-theme-style',
        get_stylesheet_uri(),
        array('hexgrinder-fonts'),
        HEXGRINDER_THEME_VERSION
    );
    
    // Theme JavaScript
    wp_enqueue_script(
        'hexgrinder-theme-script',
        get_template_directory_uri() . '/js/theme.js',
        array(),
        HEXGRINDER_THEME_VERSION,
        true
    );
    
    // Comment reply script
    if (is_singular() && comments_open() && get_option('thread_comments')) {
        wp_enqueue_script('comment-reply');
    }
}
add_action('wp_enqueue_scripts', 'hexgrinder_theme_scripts');

/**
 * Register Widget Areas
 */
function hexgrinder_theme_widgets_init() {
    register_sidebar(array(
        'name'          => __('Sidebar', 'hexgrinder-theme'),
        'id'            => 'sidebar-1',
        'description'   => __('Add widgets here to appear in your sidebar.', 'hexgrinder-theme'),
        'before_widget' => '<section id="%1$s" class="widget %2$s">',
        'after_widget'  => '</section>',
        'before_title'  => '<h3 class="widget-title">',
        'after_title'   => '</h3>',
    ));
    
    register_sidebar(array(
        'name'          => __('Footer Widgets', 'hexgrinder-theme'),
        'id'            => 'footer-1',
        'description'   => __('Add widgets here to appear in your footer.', 'hexgrinder-theme'),
        'before_widget' => '<div id="%1$s" class="widget %2$s">',
        'after_widget'  => '</div>',
        'before_title'  => '<h3 class="widget-title">',
        'after_title'   => '</h3>',
    ));
}
add_action('widgets_init', 'hexgrinder_theme_widgets_init');

/**
 * Add body classes for HexGrinder pages
 */
function hexgrinder_theme_body_classes($classes) {
    global $post;
    
    // Check if this is a HexGrinder page
    if (is_page() && $post) {
        $content = $post->post_content;
        
        // Check for HexGrinder shortcodes
        if (has_shortcode($content, 'hexgrinder_app') || 
            has_shortcode($content, 'hexgrinder_dashboard')) {
            $classes[] = 'hexgrinder-app-page';
            $classes[] = 'full-width';
        }
    }
    
    // Add dark theme class
    $classes[] = 'dark-theme';
    
    return $classes;
}
add_filter('body_class', 'hexgrinder_theme_body_classes');

/**
 * Custom template for HexGrinder pages
 */
function hexgrinder_theme_template_include($template) {
    global $post;
    
    if (is_page() && $post) {
        $content = $post->post_content;
        
        // Use full-width template for HexGrinder pages
        if (has_shortcode($content, 'hexgrinder_app') || 
            has_shortcode($content, 'hexgrinder_dashboard')) {
            $new_template = locate_template(array('template-hexgrinder.php'));
            if (!empty($new_template)) {
                return $new_template;
            }
        }
    }
    
    return $template;
}
add_filter('template_include', 'hexgrinder_theme_template_include');

/**
 * Customize login page to match theme
 */
function hexgrinder_theme_login_styles() {
    ?>
    <style type="text/css">
        body.login {
            background-color: #0a0a0f;
            background-image: 
                radial-gradient(ellipse at 20% 0%, rgba(124, 92, 191, 0.08) 0%, transparent 50%),
                radial-gradient(ellipse at 80% 100%, rgba(201, 168, 76, 0.06) 0%, transparent 50%);
        }
        
        .login h1 a {
            background-image: none !important;
            font-family: 'Cinzel', serif;
            font-size: 30px !important;
            color: #c9a84c !important;
            text-indent: 0 !important;
            width: auto !important;
            height: auto !important;
            background-size: auto !important;
        }
        
        .login h1 a:after {
            content: '⬡ HexGrinder';
        }
        
        .login form {
            background: #12121a;
            border: 1px solid #2a2a3a;
            border-radius: 8px;
        }
        
        .login form .input,
        .login input[type="text"],
        .login input[type="password"] {
            background: #1a1a25;
            border: 1px solid #2a2a3a;
            color: #e8e4f0;
        }
        
        .login form .input:focus,
        .login input[type="text"]:focus,
        .login input[type="password"]:focus {
            border-color: #7c5cbf;
            box-shadow: 0 0 0 1px #7c5cbf;
        }
        
        .login label {
            color: #9a94a8;
        }

        .login p {
            color: #e8e4f0;
        }

        .login #login_error {
            background: #1a1a25;
            border-left-color: #dc3232;
            color: #e8e4f0;
        }

        .login .privacy-policy-page-link {
            color: #7c5cbf;
        }

        .login .privacy-policy-page-link:hover {
            color: #c9a84c;
        }

        .wp-core-ui .button-primary {
            background: #7c5cbf;
            border-color: #7c5cbf;
            font-family: 'Cinzel', serif;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }
        
        .wp-core-ui .button-primary:hover {
            background: #9370db;
            border-color: #9370db;
        }
        
        .login #nav,
        .login #backtoblog {
            text-align: center;
        }
        
        .login #nav a,
        .login #backtoblog a {
            color: #7c5cbf;
        }
        
        .login #nav a:hover,
        .login #backtoblog a:hover {
            color: #c9a84c;
        }
        
        .login .message,
        .login .notice {
            background: #1a1a25;
            border-left-color: #7c5cbf;
            color: #e8e4f0;
        }
    </style>
    <?php
}
add_action('login_enqueue_scripts', 'hexgrinder_theme_login_styles');

/**
 * Change login logo URL
 */
function hexgrinder_theme_login_logo_url() {
    return home_url();
}
add_filter('login_headerurl', 'hexgrinder_theme_login_logo_url');

/**
 * Change login logo title
 */
function hexgrinder_theme_login_logo_title() {
    return get_bloginfo('name');
}
add_filter('login_headertext', 'hexgrinder_theme_login_logo_title');

/**
 * Add preconnect for Google Fonts
 */
function hexgrinder_theme_resource_hints($urls, $relation_type) {
    if ('preconnect' === $relation_type) {
        $urls[] = array(
            'href' => 'https://fonts.googleapis.com',
        );
        $urls[] = array(
            'href' => 'https://fonts.gstatic.com',
            'crossorigin' => 'anonymous',
        );
    }
    return $urls;
}
add_filter('wp_resource_hints', 'hexgrinder_theme_resource_hints', 10, 2);

/**
 * Excerpt length
 */
function hexgrinder_theme_excerpt_length($length) {
    return 30;
}
add_filter('excerpt_length', 'hexgrinder_theme_excerpt_length');

/**
 * Excerpt more text
 */
function hexgrinder_theme_excerpt_more($more) {
    return '&hellip;';
}
add_filter('excerpt_more', 'hexgrinder_theme_excerpt_more');

/**
 * Add async/defer to scripts
 */
function hexgrinder_theme_script_loader_tag($tag, $handle, $src) {
    $async_scripts = array('hexgrinder-theme-script');
    
    if (in_array($handle, $async_scripts)) {
        return str_replace(' src', ' defer src', $tag);
    }
    
    return $tag;
}
add_filter('script_loader_tag', 'hexgrinder_theme_script_loader_tag', 10, 3);

/**
 * Remove WordPress version from head
 */
remove_action('wp_head', 'wp_generator');

/**
 * Disable emoji scripts
 */
function hexgrinder_theme_disable_emojis() {
    remove_action('wp_head', 'print_emoji_detection_script', 7);
    remove_action('admin_print_scripts', 'print_emoji_detection_script');
    remove_action('wp_print_styles', 'print_emoji_styles');
    remove_action('admin_print_styles', 'print_emoji_styles');
}
add_action('init', 'hexgrinder_theme_disable_emojis');

/**
 * Helper function to check if HexGrinder plugin is active
 */
function hexgrinder_theme_plugin_active() {
    return class_exists('HexGrinder');
}

/**
 * Admin notice if HexGrinder plugin is not active
 */
function hexgrinder_theme_plugin_notice() {
    if (!hexgrinder_theme_plugin_active()) {
        ?>
        <div class="notice notice-warning is-dismissible">
            <p>
                <strong><?php _e('HexGrinder Theme:', 'hexgrinder-theme'); ?></strong>
                <?php _e('This theme is designed to work with the HexGrinder plugin. Please install and activate it for the best experience.', 'hexgrinder-theme'); ?>
            </p>
        </div>
        <?php
    }
}
add_action('admin_notices', 'hexgrinder_theme_plugin_notice');

/**
 * Customizer additions
 */
function hexgrinder_theme_customize_register($wp_customize) {
    // Footer section
    $wp_customize->add_section('hexgrinder_footer', array(
        'title'    => __('Footer Settings', 'hexgrinder-theme'),
        'priority' => 120,
    ));
    
    // Footer text
    $wp_customize->add_setting('footer_text', array(
        'default'           => '',
        'sanitize_callback' => 'sanitize_text_field',
        'transport'         => 'refresh',
    ));
    
    $wp_customize->add_control('footer_text', array(
        'label'    => __('Footer Text', 'hexgrinder-theme'),
        'section'  => 'hexgrinder_footer',
        'type'     => 'text',
    ));
}
add_action('customize_register', 'hexgrinder_theme_customize_register');
