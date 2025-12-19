<?php
/**
 * Template Name: HexGrinder Full Width
 * Template Post Type: page
 *
 * A full-width template designed for the HexGrinder app pages.
 * Removes extra padding and allows the plugin to use maximum screen space.
 *
 * @package HexGrinder_Theme
 */

get_header();
?>

<main id="primary" class="site-main hexgrinder-main">
    <?php
    while (have_posts()) :
        the_post();
        the_content();
    endwhile;
    ?>
</main>

<?php
get_footer();
