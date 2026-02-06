<?php
/**
 * The front page template
 *
 * @package HexGrinder_Theme
 */

// Enqueue assets for the subscriber options tab
add_action('wp_footer', function() {
    if (defined('HEXGRINDER_PLUGIN_URL') && defined('HEXGRINDER_VERSION')) {
        wp_enqueue_style('hexgrinder-styles', HEXGRINDER_PLUGIN_URL . 'assets/css/hexgrinder.css', array(), HEXGRINDER_VERSION);
        wp_enqueue_style('hexgrinder-dice', HEXGRINDER_PLUGIN_URL . 'assets/css/dice-roller.css', array(), HEXGRINDER_VERSION);
        wp_enqueue_style('hexgrinder-oracle', HEXGRINDER_PLUGIN_URL . 'assets/css/oracle.css', array(), HEXGRINDER_VERSION);
        wp_enqueue_style('hexgrinder-weather', HEXGRINDER_PLUGIN_URL . 'assets/css/weather.css', array(), HEXGRINDER_VERSION);
        wp_enqueue_script('hexgrinder-app', HEXGRINDER_PLUGIN_URL . 'assets/js/hexgrinder-app.js', array('jquery'), HEXGRINDER_VERSION, true);
        wp_enqueue_script('hexgrinder-dice-roller', HEXGRINDER_PLUGIN_URL . 'assets/js/dice-roller.js', array('hexgrinder-app'), HEXGRINDER_VERSION, true);
        wp_enqueue_script('hexgrinder-oracle', HEXGRINDER_PLUGIN_URL . 'assets/js/oracle.js', array('hexgrinder-app'), HEXGRINDER_VERSION, true);
        wp_enqueue_script('hexgrinder-weather', HEXGRINDER_PLUGIN_URL . 'assets/js/weather.js', array('hexgrinder-app'), HEXGRINDER_VERSION, true);
    }
}, 5);

get_header();

// Check if HexGrinder plugin is active
$plugin_active = hexgrinder_theme_plugin_active();
$hex_explorer = get_page_by_path('hex-explorer');
$my_maps = get_page_by_path('hex-explorer-dashboard');
?>

