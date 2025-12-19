    </div><!-- #content -->

    <footer id="colophon" class="site-footer">
        <div class="footer-inner">
            <div class="footer-info">
                <?php
                $footer_text = get_theme_mod('footer_text');
                if ($footer_text) :
                    echo esc_html($footer_text);
                else :
                ?>
                    <span class="footer-logo">⬡</span>
                    <?php printf(
                        __('&copy; %1$s %2$s. Powered by HexGrinder.', 'hexgrinder-theme'),
                        date('Y'),
                        get_bloginfo('name')
                    ); ?>
                <?php endif; ?>
            </div>
            
            <?php if (has_nav_menu('footer')) : ?>
            <nav class="footer-nav">
                <?php
                wp_nav_menu(array(
                    'theme_location' => 'footer',
                    'menu_id'        => 'footer-menu',
                    'container'      => false,
                    'depth'          => 1,
                ));
                ?>
            </nav>
            <?php endif; ?>
        </div>
    </footer>
</div><!-- #page -->

<?php wp_footer(); ?>

</body>
</html>
