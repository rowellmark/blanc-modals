<?php
/**
 * Main application bootstrap for the Blanc Modals plugin.
 *
 * Registers Gutenberg blocks, REST API routes, and the custom block category.
 *
 * @package Blanc\Modals
 */

namespace BuildForUser\Modals\App;

if (! defined('ABSPATH')) {
    exit;
}

/**
 * Core plugin class — hooks into WordPress init, REST, and block systems.
 */
class App
{
    /** @var string Absolute path to the main plugin file. */
    protected $file;

    /**
     * @param string $file Absolute path to the main plugin file (index.php).
     */
    public function __construct($file)
    {
        $this->file = $file;
        register_activation_hook($this->file, [$this, 'activate']);
        add_action('init', [$this, 'register_blocks']);
        add_action('rest_api_init', [$this, 'register_rest_fields']);
        add_filter('block_categories_all', [$this, 'register_block_category']);
    }

    /**
     * Plugin activation callback — flushes rewrite rules so the CPT works immediately.
     */
    public function activate()
    {
        flush_rewrite_rules();
    }

    /**
     * Register Gutenberg blocks from the wp-scripts build output directory.
     */
    public function register_blocks()
    {
        if (! function_exists('register_block_type')) return;

        // Register blocks from block.json (wp-scripts build output)
        $blocks_dir = BUILDFORUSER_MODALS_DIR . 'assets/build/blocks/';

        if (is_dir($blocks_dir . 'popup-content')) {
            register_block_type($blocks_dir . 'popup-content');
        }

        if (is_dir($blocks_dir . 'popup-button')) {
            register_block_type($blocks_dir . 'popup-button');
        }
    }

    /**
     * Register the "BuildForUser Blocks" block category if it doesn't already exist.
     *
     * @param  array[] $categories Existing block categories.
     * @return array[] Modified categories with "BuildForUser Blocks" prepended.
     */
    public function register_block_category($categories)
    {
        foreach ($categories as $cat) {
            if ($cat['slug'] === 'blanc-blocks') {
                return $categories;
            }
        }
        array_unshift($categories, [
            'slug'  => 'blanc-blocks',
            'title' => 'BuildForUser Blocks',
            'icon'  => 'editor-expand',
        ]);
        return $categories;
    }

    /**
     * Register REST API routes used by the block editor sidebar.
     *
     * Routes:
     * - GET /buildforuser-modals/v1/post-types — Public post types for display rule targeting.
     * - GET /buildforuser-modals/v1/modals     — Published modals for the popup-button selector.
     */
    public function register_rest_fields()
    {
        $namespaces = ['buildforuser-modals/v1', 'blanc-modals/v1'];
        foreach ($namespaces as $ns) {
            // Expose public post types for the sidebar display rules
            register_rest_route($ns, '/post-types', [
                'methods'             => 'GET',
                'callback'            => function () {
                    $types  = get_post_types(['public' => true], 'objects');
                    $result = [];
                    foreach ($types as $pt) {
                        if ($pt->name === 'blanc_modal') continue;
                        $result[] = ['value' => $pt->name, 'label' => $pt->label];
                    }
                    return rest_ensure_response($result);
                },
                'permission_callback' => function () {
                    return current_user_can('edit_posts');
                },
            ]);

            // Expose published modals for popup-button block
            register_rest_route($ns, '/modals', [
                'methods'             => 'GET',
                'callback'            => function () {
                    $modals = get_posts([
                        'post_type'      => 'blanc_modal',
                        'post_status'    => 'publish',
                        'posts_per_page' => -1,
                    ]);
                    $result = [];
                    foreach ($modals as $m) {
                        $result[] = ['value' => (string) $m->ID, 'label' => $m->post_title];
                    }
                    return rest_ensure_response($result);
                },
                'permission_callback' => function () {
                    return current_user_can('edit_posts');
                },
            ]);
        }
    }
}
