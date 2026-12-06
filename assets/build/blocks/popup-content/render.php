<?php
/**
 * Popup Content block server-side render.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Inner block content.
 * @var WP_Block $block      Block instance.
 */
if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

$unique_id     = ! empty( $attributes['uniqueId'] ) ? sanitize_html_class( $attributes['uniqueId'] ) : 'blanc-popup-' . wp_unique_id();
$border_radius = $attributes['borderRadius'] ?? [];
$width         = $attributes['width'] ?? [];
$height        = $attributes['height'] ?? [];
$max_width     = $attributes['maxWidth'] ?? [];
$max_height    = $attributes['maxHeight'] ?? [];
$background    = $attributes['backgroundColor'] ?? '';
$box_shadow    = $attributes['boxShadow'] ?? '';
$border_color  = $attributes['borderColor'] ?? '';
$border_width  = $attributes['borderWidth'] ?? '';
$border_style  = $attributes['borderStyle'] ?? 'solid';

// Breakpoints: desktop = base (no query), tabletlandscape ≤ 1200px, tablet ≤ 1024px, mobile ≤ 767px.
$breakpoints = [
	'desktop'         => null,
	'tabletlandscape' => '1200px',
	'tablet'          => '1024px',
	'mobile'          => '767px',
];

if ( ! function_exists( 'blanc_modal_popup_content_normalize_dimension_value' ) ) :
function blanc_modal_popup_content_normalize_dimension_value( $value, $fallback_unit = 'px' ) {
	if ( ! is_string( $value ) && ! is_numeric( $value ) ) {
		return '';
	}

	$normalized_value = trim( (string) $value );

	if ( '' === $normalized_value ) {
		return '';
	}

	if ( ! preg_match( '/^(-?\d*\.?\d+)([a-z%]+)?$/i', $normalized_value, $matches ) ) {
		return '';
	}

	$allowed_units = [ 'px', '%', 'vw', 'vh' ];
	$parsed_unit   = ! empty( $matches[2] ) ? strtolower( $matches[2] ) : $fallback_unit;

	if ( ! in_array( $parsed_unit, $allowed_units, true ) ) {
		return '';
	}

	return $matches[1] . $parsed_unit;
}
endif;

/**
 * Build CSS declarations for a given device.
 */
if ( ! function_exists( 'blanc_modal_build_device_css' ) ) :
function blanc_modal_build_device_css( $border_radius, $width, $height, $max_width, $max_height, $device ) {
	$css = '';

	$br = $border_radius[ $device ] ?? '';
	if ( '' !== $br ) {
		$css .= 'border-radius:' . absint( $br ) . 'px;';
	}

	$mw = $max_width[ $device ] ?? ( $width[ $device ] ?? '' );
	if ( '' !== $mw ) {
		$val = blanc_modal_popup_content_normalize_dimension_value( $mw );
		if ( '' !== $val ) {
			$css .= 'max-width:' . $val . ' !important;';
		}
	}

	$h = $height[ $device ] ?? '';
	if ( '' !== $h ) {
		$val = blanc_modal_popup_content_normalize_dimension_value( $h );
		if ( '' !== $val ) {
			$css .= 'height:' . $val . ';overflow:auto;';
		}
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

if ( ! function_exists( 'blanc_modal_popup_content_sanitize_css_value' ) ) :
function blanc_modal_popup_content_sanitize_css_value( $value ) {
	if ( ! is_string( $value ) ) {
		return '';
	}

	$value = trim( wp_strip_all_tags( $value ) );

	return preg_replace( '/[^A-Za-z0-9#(),.%\s\-+\/_"\']/', '', $value );
}
endif;

// Build responsive CSS rules and collect them for footer output because this
// block is rendered inside modal content during wp_footer.
$inline_css = '';
$base_css   = '';

if ( '' !== $background ) {
	$sanitized_background = blanc_modal_popup_content_sanitize_css_value( $background );
	if ( '' !== $sanitized_background ) {
		$base_css .= 'background-color:' . $sanitized_background . ';';
	}
}

if ( '' !== $box_shadow ) {
	$sanitized_box_shadow = blanc_modal_popup_content_sanitize_css_value( $box_shadow );
	if ( '' !== $sanitized_box_shadow ) {
		$base_css .= 'box-shadow:' . $sanitized_box_shadow . ';';
	}
}

if ( '' !== $border_color ) {
	$sanitized_border_color = blanc_modal_popup_content_sanitize_css_value( $border_color );
	if ( '' !== $sanitized_border_color ) {
		$base_css .= 'border-color:' . $sanitized_border_color . ';';
	}
}

if ( '' !== $border_width ) {
	$sanitized_border_width = blanc_modal_popup_content_sanitize_css_value( $border_width );
	$sanitized_border_style = blanc_modal_popup_content_sanitize_css_value( $border_style );
	if ( '' !== $sanitized_border_width ) {
		$base_css .= 'border-width:' . $sanitized_border_width . ';';
		$base_css .= 'border-style:' . ( $sanitized_border_style ?: 'solid' ) . ';';
	}
}

if ( $base_css ) {
	$inline_css .= '.' . $unique_id . '{' . $base_css . '}';
	$inline_css .= '.blancModal__content:has(.' . $unique_id . '){' . $base_css . '}';
}

foreach ( $breakpoints as $device => $max ) {
	$rules = blanc_modal_build_device_css( $border_radius, $width, $height, $max_width, $max_height, $device );
	if ( ! $rules ) {
		continue;
	}

	$selector = '.' . $unique_id;
	$shell_selector = '.blancModal__content:has(.' . $unique_id . ')';

	if ( null === $max ) {
		$inline_css .= $selector . '{' . $rules . '}';
		$inline_css .= $shell_selector . '{' . $rules . '}';
	} else {
		$inline_css .= '@media(max-width:' . $max . '){' . $selector . '{' . $rules . '}}';
		$inline_css .= '@media(max-width:' . $max . '){' . $shell_selector . '{' . $rules . '}}';
	}
}

if ( $inline_css ) {
	global $blanc_modal_popup_content_inline_css;

	if ( ! isset( $blanc_modal_popup_content_inline_css ) || ! is_array( $blanc_modal_popup_content_inline_css ) ) {
		$blanc_modal_popup_content_inline_css = [];
	}

	$blanc_modal_popup_content_inline_css[ $unique_id ] = $inline_css;
}
?>
<div <?php echo get_block_wrapper_attributes( [ 'class' => 'blancModal__inner blanc-popup-content ' . $unique_id ] ); ?>><?php echo $content; ?></div>
