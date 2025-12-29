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

    <!-- Features Section -->
    <section class="features-section">
        <div class="features-layout">
            <!-- Left Column - Description -->
            <div class="features-description">
                <h2 class="features-heading"><?php _e('A TOOL FOR GETTING LOST ON PURPOSE', 'hexgrinder-theme'); ?></h2>
                <p><?php _e('Hexgrinder is a hex exploration engine.', 'hexgrinder-theme'); ?></p>
                <p><?php _e('It does not plan your world.', 'hexgrinder-theme'); ?><br>
                <?php _e('It does not protect your party.', 'hexgrinder-theme'); ?><br>
                <?php _e('It does not care what\'s over the next hill.', 'hexgrinder-theme'); ?></p>
                <p><?php _e('You click a hex.', 'hexgrinder-theme'); ?><br>
                <?php _e('The land reveals itself.', 'hexgrinder-theme'); ?><br>
                <?php _e('The dice decide what lives there.', 'hexgrinder-theme'); ?></p>

                <h3 class="features-subheading"><?php _e('HOW IT WORKS', 'hexgrinder-theme'); ?></h3>
                <p><?php _e('Unexplored hexes are hidden.', 'hexgrinder-theme'); ?></p>
                <p><?php _e('Click a hex to reveal terrain.', 'hexgrinder-theme'); ?></p>
                <p><?php _e('Click again to explore.', 'hexgrinder-theme'); ?></p>
                <p><?php _e('Something happens. Or it doesn\'t.', 'hexgrinder-theme'); ?></p>
                <p><?php _e('That\'s it.', 'hexgrinder-theme'); ?></p>

                <h3 class="features-subheading"><?php _e('WHAT YOU GET', 'hexgrinder-theme'); ?></h3>
                <p><?php _e('Each hex may contain:', 'hexgrinder-theme'); ?></p>
                <ul class="features-list">
                    <li><?php _e('Serenity (most travel is quiet)', 'hexgrinder-theme'); ?></li>
                    <li><?php _e('Signs, landmarks, or ruins of the old world', 'hexgrinder-theme'); ?></li>
                    <li><?php _e('Creatures (neutral, hostile, deadly)', 'hexgrinder-theme'); ?></li>
                    <li><?php _e('Settlements', 'hexgrinder-theme'); ?></li>
                    <li><?php _e('Dungeons', 'hexgrinder-theme'); ?></li>
                </ul>
                <p><?php _e('Hexgrinder favors emergence over balance.', 'hexgrinder-theme'); ?></p>

                <h3 class="features-subheading"><?php _e('DUNGEONS', 'hexgrinder-theme'); ?></h3>
                <p><?php _e('Some hexes hide holes in the earth.', 'hexgrinder-theme'); ?></p>
                <p><?php _e('When you find one:', 'hexgrinder-theme'); ?></p>
                <ul class="features-list">
                    <li><?php _e('Rooms are revealed one at a time', 'hexgrinder-theme'); ?></li>
                    <li><?php _e('Encounters are generated as you go', 'hexgrinder-theme'); ?></li>
                    <li><?php _e('There is no guarantee of safety or symmetry', 'hexgrinder-theme'); ?></li>
                </ul>
                <p><?php _e('Bring torches.', 'hexgrinder-theme'); ?></p>

                <h3 class="features-subheading"><?php _e('WHAT THIS TOOL IS FOR', 'hexgrinder-theme'); ?></h3>
                <ul class="features-list">
                    <li><?php _e('Hexploration', 'hexgrinder-theme'); ?></li>
                    <li><?php _e('Solo play', 'hexgrinder-theme'); ?></li>
                    <li><?php _e('Sandbox campaigns', 'hexgrinder-theme'); ?></li>
                    <li><?php _e('Improvised sessions', 'hexgrinder-theme'); ?></li>
                    <li><?php _e('GM tools, not GM answers', 'hexgrinder-theme'); ?></li>
                </ul>

                <p class="features-tagline"><?php _e('PRAISE THE HEX!', 'hexgrinder-theme'); ?></p>
            </div>

            <!-- Right Column - Feature Cards -->
            <div class="features-grid">
                <div class="feature-card">
                    <div class="feature-icon">🗺️</div>
                    <h3><?php _e('Procedural Hex Maps', 'hexgrinder-theme'); ?></h3>
                    <p><?php _e('Explore infinite procedurally generated wilderness with 10+ terrain types and intelligent terrain placement.', 'hexgrinder-theme'); ?></p>
                </div>

                <div class="feature-card">
                    <div class="feature-icon">🏰</div>
                    <h3><?php _e('Dungeon Generation', 'hexgrinder-theme'); ?></h3>
                    <p><?php _e('Discover dungeons while exploring. Each dungeon is procedurally generated with rooms, corridors, and encounters.', 'hexgrinder-theme'); ?></p>
                </div>

                <div class="feature-card">
                    <div class="feature-icon">⚔️</div>
                    <h3><?php _e('Random Encounters', 'hexgrinder-theme'); ?></h3>
                    <p><?php _e('Terrain-specific encounter tables bring your exploration to life with unique events and discoveries.', 'hexgrinder-theme'); ?></p>
                </div>

                <div class="feature-card">
                    <div class="feature-icon">💾</div>
                    <h3><?php _e('Cloud Saves', 'hexgrinder-theme'); ?></h3>
                    <p><?php _e('Create an account to save your maps to the cloud. Auto-save ensures you never lose progress.', 'hexgrinder-theme'); ?></p>
                </div>

                <div class="feature-card">
                    <div class="feature-icon">👥</div>
                    <h3><?php _e('Share Maps', 'hexgrinder-theme'); ?></h3>
                    <p><?php _e('Share your maps with other players. Grant view or edit permissions for collaborative exploration.', 'hexgrinder-theme'); ?></p>
                </div>

                <div class="feature-card">
                    <div class="feature-icon">🎲</div>
                    <h3><?php _e('Built-in Dice Roller', 'hexgrinder-theme'); ?></h3>
                    <p><?php _e('Quick dice roller supports any combination of dice. Perfect for resolving encounters on the fly.', 'hexgrinder-theme'); ?></p>
                </div>
            </div>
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
    gap: 1rem;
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
    animation: rotate-clockwise 4s linear infinite;
}

