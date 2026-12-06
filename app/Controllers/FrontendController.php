<?php
/**
 * Frontend controller for the Blanc Modals plugin.
 *
 * Enqueues public-facing CSS/JS and renders matched modals in wp_footer,
 * including the BlancModalConfigs JSON payload for the auto-trigger system.
 *
 * @package Blanc\Modals
 */

namespace BuildForUser\Modals\Controllers;

use BuildForUser\Modals\Helpers\ModalHelper;

if (! defined('ABSPATH')) exit;

/**
 * Handles front-end injection, assets, and responsive custom inline styles.
 */
class FrontendController
{
    public function __construct()
    {
        add_action('wp_enqueue_scripts', [$this, 'enqueue_assets']);
        add_action('wp_footer', [$this, 'render_modals']);

        // Register shortcodes for non-block environments
        add_shortcode('bfu_modal', [$this, 'shortcode_modal']);
        add_shortcode('blanc_modal', [$this, 'shortcode_modal']);
        add_shortcode('bfu_modal_button', [$this, 'shortcode_button']);
        add_shortcode('blanc_modal_button', [$this, 'shortcode_button']);
        add_shortcode('bfu_modal_link', [$this, 'shortcode_link']);
        add_shortcode('blanc_modal_link', [$this, 'shortcode_link']);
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

        $modals = ModalHelper::get_modals_for_current_page();

        if (empty($modals)) {
            return;
        }

        foreach ($modals as $modal) {
            if (class_exists('Kadence_Blocks_Frontend')) {
                $kadence_frontend = \Kadence_Blocks_Frontend::get_instance();

                if (method_exists($kadence_frontend, 'frontend_build_css')) {
                    $kadence_frontend->frontend_build_css($modal);
                }
            }

            $this->enqueue_registered_block_assets($modal->post_content);
        }
    }

    /**
     * Enqueue frontend assets for all registered blocks in the given content.
     *
     * Modal content is rendered in wp_footer, too late for block assets enqueued
     * during render to print in wp_head. Pre-enqueue block assets here instead.
     *
     * @param string $content Serialized block content.
     */
    private function enqueue_registered_block_assets($content)
    {
        if (! is_string($content) || trim($content) === '') {
            return;
        }

        $blocks = parse_blocks($content);

        if (empty($blocks)) {
            return;
        }

        $this->enqueue_registered_block_assets_from_blocks($blocks);
    }

