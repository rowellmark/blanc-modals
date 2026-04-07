<?php
/**
 * Custom Post Type registration for Blanc Modals.
 *
 * Registers the `blanc_modal` CPT, its 11 post meta fields (exposed to REST),
 * and custom admin list-table columns for type, display rules, and template.
 *
 * @package Blanc\Modals
 */

namespace Blanc\Modals\PostType;

if (! defined('ABSPATH')) exit;

/**
 * Manages the blanc_modal custom post type lifecycle.
 */
class ModalPostType
{
    /** @var string The registered post type slug. */
    const POST_TYPE = 'blanc_modal';

    public function __construct()
    {
        add_action('init', [$this, 'register']);
        add_action('init', [$this, 'register_meta']);
        add_filter('manage_' . self::POST_TYPE . '_posts_columns', [$this, 'admin_columns']);
        add_action('manage_' . self::POST_TYPE . '_posts_custom_column', [$this, 'admin_column_content'], 10, 2);
    }

    /**
     * Register the blanc_modal custom post type.
     */
    public function register()
    {
        register_post_type(self::POST_TYPE, [
            'labels' => [
                'name'               => 'Modals',
                'singular_name'      => 'Modal',
                'add_new'            => 'Add New Modal',
                'add_new_item'       => 'Add New Modal',
                'edit_item'          => 'Edit Modal',
                'new_item'           => 'New Modal',
                'view_item'          => 'View Modal',
                'search_items'       => 'Search Modals',
                'not_found'          => 'No modals found',
                'not_found_in_trash' => 'No modals found in trash',
                'menu_name'          => 'Blanc Modals',
            ],
            'public'             => false,
            'show_ui'            => true,
            'show_in_menu'       => true,
            'menu_icon'          => 'dashicons-editor-expand',
            'menu_position'      => 58,
            'supports'           => ['title', 'editor', 'custom-fields'],
            'has_archive'        => false,
            'exclude_from_search'=> true,
            'publicly_queryable' => false,
            'show_in_rest'       => true,
            'template'           => [
                ['blanc-modals/popup-content', []],
            ],
        ]);
    }

    /**
     * Register post meta fields for the modal CPT.
     *
     * All fields are single values with `show_in_rest = true` so they
     * are accessible in the Gutenberg editor sidebar.
     */
    public function register_meta()
    {
        $meta_fields = [
            '_blanc_modal_type'        => ['type' => 'string',  'default' => 'page_load'],
            '_blanc_modal_delay'       => ['type' => 'integer', 'default' => 0],
            '_blanc_modal_scroll'      => ['type' => 'integer', 'default' => 50],
            '_blanc_modal_frequency'   => ['type' => 'string',  'default' => 'always'],
            '_blanc_modal_position'    => ['type' => 'string',  'default' => 'bottom-right'],
            '_blanc_modal_display_on'  => ['type' => 'string',  'default' => 'all'],
            '_blanc_modal_post_types'  => ['type' => 'string',  'default' => ''],
            '_blanc_modal_specific_ids'=> ['type' => 'string',  'default' => ''],
            '_blanc_modal_exclude_ids' => ['type' => 'string',  'default' => ''],
            '_blanc_modal_template'    => ['type' => 'string',  'default' => 'default'],
            '_blanc_modal_max_width'   => ['type' => 'integer', 'default' => 600],
        ];

        foreach ($meta_fields as $key => $args) {
            register_post_meta(self::POST_TYPE, $key, [
                'show_in_rest'  => true,
                'single'        => true,
                'type'          => $args['type'],
                'default'       => $args['default'],
                'auth_callback' => function () {
                    return current_user_can('edit_posts');
                },
            ]);
        }
    }

    /**
     * Get available modal templates. Filterable via 'blanc_modal_templates'.
     *
     * @return array<string, string> Slug => label pairs.
     */
    public static function get_available_templates()
    {
        return apply_filters('blanc_modal_templates', [
            'default'    => 'Default',
            'minimal'    => 'Minimal',
            'banner'     => 'Banner',
            'slide-in'   => 'Slide In',
            'fullscreen' => 'Fullscreen',
        ]);
    }

    /**
     * Add custom columns to the modal admin list table.
     *
     * @param  array $columns Existing columns.
     * @return array Modified columns.
     */
    public function admin_columns($columns)
    {
        $new = [];
        foreach ($columns as $key => $val) {
            $new[$key] = $val;
            if ($key === 'title') {
                $new['modal_type']     = 'Type';
                $new['modal_display']  = 'Display On';
                $new['modal_template'] = 'Template';
            }
        }
        return $new;
    }

    /**
     * Render content for custom admin list-table columns.
     *
     * @param string $column  Column slug.
     * @param int    $post_id Current post ID.
     */
    public function admin_column_content($column, $post_id)
    {
        $types = [
            'page_load'   => 'On Page Load',
            'scroll'      => 'On Scroll',
            'exit_intent' => 'On Exit',
            'floating'    => 'Floating Popup',
        ];

        switch ($column) {
            case 'modal_type':
                $type = get_post_meta($post_id, '_blanc_modal_type', true) ?: 'page_load';
                echo esc_html($types[$type] ?? $type);
                break;
            case 'modal_display':
                $display = get_post_meta($post_id, '_blanc_modal_display_on', true) ?: 'all';
                echo esc_html(ucfirst(str_replace('_', ' ', $display)));
                break;
            case 'modal_template':
                $tpl = get_post_meta($post_id, '_blanc_modal_template', true) ?: 'default';
                echo esc_html(ucfirst($tpl));
                break;
        }
    }
}

new ModalPostType();