<main id="primary" class="site-main">
    
    <!-- Hero Section -->
    <section class="hero-section">
        <div class="hero-content">
            <?php if (is_user_logged_in()) : ?>
                <p class="welcome-member"><?php _e('Welcome Member!', 'hexgrinder-theme'); ?></p>
            <?php endif; ?>
            <div class="hero-icons">
                <div class="hero-icon hex-left">
                    <svg viewBox="0 0 100 100" width="100%" height="100%">
                        <polygon points="50,2 93,27 93,73 50,98 7,73 7,27" fill="none" stroke="currentColor" stroke-width="4"/>
                    </svg>
                </div>
                <div class="hero-icon hex-center">
                    <svg viewBox="0 0 100 100" width="100%" height="100%">
                        <polygon points="50,2 93,27 93,73 50,98 7,73 7,27" fill="none" stroke="currentColor" stroke-width="4"/>
                    </svg>
                </div>
                <div class="hero-icon hex-right">
                    <svg viewBox="0 0 100 100" width="100%" height="100%">
                        <polygon points="50,2 93,27 93,73 50,98 7,73 7,27" fill="none" stroke="currentColor" stroke-width="4"/>
                    </svg>
                </div>
            </div>
            <h1 class="hero-title"><?php bloginfo('name'); ?></h1>
            <p class="hero-subtitle"><?php bloginfo('description'); ?></p>
            
            <?php if ($plugin_active && $hex_explorer) : ?>
                <div class="hero-buttons">
                    <a href="<?php echo esc_url(get_permalink($hex_explorer)); ?>" class="btn btn-primary btn-large">
                        🗺️ <?php _e('Start Exploring', 'hexgrinder-theme'); ?>
                    </a>
                    <?php if (is_user_logged_in() && $my_maps) : ?>
                        <a href="<?php echo esc_url(get_permalink($my_maps)); ?>" class="btn btn-large">
                            📁 <?php _e('My Maps', 'hexgrinder-theme'); ?>
                        </a>
                    <?php elseif (!is_user_logged_in()) : ?>
                        <a href="<?php echo esc_url(wp_login_url(get_permalink($hex_explorer))); ?>" class="btn btn-large">
                            🔑 <?php _e('Login to Save Maps', 'hexgrinder-theme'); ?>
                        </a>
                    <?php endif; ?>
                </div>
            <?php endif; ?>
        </div>
    </section>

    <!-- Tools Section -->
    <section class="tools-section">
        <h2 class="tools-heading"><?php _e('Digital Tools for Tabletop Adventurers', 'hexgrinder-theme'); ?></h2>
        <p class="tools-intro"><?php _e('A collection of free, browser-based utilities designed to help Game Masters run better sessions, whether you\'re exploring procedurally generated wilderness, tracking initiative in Pathfinder 2e, or delving into dangerous dungeons.', 'hexgrinder-theme'); ?></p>

        <div class="tools-grid">
            <!-- HexGrinder -->
            <a href="<?php echo esc_url($hex_explorer ? get_permalink($hex_explorer) : '/hexgrinderapp/'); ?>" class="tool-card">
                <div class="tool-icon">🗺️</div>
                <h3><?php _e('HexGrinder', 'hexgrinder-theme'); ?> <span class="badge badge-solo"><?php _e('Solo RPG', 'hexgrinder-theme'); ?></span></h3>
                <p class="tool-description"><?php _e('Game Master emulation utilities for solo and GM-less play. Generate wilderness hexes, consult the oracle, and let fate guide your story.', 'hexgrinder-theme'); ?></p>
                <ul class="tool-features">
                    <li><?php _e('Procedural hex wilderness generation', 'hexgrinder-theme'); ?></li>
                    <li><?php _e('Mythic Oracle for fate questions and random events', 'hexgrinder-theme'); ?></li>
                    <li><?php _e('Integrated dice roller', 'hexgrinder-theme'); ?></li>
                </ul>
                <span class="tool-link"><?php _e('Explore HexGrinder', 'hexgrinder-theme'); ?></span>
            </a>

            <!-- Encounter Helper -->
            <a href="https://encounterhelper.nerdgrinder.com" class="tool-card" target="_blank" rel="noopener">
                <div class="tool-icon">⚔️</div>
                <h3><?php _e('Encounter Helper', 'hexgrinder-theme'); ?> <span class="badge badge-pf2e"><?php _e('PF2E', 'hexgrinder-theme'); ?></span></h3>
                <p class="tool-description"><?php _e('A streamlined initiative tracker built specifically for Pathfinder 2nd Edition. Import characters, track HP, and keep combat flowing.', 'hexgrinder-theme'); ?></p>
                <ul class="tool-features">
                    <li><?php _e('Import characters directly from Pathbuilder 2e', 'hexgrinder-theme'); ?></li>
                    <li><?php _e('Pull creatures from Archives of Nethys', 'hexgrinder-theme'); ?></li>
                    <li><?php _e('Track initiative, HP, AC, and conditions', 'hexgrinder-theme'); ?></li>
                    <li><?php _e('Sync across devices with account login', 'hexgrinder-theme'); ?></li>
                </ul>
                <span class="tool-link"><?php _e('Launch Encounter Helper', 'hexgrinder-theme'); ?></span>
            </a>

            <!-- DungeonGrinder -->
            <a href="https://dungeon-grinder.com" class="tool-card" target="_blank" rel="noopener">
                <div class="tool-icon">🏰</div>
                <h3><?php _e('DungeonGrinder', 'hexgrinder-theme'); ?> <span class="badge badge-osr"><?php _e('OSR', 'hexgrinder-theme'); ?></span></h3>
                <p class="tool-description"><?php _e('A classic dungeon map explorer with authentic old-school D&D aesthetics. Reveal rooms one by one as your party delves deeper into danger.', 'hexgrinder-theme'); ?></p>
                <ul class="tool-features">
                    <li><?php _e('Room-by-room fog-of-war exploration', 'hexgrinder-theme'); ?></li>
                    <li><?php _e('Modern blue map aesthetic', 'hexgrinder-theme'); ?></li>
                    <li><?php _e('Detailed room descriptions', 'hexgrinder-theme'); ?></li>
                    <li><?php _e('Encounter system for each room', 'hexgrinder-theme'); ?></li>
                    <li><?php _e('Load custom dungeon maps', 'hexgrinder-theme'); ?></li>
                </ul>
                <span class="tool-link"><?php _e('Enter the Dungeon', 'hexgrinder-theme'); ?></span>
            </a>
        </div>
    </section>

    <!-- CTA Section -->
    <?php if ($plugin_active && $hex_explorer) : ?>
    <section class="cta-section">
        <div class="cta-content">
            <h2><?php _e('Ready to Begin Your Adventure?', 'hexgrinder-theme'); ?></h2>
            <p><?php _e('Start exploring uncharted wilderness, discover ancient dungeons, and create your own adventure.', 'hexgrinder-theme'); ?></p>
            <a href="<?php echo esc_url(get_permalink($hex_explorer)); ?>" class="btn btn-primary btn-large">
                <?php _e('Launch HexGrinder', 'hexgrinder-theme'); ?>
            </a>
        </div>
    </section>
    <?php endif; ?>

</main>

<style>
/* Front Page Styles */
.hero-section {
    text-align: center;
    padding: 6rem 2rem;
    background: linear-gradient(180deg, var(--bg-deep) 0%, var(--bg-card) 100%);
    border-bottom: 1px solid var(--border-subtle);
}

.hero-icons {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 0;
    margin-bottom: 1rem;
}

.hero-icon {
    font-size: 5rem;
    width: 5rem;
    height: 5rem;
    display: flex;
    align-items: center;
    justify-content: center;
    line-height: 1;
}

.hex-left {
    animation: rotate-clockwise 8s linear infinite;
}

.hex-center {
    transform: translateY(8px);
    animation: rotate-counter-clockwise 8s linear infinite;
}

