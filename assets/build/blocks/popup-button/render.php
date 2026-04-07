<?php
/**
 * Popup Button block server-side render.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Inner block content.
 * @var WP_Block $block      Block instance.
 */

$modal_id = esc_attr( $attributes['modalId'] ?? '' );
$text     = esc_html( $attributes['text'] ?? 'Open Modal' );

if ( ! $modal_id ) {
    return;
}
?>
<button <?php echo get_block_wrapper_attributes( [ 'class' => 'blancModal-trigger wp-element-button' ] ); ?> data-blanc-modal-open="blanc-modal-<?php echo $modal_id; ?>">
    <?php echo $text; ?>
</button>
