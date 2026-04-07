<?php
/**
 * Popup Content block server-side render.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Inner block content.
 * @var WP_Block $block      Block instance.
 */

$unique_id     = ! empty( $attributes['uniqueId'] ) ? sanitize_html_class( $attributes['uniqueId'] ) : 'blanc-popup-' . wp_unique_id();
$border_radius = $attributes['borderRadius'] ?? [];
$max_width     = $attributes['maxWidth'] ?? [];
$max_height    = $attributes['maxHeight'] ?? [];

// Breakpoints: desktop = base (no query), tabletlandscape ≤ 1200px, tablet ≤ 1024px, mobile ≤ 767px.
$breakpoints = [
	'desktop'         => null,
	'tabletlandscape' => '1200px',
	'tablet'          => '1024px',
	'mobile'          => '767px',
];

/**
 * Build CSS declarations for a given device.
 */
if ( ! function_exists( 'blanc_modal_build_device_css' ) ) :
function blanc_modal_build_device_css( $border_radius, $max_width, $max_height, $device ) {
	$css = '';

	$br = $border_radius[ $device ] ?? '';
	if ( '' !== $br ) {
		$css .= 'border-radius:' . absint( $br ) . 'px;';
	}

	$mw = $max_width[ $device ] ?? '';
	if ( '' !== $mw ) {
		$val = absint( $mw );
		$css .= $val ? 'max-width:' . $val . 'px;' : 'max-width:none;';
	}

	$mh = $max_height[ $device ] ?? '';
	if ( '' !== $mh ) {
		$val = absint( $mh );
		if ( $val ) {
			$css .= 'max-height:' . $val . 'px;overflow:auto;';
		} else {
			$css .= 'max-height:none;overflow:visible;';
		}
	}

	return $css;
}
endif;

// Build responsive CSS rules and queue them via wp_add_inline_style so they
// survive apply_filters('the_content') which runs wpautop().
$inline_css = '';

foreach ( $breakpoints as $device => $max ) {
	$rules = blanc_modal_build_device_css( $border_radius, $max_width, $max_height, $device );
	if ( ! $rules ) {
		continue;
	}

	$selector = '.' . $unique_id;

	if ( null === $max ) {
		$inline_css .= $selector . '{' . $rules . '}';
	} else {
		$inline_css .= '@media(max-width:' . $max . '){' . $selector . '{' . $rules . '}}';
	}
}

if ( $inline_css ) {
	wp_add_inline_style( 'blanc-modal', $inline_css );
}
?>
<div <?php echo get_block_wrapper_attributes( [ 'class' => 'blancModal__inner blanc-popup-content ' . $unique_id ] ); ?>><?php echo $content; ?></div>
