<?php
/**
 * The template for displaying all single posts
 *
 * @package HexGrinder_Theme
 */

get_header();
?>

<main id="primary" class="site-main">
    <div class="content-area">
        <?php
        while (have_posts()) :
            the_post();
        ?>

        <article id="post-<?php the_ID(); ?>" <?php post_class(); ?>>
            <header class="entry-header">
                <?php the_title('<h1 class="entry-title">', '</h1>'); ?>
                
                <div class="entry-meta">
                    <span class="posted-on">
                        <?php echo get_the_date(); ?>
                    </span>
                    <span class="byline">
                        <?php printf(esc_html__('by %s', 'hexgrinder-theme'), get_the_author()); ?>
                    </span>
                    <?php if (has_category()) : ?>
                        <span class="cat-links">
                            <?php the_category(', '); ?>
                        </span>
                    <?php endif; ?>
                </div>
            </header>

            <?php if (has_post_thumbnail()) : ?>
                <div class="post-thumbnail">
                    <?php the_post_thumbnail('large'); ?>
                </div>
            <?php endif; ?>

            <div class="entry-content">
                <?php
                the_content();

                wp_link_pages(array(
                    'before' => '<div class="page-links">' . esc_html__('Pages:', 'hexgrinder-theme'),
                    'after'  => '</div>',
                ));
                ?>
            </div>

            <footer class="entry-footer">
                <?php if (has_tag()) : ?>
                    <div class="tags-links">
                        <?php the_tags('<span class="tags-label">' . esc_html__('Tags:', 'hexgrinder-theme') . '</span> ', ', '); ?>
                    </div>
                <?php endif; ?>
                
                <?php
                edit_post_link(
                    sprintf(
                        wp_kses(
                            __('Edit <span class="screen-reader-text">%s</span>', 'hexgrinder-theme'),
                            array('span' => array('class' => array()))
                        ),
                        wp_kses_post(get_the_title())
                    ),
                    '<span class="edit-link">',
                    '</span>'
                );
                ?>
            </footer>
        </article>

        <?php
        // Post navigation
        the_post_navigation(array(
            'prev_text' => '<span class="nav-subtitle">' . esc_html__('Previous:', 'hexgrinder-theme') . '</span> <span class="nav-title">%title</span>',
            'next_text' => '<span class="nav-subtitle">' . esc_html__('Next:', 'hexgrinder-theme') . '</span> <span class="nav-title">%title</span>',
        ));

        // Comments
        if (comments_open() || get_comments_number()) :
            comments_template();
        endif;

        endwhile;
        ?>
    </div>
</main>

<?php
get_footer();