.hex-right {
    animation: rotate-clockwise 8s linear infinite;
}

@keyframes rotate-clockwise {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}

@keyframes rotate-counter-clockwise {
    0% { transform: translateY(8px) rotate(0deg); }
    100% { transform: translateY(8px) rotate(-360deg); }
}

.welcome-member {
    font-size: 1.5rem;
    color: var(--accent-gold);
    margin-bottom: 1rem;
    font-weight: 600;
    letter-spacing: 0.1em;
}

.hero-title {
    font-size: clamp(2.5rem, 6vw, 4rem);
    margin-bottom: 0.5rem;
    background: linear-gradient(135deg, var(--text-primary) 0%, var(--accent-gold) 50%, var(--text-primary) 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
}

.hero-subtitle {
    font-size: 1.25rem;
    color: var(--text-secondary);
    margin-bottom: 2rem;
    max-width: 600px;
    margin-left: auto;
    margin-right: auto;
}

.hero-buttons {
    display: flex;
    gap: 1rem;
    justify-content: center;
    flex-wrap: wrap;
}

.btn-large {
    padding: 1rem 2rem;
    font-size: 1rem;
}

/* Tools Section */
.tools-section {
    padding: 4rem 2rem;
    max-width: 1200px;
    margin: 0 auto;
    text-align: center;
}

.tools-heading {
    font-family: 'Cinzel', serif;
    font-size: 1.75rem;
    color: var(--accent-gold);
    margin-bottom: 1rem;
    letter-spacing: 0.1em;
}

.tools-intro {
    color: var(--text-secondary);
    max-width: 800px;
    margin: 0 auto 3rem;
    line-height: 1.8;
    font-size: 1.05rem;
}

.tools-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 2rem;
    text-align: left;
}

.tool-card {
    display: flex;
    flex-direction: column;
    background: var(--bg-card);
    border: 1px solid var(--border-subtle);
    border-radius: 8px;
    padding: 2rem 1.5rem;
    text-decoration: none;
    color: inherit;
    transition: all 0.3s ease;
}

.tool-card:hover {
    border-color: var(--border-glow);
    transform: translateY(-5px);
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
}

.tool-icon {
    font-size: 3rem;
    margin-bottom: 1rem;
    text-align: center;
}

.tool-card h3 {
    font-family: 'Cinzel', serif;
    color: var(--accent-gold);
    margin-bottom: 0.75rem;
    font-size: 1.15rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
}

.badge {
    font-family: 'Cormorant Garamond', serif;
    font-size: 0.7rem;
    padding: 0.15rem 0.5rem;
    border-radius: 3px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    font-weight: 700;
}

.badge-solo {
    background: var(--accent-mystic);
    color: white;
}

.badge-pf2e {
    background: var(--accent-ember);
    color: white;
}

.badge-osr {
    background: var(--accent-jade);
    color: white;
}

.tool-description {
    color: var(--text-secondary);
    line-height: 1.6;
    margin-bottom: 1rem;
    flex-grow: 1;
}

.tool-features {
    list-style: none;
    padding: 0;
    margin: 0 0 1.5rem 0;
}

.tool-features li {
    padding-left: 1.5rem;
    position: relative;
    margin-bottom: 0.4rem;
    color: var(--text-secondary);
    font-size: 0.95rem;
    line-height: 1.5;
}

.tool-features li::before {
    content: "⬡";
    position: absolute;
    left: 0;
    color: var(--accent-gold);
    font-size: 0.7rem;
    top: 0.2rem;
}

.tool-link {
    display: inline-block;
    font-family: 'Cinzel', serif;
    font-size: 0.85rem;
    color: var(--accent-mystic);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    font-weight: 600;
    margin-top: auto;
    transition: color 0.2s ease;
}

.tool-card:hover .tool-link {
    color: #9370db;
}

/* CTA Section */
.cta-section {
    background: var(--bg-elevated);
    padding: 4rem 2rem;
    text-align: center;
    border-top: 1px solid var(--border-subtle);
}

.cta-content {
    max-width: 600px;
    margin: 0 auto;
}

.cta-content h2 {
    color: var(--accent-gold);
    margin-bottom: 1rem;
}

.cta-content p {
    color: var(--text-secondary);
    margin-bottom: 2rem;
    font-size: 1.1rem;
}

@media (max-width: 968px) {
    .tools-grid {
        grid-template-columns: 1fr;
        max-width: 500px;
        margin: 0 auto;
    }
}

@media (max-width: 768px) {
    .hero-section {
        padding: 4rem 1.5rem;
    }

    .hero-icon {
        font-size: 3.5rem;
    }

    .tools-section {
        padding: 3rem 1.5rem;
    }

    .tool-card {
        padding: 1.5rem;
    }
}
</style>

<?php
// Include subscriber options tab if plugin is active
if ($plugin_active && defined('HEXGRINDER_PLUGIN_DIR')) {
    $show_save_buttons = false;
    include HEXGRINDER_PLUGIN_DIR . 'templates/global-tabs.php';
}

get_footer();
