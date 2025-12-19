<?php
/**
 * Template part for displaying posts
 *
 * @package HexGrinder_Theme
 */
?>

<article id="post-<?php the_ID(); ?>" <?php post_class('post-card'); ?>>
    <?php if (has_post_thumbnail()) : ?>
        <div class="post-thumbnail">
            <a href="<?php the_permalink(); ?>">
                <?php the_post_thumbnail('medium_large'); ?>
            </a>
        </div>
    <?php endif; ?>
    
    <div class="post-card-content">
        <header class="entry-header">
            <?php
            if (is_singular()) :
                the_title('<h1 class="entry-title">', '</h1>');
            else :
                the_title('<h2 class="entry-title"><a href="' . esc_url(get_permalink()) . '" rel="bookmark">', '</a></h2>');
            endif;
            ?>

            <?php if ('post' === get_post_type()) : ?>
                <div class="entry-meta">
                    <span class="posted-on"><?php echo get_the_date(); ?></span>
                    <span class="byline"><?php printf(esc_html__('by %s', 'hexgrinder-theme'), get_the_author()); ?></span>
                </div>
            <?php endif; ?>
        </header>

        <div class="entry-content">
            <?php
            if (is_singular()) :
                the_content();
            else :
                the_excerpt();
            endif;
            ?>
        </div>

        <?php if (!is_singular()) : ?>
            <footer class="entry-footer">
                <a href="<?php the_permalink(); ?>" class="read-more">
                    <?php esc_html_e('Read More →', 'hexgrinder-theme'); ?>
                </a>
            </footer>
        <?php endif; ?>
    </div>
</article>

<style>
.post-card {
    background: var(--bg-card);
    border: 1px solid var(--border-subtle);
    border-radius: 8px;
    overflow: hidden;
    margin-bottom: 2rem;
    transition: all 0.3s ease;
}

.post-card:hover {
    border-color: var(--border-glow);
    transform: translateY(-2px);
}

.post-card .post-thumbnail img {
    width: 100%;
    height: auto;
    display: block;
}

.post-card-content {
    padding: 1.5rem;
}

.post-card .entry-title {
    font-size: 1.5rem;
    margin-bottom: 0.5rem;
}

.post-card .entry-title a {
    color: var(--text-primary);
}

.post-card .entry-title a:hover {
    color: var(--accent-gold);
}

.post-card .entry-meta {
    font-size: 0.85rem;
    color: var(--text-muted);
    margin-bottom: 1rem;
}

.post-card .entry-meta span {
    margin-right: 1rem;
}

.post-card .entry-content {
    color: var(--text-secondary);
    margin-bottom: 1rem;
}

.read-more {
    font-family: 'Cinzel', serif;
    font-size: 0.85rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--accent-mystic);
}

.read-more:hover {
    color: var(--accent-gold);
}
</style>
