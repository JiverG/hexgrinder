<!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
    <meta charset="<?php bloginfo('charset'); ?>">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="profile" href="https://gmpg.org/xfn/11">
    <?php wp_head(); ?>
</head>

<body <?php body_class(); ?>>
<?php wp_body_open(); ?>

<div id="page" class="site">
    <a class="skip-link screen-reader-text" href="#content"><?php esc_html_e('Skip to content', 'hexgrinder-theme'); ?></a>

    <header id="masthead" class="site-header">
        <div class="header-inner">
            <!-- Site Branding -->
            <div class="site-branding">
                <span class="site-logo">⬡</span>
                <?php if (is_front_page() && is_home()) : ?>
                    <h1 class="site-title"><a href="<?php echo esc_url(home_url('/')); ?>" rel="home"><?php bloginfo('name'); ?></a></h1>
                <?php else : ?>
                    <p class="site-title"><a href="<?php echo esc_url(home_url('/')); ?>" rel="home"><?php bloginfo('name'); ?></a></p>
                <?php endif; ?>
                
                <?php
                $description = get_bloginfo('description', 'display');
                if ($description || is_customize_preview()) :
                ?>
                    <p class="site-description"><?php echo $description; ?></p>
                <?php endif; ?>
            </div>

            <!-- Main Navigation -->
            <nav id="site-navigation" class="main-navigation">
                <?php
                wp_nav_menu(array(
                    'theme_location' => 'primary',
                    'menu_id'        => 'primary-menu',
                    'container'      => false,
                    'fallback_cb'    => 'hexgrinder_theme_fallback_menu',
                ));
                ?>
            </nav>

            <!-- Header Actions -->
            <div class="header-actions">
                <?php if (is_user_logged_in()) : ?>
                    <?php $current_user = wp_get_current_user(); ?>
                    <span class="user-greeting">
                        <?php printf(__('Hi, %s', 'hexgrinder-theme'), esc_html($current_user->display_name)); ?>
                    </span>
                    <a href="<?php echo esc_url(wp_logout_url(home_url())); ?>" class="header-btn">
                        <span><?php _e('Logout', 'hexgrinder-theme'); ?></span>
                    </a>
                <?php else : ?>
                    <a href="<?php echo esc_url(wp_login_url(get_permalink())); ?>" class="header-btn">
                        <span><?php _e('Login', 'hexgrinder-theme'); ?></span>
                    </a>
                    <?php if (get_option('users_can_register')) : ?>
                        <a href="<?php echo esc_url(wp_registration_url()); ?>" class="header-btn primary">
                            <span><?php _e('Register', 'hexgrinder-theme'); ?></span>
                        </a>
                    <?php endif; ?>
                <?php endif; ?>
                
                <button class="menu-toggle" aria-controls="primary-menu" aria-expanded="false">
                    ☰
                </button>
            </div>
        </div>
    </header>

    <div id="content" class="site-content">
<?php

/**
 * Fallback menu if no menu is set
 */
function hexgrinder_theme_fallback_menu() {
    $hex_explorer = get_page_by_path('hex-explorer');
    $my_maps = get_page_by_path('hex-explorer-dashboard');
    $encounter_tables = get_page_by_path('hex-encounter-tables');
    $hex_descriptions = get_page_by_path('hex-description-tables');
    ?>
    <ul id="primary-menu">
        <li class="<?php echo is_front_page() ? 'current-menu-item' : ''; ?>">
            <a href="<?php echo esc_url(home_url('/')); ?>"><?php _e('Home', 'hexgrinder-theme'); ?></a>
        </li>
        <?php if ($hex_explorer) : ?>
        <li class="<?php echo is_page($hex_explorer->ID) ? 'current-menu-item' : ''; ?>">
            <a href="<?php echo esc_url(get_permalink($hex_explorer)); ?>"><?php _e('Hex Explorer', 'hexgrinder-theme'); ?></a>
        </li>
        <?php endif; ?>
        <?php if ($my_maps) : ?>
            <?php if (is_user_logged_in()) : ?>
            <li class="<?php echo is_page($my_maps->ID) ? 'current-menu-item' : ''; ?>">
                <a href="<?php echo esc_url(get_permalink($my_maps)); ?>"><?php _e('My Maps', 'hexgrinder-theme'); ?></a>
            </li>
            <?php else : ?>
            <li>
                <span class="disabled-link"><?php _e('My Maps', 'hexgrinder-theme'); ?></span>
            </li>
            <?php endif; ?>
        <?php endif; ?>
        <?php if ($encounter_tables) : ?>
            <?php if (is_user_logged_in()) : ?>
            <li class="<?php echo is_page($encounter_tables->ID) ? 'current-menu-item' : ''; ?>">
                <a href="<?php echo esc_url(get_permalink($encounter_tables)); ?>"><?php _e('Encounter Tables', 'hexgrinder-theme'); ?></a>
            </li>
            <?php else : ?>
            <li>
                <span class="disabled-link"><?php _e('Encounter Tables', 'hexgrinder-theme'); ?></span>
            </li>
            <?php endif; ?>
        <?php endif; ?>
        <?php if ($hex_descriptions) : ?>
            <?php if (is_user_logged_in()) : ?>
            <li class="<?php echo is_page($hex_descriptions->ID) ? 'current-menu-item' : ''; ?>">
                <a href="<?php echo esc_url(get_permalink($hex_descriptions)); ?>"><?php _e('Hex Descriptions', 'hexgrinder-theme'); ?></a>
            </li>
            <?php else : ?>
            <li>
                <span class="disabled-link"><?php _e('Hex Descriptions', 'hexgrinder-theme'); ?></span>
            </li>
            <?php endif; ?>
        <?php endif; ?>
    </ul>
    <?php
}