    /**
     * Walk parsed blocks recursively and enqueue their registered frontend assets.
     *
     * @param array $blocks Parsed blocks from parse_blocks().
     */
    private function enqueue_registered_block_assets_from_blocks(array $blocks)
    {
        $registry = \WP_Block_Type_Registry::get_instance();

        foreach ($blocks as $block) {
            $block_name = $block['blockName'] ?? null;

            if (is_string($block_name) && $registry->is_registered($block_name)) {
                $block_type = $registry->get_registered($block_name);

                foreach ($block_type->style_handles as $style_handle) {
                    wp_enqueue_style($style_handle);
                }

                foreach ($block_type->view_style_handles as $style_handle) {
                    wp_enqueue_style($style_handle);
                }

                foreach ($block_type->script_handles as $script_handle) {
                    wp_enqueue_script($script_handle);
                }

                foreach ($block_type->view_script_handles as $script_handle) {
                    wp_enqueue_script($script_handle);
                }

                if (function_exists('wp_enqueue_script_module')) {
                    foreach ($block_type->view_script_module_ids as $module_id) {
                        wp_enqueue_script_module($module_id);
                    }
                }

                if (
                    $block_name === 'core/block'
                    && ! empty($block['attrs']['ref'])
                ) {
                    $reusable_block = get_post((int) $block['attrs']['ref']);

                    if ($reusable_block && ! empty($reusable_block->post_content)) {
                        $this->enqueue_registered_block_assets($reusable_block->post_content);
                    }
                }
            }

            if (! empty($block['innerBlocks']) && is_array($block['innerBlocks'])) {
                $this->enqueue_registered_block_assets_from_blocks($block['innerBlocks']);
            }
        }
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
        global $blanc_modal_popup_content_inline_css;
        global $blanc_modal_popup_button_inline_css;

        // Always print popup-button responsive CSS — it lives on page body, not inside a modal.
        if (! empty($blanc_modal_popup_button_inline_css) && is_array($blanc_modal_popup_button_inline_css)) {
            echo '<style id="blanc-modal-popup-button-inline-css">' . implode('', $blanc_modal_popup_button_inline_css) . '</style>';
        }

        if (empty($modals)) return;

        $queried_object_id  = get_queried_object_id();
        $current_page_title = $queried_object_id ? get_the_title($queried_object_id) : '';
        $modal_configs = [];

        foreach ($modals as $modal) {
            $id        = $modal->ID;
            $slug      = sanitize_title($modal->post_name ?: get_the_title($id));
            $title     = $current_page_title ?: get_the_title($id);
            $type      = get_post_meta($id, '_blanc_modal_type', true) ?: 'page_load';
            $template  = get_post_meta($id, '_blanc_modal_template', true) ?: 'default';
            $delay     = (int) (get_post_meta($id, '_blanc_modal_delay', true) ?: 0);
            $scroll    = (int) (get_post_meta($id, '_blanc_modal_scroll', true) ?: 50);
            $frequency = get_post_meta($id, '_blanc_modal_frequency', true) ?: 'always';
            $position  = get_post_meta($id, '_blanc_modal_position', true) ?: 'bottom-right';
            $content   = apply_filters('the_content', $modal->post_content);

            $modal_id  = 'blanc-modal-' . $id;

            $config = [
                'id'        => $modal_id,
                'postId'    => $id,
                'slug'      => $slug,
                'title'     => $title,
                'type'      => $type,
                'frequency' => $frequency,
            ];

            // Type-specific config
            if ($type === 'page_load') {
                $config['delay'] = $delay;
            } elseif ($type === 'scroll') {
                $config['scroll'] = $scroll;
            } elseif ($type === 'inactivity') {
                $config['inactivityDelay'] = (int) (get_post_meta($id, '_blanc_modal_inactivity_delay', true) ?: 30);
            } elseif ($type === 'floating') {
                $config['position'] = $position;
            }

            // Flag if being previewed by admin
            if (isset($_GET['preview_modal']) && (int) $_GET['preview_modal'] === $id) {
                $config['preview'] = true;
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

            echo '<div class="' . esc_attr(implode(' ', $classes)) . '" data-blanc-modal="' . esc_attr($modal_id) . '" data-blanc-modal-slug="' . esc_attr($slug) . '" data-blanc-modal-title="' . esc_attr($title) . '" role="dialog" aria-modal="true" aria-labelledby="blanc-modal-heading-' . esc_attr($id) . '" aria-hidden="true">';
            echo '<div class="blancModal__content">';
            echo '<button class="blancModal__close" data-blanc-modal-close aria-label="Close modal">&times;</button>';

            echo '<div class="blancModal__body">';
            echo '<h2 id="blanc-modal-heading-' . esc_attr($id) . '" class="screen-reader-text">' . esc_html($modal->post_title) . '</h2>';
            echo $content;
            echo '</div>';
            echo '</div>';
            echo '</div>';
        }

        if (! empty($blanc_modal_popup_content_inline_css) && is_array($blanc_modal_popup_content_inline_css)) {
            echo '<style id="blanc-modal-popup-content-inline-css">' . implode('', $blanc_modal_popup_content_inline_css) . '</style>';
        }

        echo '<script>';
        echo 'window.BlancModalConfigs = ' . wp_json_encode($modal_configs) . ';';
        echo '</script>';

        $this->render_service_select_preselect_script();
    }

    /**
     * Print an inline on-load script that preselects the service select field
     * (#field1499dc7ed6-ee) inside each popup to match that popup's title
     * (data-blanc-modal-title), e.g. "Fire Risk Assessment".
     */
    private function render_service_select_preselect_script()
    {
        ?>
        <script>
        document.addEventListener('DOMContentLoaded', function () {
            var norm = function (value) {
                return String(value || '')
                    .toLowerCase()
                    .trim()
                    .replace(/&/g, ' and ')
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/^-+|-+$/g, '');
            };

            document.querySelectorAll('#field1499dc7ed6-ee').forEach(function (select) {
                var modal = select.closest('[data-blanc-modal-title]');
                var title = modal ? modal.getAttribute('data-blanc-modal-title') : '';
                if (!title) return;

                var titleSlug = norm(title);
                var options = Array.prototype.slice.call(select.options);

                var match = options.find(function (opt) {
                    return norm(opt.value) === titleSlug || norm(opt.textContent) === titleSlug;
                });

                if (!match) {
                    match = options.find(function (opt) {
                        var valueSlug = norm(opt.value);
                        var textSlug = norm(opt.textContent);
                        return (valueSlug && (titleSlug.indexOf(valueSlug) !== -1 || valueSlug.indexOf(titleSlug) !== -1)) ||
                            (textSlug && (titleSlug.indexOf(textSlug) !== -1 || textSlug.indexOf(titleSlug) !== -1));
                    });
                }

                if (match && select.value !== match.value) {
                    select.value = match.value;
                    select.dispatchEvent(new Event('change', { bubbles: true }));
                }
            });
        });
        </script>
        <?php
    }

