<?php
/**
 * Admin controller for the Blanc Modals plugin.
 *
 * Enqueues editor sidebar scripts/styles and admin-only assets
 * specifically for the blanc_modal post type.
 *
 * @package Blanc\Modals
 */

namespace BuildForUser\Modals\Controllers;

if (! defined('ABSPATH')) exit;

/**
 * Handles all admin-side asset enqueue for the modal editor.
 */
class AdminController
{
    public function __construct()
    {
        add_action('enqueue_block_editor_assets', [$this, 'enqueue_editor_assets']);
        add_action('admin_enqueue_scripts', [$this, 'enqueue_admin_assets']);
    }

    /**
     * Enqueue the Gutenberg sidebar panel script and styles on the blanc_modal editor screen.
     */
    public function enqueue_editor_assets()
    {
        $screen = get_current_screen();

        // Sidebar panel — only on blanc_modal editor
        if ($screen && $screen->post_type === 'blanc_modal') {
            wp_enqueue_script(
                'blanc-modal-sidebar',
                BLANC_MODALS_ASSETS . 'dist/admin/editor-sidebar.js',
                ['wp-plugins', 'wp-edit-post', 'wp-components', 'wp-compose', 'wp-data', 'wp-element', 'wp-i18n', 'wp-api-fetch'],
                '1.0.0',
                true
            );

            wp_enqueue_style(
                'blanc-modal-editor',
                BLANC_MODALS_ASSETS . 'dist/admin/editor-sidebar.css',
                ['wp-components'],
                '1.0.0'
            );
        }
    }

    /**
     * Enqueue general admin styles for blanc_modal list/edit screens.
     *
     * @param string $hook Current admin page hook suffix.
     */
    public function enqueue_admin_assets($hook)
    {
        $screen = get_current_screen();
        if (! $screen || $screen->post_type !== 'blanc_modal') return;

        wp_enqueue_style(
            'blanc-modal-admin',
            BLANC_MODALS_ASSETS . 'admin-settings.css',
            [],
            '1.0.0'
        );
    }
}

new AdminController();