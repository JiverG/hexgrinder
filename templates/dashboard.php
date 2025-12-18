<?php
/**
 * HexGrinder Dashboard Template
 * 
 * Displays user's saved maps and sharing options.
 * 
 * @package HexGrinder
 */

if (!defined('ABSPATH')) {
    exit;
}

$user_id = get_current_user_id();
$user = wp_get_current_user();
$maps = HexGrinder_DB::get_user_maps($user_id, 50, 0, true);
$app_url = get_permalink(get_page_by_path('hex-explorer'));
$builder_url = get_permalink(get_page_by_path('hex-map-builder'));
?>

<div id="hexgrinder-dashboard" class="hexgrinder-dashboard">

    <!-- Site Navigation -->
    <div class="hexgrinder-site-nav">
        <a href="<?php echo esc_url(home_url('/')); ?>" class="hexgrinder-nav-link">HOME</a>
        <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-explorer'))); ?>" class="hexgrinder-nav-link">HEX EXPLORER</a>
        <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-explorer-dashboard'))); ?>" class="hexgrinder-nav-link">MY MAPS</a>
        <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-encounter-tables'))); ?>" class="hexgrinder-nav-link">MY ENCOUNTERS</a>
        <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-description-tables'))); ?>" class="hexgrinder-nav-link">MY HEXES</a>
    </div>

    <!-- Dashboard Header -->
    <div class="dashboard-header">
        <div class="dashboard-header-left">
            <h1>🗺️ My Maps</h1>
            <p class="dashboard-subtitle">Welcome back, <?php echo esc_html($user->display_name); ?></p>
        </div>
        <div class="dashboard-header-right">
            <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-encounter-tables'))); ?>" class="dashboard-btn secondary">
                Encounter Tables
            </a>
            <a href="<?php echo esc_url(get_permalink(get_page_by_path('hex-description-tables'))); ?>" class="dashboard-btn secondary">
                Hex Descriptions
            </a>
            <a href="<?php echo esc_url($builder_url); ?>" class="dashboard-btn primary">
                ➕ New Map
            </a>
        </div>
    </div>

    <!-- Dashboard Stats -->
    <div class="dashboard-stats">
        <div class="stat-card">
            <div class="stat-number"><?php echo count($maps); ?></div>
            <div class="stat-label">Total Maps</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">
                <?php 
                $total_explored = 0;
                foreach ($maps as $map) {
                    $total_explored += intval($map->hexes_explored);
                }
                echo $total_explored;
                ?>
            </div>
            <div class="stat-label">Hexes Explored</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">
                <?php 
                $own_maps = array_filter($maps, function($m) use ($user_id) { 
                    return $m->user_id == $user_id; 
                });
                echo count($own_maps);
                ?>
            </div>
            <div class="stat-label">Your Maps</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">
                <?php 
                $shared_maps = array_filter($maps, function($m) use ($user_id) { 
                    return $m->user_id != $user_id; 
                });
                echo count($shared_maps);
                ?>
            </div>
            <div class="stat-label">Shared With You</div>
        </div>
    </div>

    <!-- Filter Tabs -->
    <div class="dashboard-tabs">
        <button class="tab-btn active" data-filter="all">All Maps</button>
        <button class="tab-btn" data-filter="owned">My Maps</button>
        <button class="tab-btn" data-filter="templates">My Templates</button>
        <button class="tab-btn" data-filter="shared">Shared With Me</button>
    </div>

    <!-- Maps Grid -->
    <div class="maps-grid" id="mapsGrid">
        <?php if (empty($maps)) : ?>
            <div class="empty-state-large">
                <div class="empty-icon">🗺️</div>
                <h3>No Maps Yet</h3>
                <p>Start your first adventure by creating a new map!</p>
                <a href="<?php echo esc_url($app_url); ?>" class="dashboard-btn primary large">
                    Begin Expedition
                </a>
            </div>
        <?php else : ?>
            <?php foreach ($maps as $map) :
                $is_owner = $map->user_id == $user_id;
                $is_template = isset($map->is_template) && $map->is_template;
                $access_class = $is_owner ? 'owned' : 'shared';
                if ($is_template) {
                    $access_class .= ' template';
                }
            ?>
                <div class="map-card <?php echo $access_class; ?>" data-map-id="<?php echo esc_attr($map->id); ?>" data-access="<?php echo $access_class; ?>" data-is-template="<?php echo $is_template ? '1' : '0'; ?>">
                    <div class="map-card-header">
                        <div class="map-thumbnail">
                            <span class="map-icon"><?php echo $is_template ? '🎨' : '🗺️'; ?></span>
                            <?php if ($map->biome_set === 'frozen_north') : ?>
                                <span class="biome-badge">❄️</span>
                            <?php endif; ?>
                        </div>
                        <?php if ($is_template) : ?>
                            <div class="template-badge" title="Custom Map Template">
                                🎨 Template
                            </div>
                        <?php elseif (!$is_owner) : ?>
                            <div class="shared-badge" title="Shared by <?php echo esc_attr($map->owner_name); ?>">
                                👥 Shared
                            </div>
                        <?php elseif ($map->is_public) : ?>
                            <div class="public-badge" title="This map is public">
                                🌐 Public
                            </div>
                        <?php endif; ?>
                    </div>
                    <div class="map-card-body">
                        <h3 class="map-name"><?php echo esc_html($map->map_name); ?></h3>
                        <?php if (!$is_owner) : ?>
                            <p class="map-owner">by <?php echo esc_html($map->owner_name); ?></p>
                        <?php endif; ?>
                        <div class="map-stats">
                            <span class="map-stat" title="Hexes Explored">
                                🧭 <?php echo intval($map->hexes_explored); ?>
                            </span>
                            <span class="map-stat" title="Hexes Revealed">
                                👁️ <?php echo intval($map->hexes_revealed); ?>
                            </span>
                        </div>
                        <div class="map-date">
                            Last updated: <?php echo human_time_diff(strtotime($map->updated_at), current_time('timestamp')); ?> ago
                        </div>
                    </div>
                    <div class="map-card-footer">
                        <?php if ($is_template) : ?>
                            <!-- Template buttons -->
                            <a href="<?php echo esc_url(add_query_arg('use_template', $map->id, $app_url)); ?>" class="map-btn primary">
                                ▶️ Use Template
                            </a>
                            <?php if ($is_owner) : ?>
                                <a href="<?php echo esc_url(add_query_arg('template_id', $map->id, $builder_url)); ?>" class="map-btn">
                                    ✏️ Edit
                                </a>
                                <button class="map-btn danger" onclick="confirmDeleteMap(<?php echo esc_attr($map->id); ?>, '<?php echo esc_js($map->map_name); ?>')">
                                    🗑️
                                </button>
                            <?php endif; ?>
                        <?php else : ?>
                            <!-- Regular map buttons -->
                            <a href="<?php echo esc_url(add_query_arg('map_id', $map->id, $app_url)); ?>" class="map-btn primary">
                                <?php echo ($is_owner || $map->access_type === 'edit') ? '✏️ Continue' : '👁️ View'; ?>
                            </a>
                            <?php if ($is_owner) : ?>
                                <button class="map-btn" onclick="openShareModal(<?php echo esc_attr($map->id); ?>, '<?php echo esc_js($map->map_name); ?>')">
                                    🔗 Share
                                </button>
                                <button class="map-btn danger" onclick="confirmDeleteMap(<?php echo esc_attr($map->id); ?>, '<?php echo esc_js($map->map_name); ?>')">
                                    🗑️
                                </button>
                            <?php endif; ?>
                        <?php endif; ?>
                    </div>
                </div>
            <?php endforeach; ?>
        <?php endif; ?>
    </div>

    <!-- Share Modal -->
    <div class="modal" id="shareModal">
        <div class="modal-content">
            <div class="modal-header">
                <h3 class="modal-title">🔗 Share Map</h3>
                <button class="modal-close" onclick="closeShareModal()">&times;</button>
            </div>
            <div class="modal-body">
                <p class="share-map-name" id="shareMapName"></p>
                
                <!-- Public Toggle -->
                <div class="share-section">
                    <h4>Public Access</h4>
                    <label class="toggle-label">
                        <input type="checkbox" id="sharePublicToggle" onchange="toggleMapPublic()">
                        <span class="toggle-text">Allow anyone to view this map</span>
                    </label>
                </div>

                <!-- Share with User -->
                <div class="share-section">
                    <h4>Share with User</h4>
                    <div class="share-user-form">
                        <input type="email" id="shareUserEmail" class="form-input" placeholder="Enter user's email">
                        <select id="sharePermission" class="form-select">
                            <option value="view">Can View</option>
                            <option value="edit">Can Edit</option>
                        </select>
                        <button class="dashboard-btn" onclick="shareWithUser()">Share</button>
                    </div>
                </div>

                <!-- Current Shares -->
                <div class="share-section">
                    <h4>Shared With</h4>
                    <div id="currentShares" class="current-shares">
                        <p class="no-shares">Not shared with anyone yet.</p>
                    </div>
                </div>
            </div>
            <div class="modal-footer">
                <button class="dashboard-btn" onclick="closeShareModal()">Done</button>
            </div>
        </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <div class="modal" id="deleteModal">
        <div class="modal-content modal-small">
            <div class="modal-header">
                <h3 class="modal-title">🗑️ Delete Map</h3>
                <button class="modal-close" onclick="closeDeleteModal()">&times;</button>
            </div>
            <div class="modal-body">
                <p>Are you sure you want to delete "<span id="deleteMapName"></span>"?</p>
                <p class="warning-text">This action cannot be undone.</p>
            </div>
            <div class="modal-footer">
                <button class="dashboard-btn" onclick="closeDeleteModal()">Cancel</button>
                <button class="dashboard-btn danger" onclick="deleteMap()">Delete</button>
            </div>
        </div>
    </div>

