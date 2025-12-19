<?php
/**
 * The main template file
 *
 * @package HexGrinder_Theme
 */

get_header();
?>

<main id="primary" class="site-main">
    <div class="content-area">
        <?php if (have_posts()) : ?>

            <?php if (is_home() && !is_front_page()) : ?>
                <header class="page-header">
                    <h1 class="page-title"><?php single_post_title(); ?></h1>
                </header>
            <?php endif; ?>

            <div class="posts-list">
                <?php
                while (have_posts()) :
                    the_post();
                    get_template_part('template-parts/content', get_post_type());
                endwhile;
                ?>
            </div>

            <?php the_posts_navigation(); ?>

        <?php else : ?>

            <div class="no-results">
                <h1><?php esc_html_e('Nothing Found', 'hexgrinder-theme'); ?></h1>
                <p><?php esc_html_e('It seems we can&rsquo;t find what you&rsquo;re looking for.', 'hexgrinder-theme'); ?></p>
                
                <?php if (hexgrinder_theme_plugin_active()) : ?>
                    <p>
                        <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-explorer'))); ?>" class="btn btn-primary">
                            <?php esc_html_e('Start Exploring', 'hexgrinder-theme'); ?>
                        </a>
                    </p>
                <?php endif; ?>
            </div>

        <?php endif; ?>
    </div>
</main>

<?php
get_footer();