    /**
     * Shortcode to ensure a modal is rendered in the footer: [bfu_modal id="123"]
     *
     * @param array $atts Shortcode attributes.
     * @return string
     */
    public function shortcode_modal($atts)
    {
        $atts = shortcode_atts(['id' => 0], $atts, 'bfu_modal');
        $id = (int) $atts['id'];
        if ($id > 0) {
            ModalHelper::force_modal_display($id);
        }
        return '';
    }

    /**
     * Shortcode to render a button that triggers a modal: [bfu_modal_button id="123" text="Open Modal" class=""]
     *
     * @param array $atts Shortcode attributes.
     * @return string
     */
    public function shortcode_button($atts)
    {
        $atts = shortcode_atts([
            'id'    => 0,
            'text'  => __('Open Modal', 'buildforuser-modals'),
            'class' => '',
        ], $atts, 'bfu_modal_button');

        $id = (int) $atts['id'];
        if ($id <= 0) return '';

        ModalHelper::force_modal_display($id);

        $classes = 'blancModal-trigger-btn' . (! empty($atts['class']) ? ' ' . esc_attr($atts['class']) : '');

        return sprintf(
            '<button type="button" class="%s" data-blanc-modal-open="%s">%s</button>',
            esc_attr($classes),
            esc_attr('blanc-modal-' . $id),
            esc_html($atts['text'])
        );
    }

    /**
     * Shortcode to render a link that triggers a modal: [bfu_modal_link id="123" text="Click Here" class=""]
     *
     * @param array $atts Shortcode attributes.
     * @return string
     */
    public function shortcode_link($atts)
    {
        $atts = shortcode_atts([
            'id'    => 0,
            'text'  => __('Open Modal', 'buildforuser-modals'),
            'class' => '',
        ], $atts, 'bfu_modal_link');

        $id = (int) $atts['id'];
        if ($id <= 0) return '';

        ModalHelper::force_modal_display($id);

        $classes = 'blancModal-trigger-link' . (! empty($atts['class']) ? ' ' . esc_attr($atts['class']) : '');

        return sprintf(
            '<a href="%s" class="%s" data-blanc-modal-open="%s">%s</a>',
            esc_url('#blanc-modal-' . $id),
            esc_attr($classes),
            esc_attr('blanc-modal-' . $id),
            esc_html($atts['text'])
        );
    }
}

new FrontendController();