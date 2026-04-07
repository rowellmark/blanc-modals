<?php
/**
 * Frontend controller for the Blanc Modals plugin.
 *
 * Enqueues public-facing CSS/JS and renders matched modals in wp_footer,
 * including the BlancModalConfigs JSON payload for the auto-trigger system.
 *
 * @package Blanc\Modals
 */

namespace Blanc\Modals\Controllers;

use Blanc\Modals\Helpers\ModalHelper;

if (! defined('ABSPATH')) exit;

/**
 * Handles frontend asset loading and modal HTML output.
 */
class FrontendController
{
    public function __construct()
    {
        add_action('wp_enqueue_scripts', [$this, 'enqueue_assets']);
        add_action('wp_footer', [$this, 'render_modals']);
    }

    /**
     * Enqueue the modal stylesheet and script on every frontend page.
     */
    public function enqueue_assets()
    {
        wp_enqueue_style(
            'blanc-modal',
            BLANC_MODALS_ASSETS . 'dist/frontend/blanc-modal.css',
            [],
            '1.0.0'
        );

        wp_enqueue_script(
            'blanc-modal',
            BLANC_MODALS_ASSETS . 'dist/frontend/modal.js',
            [],
            '1.0.0',
            true
        );
    }

    /**
     * Render all matched modals into the page footer.
     *
     * Outputs modal HTML with BEM classes, template modifiers, and a
     * `window.BlancModalConfigs` JSON array consumed by the BlancModal JS class.
     */
    public function render_modals()
    {
        $modals = ModalHelper::get_modals_for_current_page();

        if (empty($modals)) return;

        $modal_configs = [];

        foreach ($modals as $modal) {
            $id        = $modal->ID;
            $type      = get_post_meta($id, '_blanc_modal_type', true) ?: 'page_load';
            $template  = get_post_meta($id, '_blanc_modal_template', true) ?: 'default';
            $delay     = (int) (get_post_meta($id, '_blanc_modal_delay', true) ?: 0);
            $scroll    = (int) (get_post_meta($id, '_blanc_modal_scroll', true) ?: 50);
            $frequency = get_post_meta($id, '_blanc_modal_frequency', true) ?: 'always';
            $position  = get_post_meta($id, '_blanc_modal_position', true) ?: 'bottom-right';
            $max_width = get_post_meta($id, '_blanc_modal_max_width', true) ?: '600';
            $title     = get_the_title($id);
            $content   = apply_filters('the_content', $modal->post_content);

            $modal_id  = 'blanc-modal-' . $id;

            $config = [
                'id'        => $modal_id,
                'postId'    => $id,
                'type'      => $type,
                'frequency' => $frequency,
            ];

            // Type-specific config
            if ($type === 'page_load') {
                $config['delay'] = $delay;
            } elseif ($type === 'scroll') {
                $config['scroll'] = $scroll;
            } elseif ($type === 'floating') {
                $config['position'] = $position;
            }

            $modal_configs[] = $config;

            $classes = [
                'blancModal',
                'blancModal--' . $type,
                'blancModal--tpl-' . $template,
            ];

            if ($type === 'floating') {
                $classes[] = 'blancModal--' . $position;
            }

            if ($template === 'fullscreen') {
                $classes[] = 'blancModal--fullscreen';
            }

            echo '<div class="' . esc_attr(implode(' ', $classes)) . '" data-blanc-modal="' . esc_attr($modal_id) . '" aria-hidden="true" style="--blanc-modal-max-width:' . esc_attr($max_width) . 'px">';
            echo '<div class="blancModal__content">';
            echo '<button class="blancModal__close" data-blanc-modal-close aria-label="Close">&times;</button>';
            if ($title) {
                echo '<h2 class="blancModal__title">' . esc_html($title) . '</h2>';
            }
            echo '<div class="blancModal__body">';
            echo $content;
            echo '</div>';
            echo '</div>';
            echo '</div>';
        }

        echo '<script>';
        echo 'window.BlancModalConfigs = ' . wp_json_encode($modal_configs) . ';';
        echo '</script>';
    }
}

new FrontendController();