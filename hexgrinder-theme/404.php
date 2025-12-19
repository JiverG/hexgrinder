<?php
/**
 * The template for displaying 404 pages (not found)
 *
 * @package HexGrinder_Theme
 */

get_header();
?>

<main id="primary" class="site-main">
    <div class="content-area">
        <section class="error-404 not-found">
            <header class="page-header">
                <h1 class="page-title">4<span style="color: var(--accent-mystic);">⬡</span>4</h1>
            </header>

            <div class="page-content">
                <h2><?php esc_html_e('Lost in the Wilderness', 'hexgrinder-theme'); ?></h2>
                <p><?php esc_html_e('The hex you seek has not been explored yet. Perhaps you took a wrong turn at the mountains?', 'hexgrinder-theme'); ?></p>
                
                <div class="error-actions">
                    <a href="<?php echo esc_url(home_url('/')); ?>" class="btn">
                        🏠 <?php esc_html_e('Return Home', 'hexgrinder-theme'); ?>
                    </a>
                    
                    <?php 
                    $hex_explorer = get_page_by_path('hex-explorer');
                    if ($hex_explorer) : 
                    ?>
                        <a href="<?php echo esc_url(get_permalink($hex_explorer)); ?>" class="btn btn-primary">
                            🗺️ <?php esc_html_e('Start Exploring', 'hexgrinder-theme'); ?>
                        </a>
                    <?php endif; ?>
                </div>
            </div>
        </section>
    </div>
</main>

<style>
.error-404 {
    text-align: center;
    padding: 4rem 0;
}

.error-404 .page-title {
    font-size: 8rem;
    color: var(--accent-gold);
    margin-bottom: 1rem;
    line-height: 1;
}

.error-404 h2 {
    font-size: 2rem;
    color: var(--text-primary);
    margin-bottom: 1rem;
}

.error-404 p {
    font-size: 1.25rem;
    color: var(--text-secondary);
    max-width: 500px;
    margin: 0 auto 2rem;
}

.error-actions {
    display: flex;
    gap: 1rem;
    justify-content: center;
    flex-wrap: wrap;
}

@media (max-width: 768px) {
    .error-404 .page-title {
        font-size: 5rem;
    }
}
</style>

<?php
get_footer();