</div>

<script>
(function() {
    // Tab filtering
    const tabs = document.querySelectorAll('.tab-btn');
    const cards = document.querySelectorAll('.map-card');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            const filter = this.dataset.filter;

            // Update active tab
            tabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');

            // Filter cards
            cards.forEach(card => {
                const isTemplate = card.dataset.isTemplate === '1';
                const access = card.dataset.access;
                const isOwned = access.includes('owned');
                const isShared = access.includes('shared');

                if (filter === 'all') {
                    card.style.display = '';
                } else if (filter === 'owned' && isOwned && !isTemplate) {
                    card.style.display = '';
                } else if (filter === 'templates' && isTemplate) {
                    card.style.display = '';
                } else if (filter === 'shared' && isShared) {
                    card.style.display = '';
                } else {
                    card.style.display = 'none';
                }
            });
        });
    });

    // Share modal
    let currentShareMapId = null;

    window.openShareModal = function(mapId, mapName) {
        currentShareMapId = mapId;
        document.getElementById('shareMapName').textContent = mapName;
        document.getElementById('shareModal').classList.add('active');
        loadShareInfo(mapId);
    };

    window.closeShareModal = function() {
        document.getElementById('shareModal').classList.remove('active');
        currentShareMapId = null;
    };

    function loadShareInfo(mapId) {
        jQuery.post(hexgrinderData.ajaxUrl, {
            action: 'hexgrinder_share_map',
            nonce: hexgrinderData.nonce,
            map_id: mapId,
            share_action: 'get_shares'
        }, function(response) {
            if (response.success) {
                document.getElementById('sharePublicToggle').checked = response.data.is_public;
                renderShares(response.data.shares);
            }
        });
    }

    function renderShares(shares) {
        const container = document.getElementById('currentShares');
        if (!shares || shares.length === 0) {
            container.innerHTML = '<p class="no-shares">Not shared with anyone yet.</p>';
            return;
        }

        let html = '<ul class="shares-list">';
        shares.forEach(share => {
            html += `
                <li class="share-item">
                    <span class="share-user">${share.display_name}</span>
                    <span class="share-permission">${share.permission}</span>
                    <button class="remove-share-btn" onclick="removeShare(${share.shared_with})">&times;</button>
                </li>
            `;
        });
        html += '</ul>';
        container.innerHTML = html;
    }

    window.toggleMapPublic = function() {
        const isPublic = document.getElementById('sharePublicToggle').checked;
        jQuery.post(hexgrinderData.ajaxUrl, {
            action: 'hexgrinder_share_map',
            nonce: hexgrinderData.nonce,
            map_id: currentShareMapId,
            share_action: 'set_public',
            is_public: isPublic ? 1 : 0
        });
    };

    window.shareWithUser = function() {
        const email = document.getElementById('shareUserEmail').value;
        const permission = document.getElementById('sharePermission').value;

        if (!email) {
            alert('Please enter an email address.');
            return;
        }

        jQuery.post(hexgrinderData.ajaxUrl, {
            action: 'hexgrinder_share_map',
            nonce: hexgrinderData.nonce,
            map_id: currentShareMapId,
            share_action: 'share_user',
            email: email,
            permission: permission
        }, function(response) {
            if (response.success) {
                document.getElementById('shareUserEmail').value = '';
                loadShareInfo(currentShareMapId);
            } else {
                alert(response.data.message || 'Failed to share map.');
            }
        });
    };

    window.removeShare = function(userId) {
        jQuery.post(hexgrinderData.ajaxUrl, {
            action: 'hexgrinder_share_map',
            nonce: hexgrinderData.nonce,
            map_id: currentShareMapId,
            share_action: 'unshare_user',
            target_user_id: userId
        }, function(response) {
            if (response.success) {
                loadShareInfo(currentShareMapId);
            }
        });
    };

    // Delete modal
    let deleteMapId = null;

    window.confirmDeleteMap = function(mapId, mapName) {
        deleteMapId = mapId;
        document.getElementById('deleteMapName').textContent = mapName;
        document.getElementById('deleteModal').classList.add('active');
    };

    window.closeDeleteModal = function() {
        document.getElementById('deleteModal').classList.remove('active');
        deleteMapId = null;
    };

    window.deleteMap = function() {
        if (!deleteMapId) return;

        jQuery.post(hexgrinderData.ajaxUrl, {
            action: 'hexgrinder_delete_map',
            nonce: hexgrinderData.nonce,
            map_id: deleteMapId
        }, function(response) {
            if (response.success) {
                // Remove card from DOM
                const card = document.querySelector(`.map-card[data-map-id="${deleteMapId}"]`);
                if (card) {
                    card.remove();
                }
                closeDeleteModal();
            } else {
                alert(response.data.message || 'Failed to delete map.');
            }
        });
    };
})();
</script>
