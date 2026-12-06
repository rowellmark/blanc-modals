<?php
/**
 * Modal display-rule helper for the Blanc Modals plugin.
 *
 * Determines which published modals should appear on the current page
 * based on their display rule meta (all, front, post_type, specific) and exclusions.
 *
 * @package Blanc\Modals
 */

namespace BuildForUser\Modals\Helpers;

if (! defined('ABSPATH')) exit;

/**
 * Static helper for resolving modal display rules against the current request.
 */
class ModalHelper
{
    /** @var int[] Explicitly registered modal IDs (e.g. via shortcodes). */
    private static $forced_modal_ids = [];

    /**
     * Explicitly force a modal to render on the current page (e.g. from a shortcode).
     *
     * @param int $modal_id The modal post ID.
     */
    public static function force_modal_display($modal_id)
    {
        $id = (int) $modal_id;
        if ($id > 0 && ! in_array($id, self::$forced_modal_ids, true)) {
            self::$forced_modal_ids[] = $id;
        }
    }

    /**
     * Get all published modals that match the current page's display rules.
     *
     * @return \WP_Post[] Array of modal post objects to render.
     */
    public static function get_modals_for_current_page()
    {
        $all_modals = get_posts([
            'post_type'      => 'blanc_modal',
            'post_status'    => 'publish',
            'posts_per_page' => -1,
            'orderby'        => 'menu_order',
            'order'          => 'ASC',
        ]);

        if (empty($all_modals)) return [];

        $current_id   = get_queried_object_id();
        $current_type = get_post_type();

        $matched = [];
        $matched_ids = [];

        foreach ($all_modals as $modal) {
            if (self::should_display($modal->ID, $current_id, $current_type)) {
                $matched[] = $modal;
                $matched_ids[] = $modal->ID;
            }
        }

        // Add any forced modals (e.g. placed via shortcode) if not already matched
        if (! empty(self::$forced_modal_ids)) {
            foreach ($all_modals as $modal) {
                if (in_array($modal->ID, self::$forced_modal_ids, true) && ! in_array($modal->ID, $matched_ids, true)) {
                    $matched[] = $modal;
                    $matched_ids[] = $modal->ID;
                }
            }
        }

        return $matched;
    }

    /**
     * Determine whether a single modal should display on the current page.
     *
     * @param int    $modal_id     The modal post ID.
     * @param int    $current_id   The queried object ID.
     * @param string $current_type The current post type slug.
     * @return bool
     */
    private static function should_display($modal_id, $current_id, $current_type)
    {
        // Allow administrators/editors to quick-preview any modal via ?preview_modal=ID
        if (
            isset($_GET['preview_modal'])
            && (int) $_GET['preview_modal'] === (int) $modal_id
            && current_user_can('edit_posts')
        ) {
            return true;
        }

        // Check forced display list (e.g. shortcodes)
        if (in_array((int) $modal_id, self::$forced_modal_ids, true)) {
            return true;
        }

        // Exclusions check
        $exclude_ids = self::parse_id_list(get_post_meta($modal_id, '_blanc_modal_exclude_ids', true));
        if (in_array($current_id, $exclude_ids, true)) return false;

        // User authentication targeting check
        $user_target = get_post_meta($modal_id, '_blanc_modal_user_targeting', true) ?: 'all';
        if ($user_target === 'logged_in' && ! is_user_logged_in()) {
            return false;
        }
        if ($user_target === 'logged_out' && is_user_logged_in()) {
            return false;
        }

        // Device targeting check
        $device_target = get_post_meta($modal_id, '_blanc_modal_device_targeting', true) ?: 'all';
        if (function_exists('wp_is_mobile')) {
            if ($device_target === 'mobile' && ! wp_is_mobile()) {
                return false;
            }
            if ($device_target === 'desktop' && wp_is_mobile()) {
                return false;
            }
        }

        // Display rules check
        $display_on = get_post_meta($modal_id, '_blanc_modal_display_on', true) ?: 'all';

        switch ($display_on) {
            case 'all':
                return true;

            case 'front':
                return is_front_page();

            case 'post_type':
                $raw = get_post_meta($modal_id, '_blanc_modal_post_types', true);
                if (empty($raw)) return false;
                $allowed_types = array_filter(array_map('trim', explode(',', $raw)));
                return in_array($current_type, $allowed_types, true);

            case 'specific':
                $specific_ids = self::parse_id_list(get_post_meta($modal_id, '_blanc_modal_specific_ids', true));
                return in_array($current_id, $specific_ids, true);
        }

        return false;
    }

    /**
     * Parse a comma-separated string of IDs into an array of integers.
     *
     * @param  string $value Comma-separated ID string.
     * @return int[]
     */
    private static function parse_id_list($value)
    {
        if (empty($value)) return [];
        return array_filter(array_map('intval', array_map('trim', explode(',', $value))));
    }

}
