<?php
/**
 * Modal display-rule helper for the Blanc Modals plugin.
 *
 * Determines which published modals should appear on the current page
 * based on their display rule meta (all, front, post_type, specific) and exclusions.
 *
 * @package Blanc\Modals
 */

namespace Blanc\Modals\Helpers;

if (! defined('ABSPATH')) exit;

/**
 * Static helper for resolving modal display rules against the current request.
 */
class ModalHelper
{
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

        foreach ($all_modals as $modal) {
            if (self::should_display($modal->ID, $current_id, $current_type)) {
                $matched[] = $modal;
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
        $exclude_ids = self::parse_id_list(get_post_meta($modal_id, '_blanc_modal_exclude_ids', true));
        if (in_array($current_id, $exclude_ids)) return false;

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
                return in_array($current_type, $allowed_types);

            case 'specific':
                $specific_ids = self::parse_id_list(get_post_meta($modal_id, '_blanc_modal_specific_ids', true));
                return in_array($current_id, $specific_ids);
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