.hex-center {
    transform: translateY(8px);
    animation: rotate-counter-clockwise 4s linear infinite;
}

.hex-right {
    animation: rotate-clockwise 4s linear infinite;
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

/* Features Section */
.features-section {
    padding: 4rem 2rem;
    max-width: 1400px;
    margin: 0 auto;
}

.features-layout {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4rem;
    align-items: start;
}

.features-description {
    color: var(--text-secondary);
    line-height: 1.8;
}

.features-description p {
    margin-bottom: 1rem;
}

.features-heading {
    font-family: 'Cinzel', serif;
    font-size: 1.5rem;
    color: var(--accent-gold);
    margin-bottom: 1.5rem;
    letter-spacing: 0.1em;
}

.features-subheading {
    font-family: 'Cinzel', serif;
    font-size: 1.1rem;
    color: var(--accent-gold);
    margin-top: 2rem;
    margin-bottom: 1rem;
    letter-spacing: 0.05em;
}

.features-list {
    list-style: none;
    padding: 0;
    margin: 0 0 1rem 0;
}

.features-list li {
    padding-left: 1.5rem;
    position: relative;
    margin-bottom: 0.5rem;
}

.features-list li::before {
    content: "⬡";
    position: absolute;
    left: 0;
    color: var(--accent-gold);
    font-size: 0.75rem;
}

.features-tagline {
    font-family: 'Cinzel', serif;
    font-size: 1.25rem;
    color: var(--accent-gold);
    margin-top: 2rem;
    letter-spacing: 0.15em;
    font-weight: 600;
}

.features-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 1.5rem;
}

.feature-card {
    background: var(--bg-card);
    border: 1px solid var(--border-subtle);
    border-radius: 8px;
    padding: 1.5rem;
    text-align: center;
    transition: all 0.3s ease;
}

.feature-card:hover {
    border-color: var(--border-glow);
    transform: translateY(-5px);
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
}

.feature-icon {
    font-size: 3rem;
    margin-bottom: 1rem;
}

.feature-card h3 {
    font-family: 'Cinzel', serif;
    color: var(--accent-gold);
    margin-bottom: 0.75rem;
}

.feature-card p {
    color: var(--text-secondary);
    margin: 0;
    line-height: 1.6;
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
    .features-layout {
        grid-template-columns: 1fr;
        gap: 3rem;
    }

    .features-description {
        order: 1;
    }

    .features-grid {
        order: 2;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    }
}

@media (max-width: 768px) {
    .hero-section {
        padding: 4rem 1.5rem;
    }

    .hero-icon {
        font-size: 3.5rem;
    }

    .features-section {
        padding: 3rem 1.5rem;
    }

    .feature-card {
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
