<?php
/**
 * HexGrinder Login Form Template
 */

if (!defined('ABSPATH')) {
    exit;
}
?>

<div class="hexgrinder-login-container">
    <div class="hexgrinder-login-box">
        <div class="login-header">
            <span class="login-icon">⬡</span>
            <h2><?php _e('Welcome to HexGrinder', 'hexgrinder'); ?></h2>
            <p><?php _e('Log in to save your adventures', 'hexgrinder'); ?></p>
        </div>
        
        <?php
        // Show any error messages
        if (isset($_GET['login']) && $_GET['login'] === 'failed') {
            echo '<div class="login-error">' . __('Invalid username or password.', 'hexgrinder') . '</div>';
        }
        ?>
        
        <form method="post" action="<?php echo esc_url(wp_login_url()); ?>" class="hexgrinder-login-form">
            <div class="form-group">
                <label for="user_login"><?php _e('Username or Email', 'hexgrinder'); ?></label>
                <input type="text" name="log" id="user_login" class="form-input" required>
            </div>
            
            <div class="form-group">
                <label for="user_pass"><?php _e('Password', 'hexgrinder'); ?></label>
                <input type="password" name="pwd" id="user_pass" class="form-input" required>
            </div>
            
            <div class="form-group remember-me">
                <label>
                    <input type="checkbox" name="rememberme" value="forever">
                    <?php _e('Remember me', 'hexgrinder'); ?>
                </label>
            </div>
            
            <input type="hidden" name="redirect_to" value="<?php echo esc_url(get_permalink()); ?>">
            
            <button type="submit" name="wp-submit" class="login-btn">
                <?php _e('Log In', 'hexgrinder'); ?>
            </button>
        </form>
        
        <div class="login-footer">
            <?php if (get_option('users_can_register')) : ?>
                <p>
                    <?php _e("Don't have an account?", 'hexgrinder'); ?>
                    <a href="<?php echo esc_url(wp_registration_url()); ?>"><?php _e('Register', 'hexgrinder'); ?></a>
                </p>
            <?php endif; ?>
            <p>
                <a href="<?php echo esc_url(wp_lostpassword_url()); ?>"><?php _e('Forgot password?', 'hexgrinder'); ?></a>
            </p>
        </div>
    </div>
</div>

<style>
.hexgrinder-login-container {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 60vh;
    padding: 2rem;
    background: var(--bg-deep, #0a0a0f);
}

.hexgrinder-login-box {
    background: var(--bg-card, #12121a);
    border: 1px solid var(--border-subtle, #2a2a3a);
    border-radius: 8px;
    padding: 2rem;
    max-width: 400px;
    width: 100%;
}

.login-header {
    text-align: center;
    margin-bottom: 2rem;
}

.login-icon {
    font-size: 3rem;
    color: var(--accent-gold, #c9a84c);
}

.login-header h2 {
    font-family: 'Cinzel', serif;
    color: var(--accent-gold, #c9a84c);
    margin: 1rem 0 0.5rem;
}

.login-header p {
    color: var(--text-secondary, #9a94a8);
    margin: 0;
}

.login-error {
    background: rgba(191, 92, 92, 0.2);
    border: 1px solid var(--accent-ember, #bf5c5c);
    color: var(--accent-ember, #bf5c5c);
    padding: 0.75rem;
    border-radius: 4px;
    margin-bottom: 1rem;
    text-align: center;
}

.hexgrinder-login-form .form-group {
    margin-bottom: 1.25rem;
}

.hexgrinder-login-form label {
    display: block;
    color: var(--text-secondary, #9a94a8);
    margin-bottom: 0.5rem;
    font-size: 0.9rem;
}

.hexgrinder-login-form .form-input {
    width: 100%;
    padding: 0.75rem;
    background: var(--bg-elevated, #1a1a25);
    border: 1px solid var(--border-subtle, #2a2a3a);
    border-radius: 4px;
    color: var(--text-primary, #e8e4f0);
    font-size: 1rem;
}

.hexgrinder-login-form .form-input:focus {
    outline: none;
    border-color: var(--accent-mystic, #7c5cbf);
}

.remember-me label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    cursor: pointer;
}

.login-btn {
    width: 100%;
    padding: 0.875rem;
    background: var(--accent-mystic, #7c5cbf);
    border: none;
    border-radius: 4px;
    color: white;
    font-family: 'Cinzel', serif;
    font-size: 1rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    cursor: pointer;
    transition: background 0.2s;
}

.login-btn:hover {
    background: #9370db;
}

.login-footer {
    margin-top: 1.5rem;
    text-align: center;
    border-top: 1px solid var(--border-subtle, #2a2a3a);
    padding-top: 1.5rem;
}

.login-footer p {
    margin: 0.5rem 0;
    color: var(--text-muted, #6a6478);
    font-size: 0.9rem;
}

.login-footer a {
    color: var(--accent-mystic, #7c5cbf);
    text-decoration: none;
}

.login-footer a:hover {
    color: var(--accent-gold, #c9a84c);
}
</style>
