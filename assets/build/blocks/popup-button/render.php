<?php
/**
 * Popup Button block server-side render.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Inner block content.
 * @var WP_Block $block      Block instance.
 */
if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

$modal_id = esc_attr( $attributes['modalId'] ?? '' );
$text      = esc_html( $attributes['text'] ?? 'Open Modal' );
$unique_id = ! empty( $attributes['uniqueId'] ) ? sanitize_html_class( $attributes['uniqueId'] ) : 'blanc-btn-' . wp_unique_id();

if ( ! function_exists( 'blanc_modal_sanitize_css_value' ) ) :
function blanc_modal_sanitize_css_value( $value ) {
    if ( ! is_string( $value ) ) {
        return '';
    }

    $value = trim( wp_strip_all_tags( $value ) );

    return preg_replace( '/[^A-Za-z0-9#(),.%\s\-+\/_\"\']/', '', $value );
}
endif;

if ( ! function_exists( 'blanc_modal_button_get_responsive_value' ) ) :
function blanc_modal_button_get_responsive_value( $responsive_values, $legacy_value, $device ) {
    $device_value = '';
    if ( is_array( $responsive_values ) ) {
        $device_value = $responsive_values[ $device ] ?? '';
    } elseif ( is_object( $responsive_values ) ) {
        $device_value = $responsive_values->$device ?? '';
    }

    if ( '' !== $device_value ) {
        return blanc_modal_sanitize_css_value( $device_value );
    }

    if ( 'desktop' === $device ) {
        return blanc_modal_sanitize_css_value( $legacy_value );
    }

    return '';
}
endif;

if ( ! function_exists( 'blanc_modal_button_build_device_css' ) ) :
function blanc_modal_button_build_device_css( $attributes, $device ) {
    $css = '';

    $fields = [
        [ 'responsiveWidth', 'width', '--blanc-popup-button-width' ],
        [ 'responsiveHeight', 'height', '--blanc-popup-button-height' ],
        [ 'responsiveMaxWidth', 'maxWidth', '--blanc-popup-button-max-width' ],
        [ 'responsiveBorderRadius', 'borderRadius', '--blanc-popup-button-border-radius' ],
        [ 'responsivePadding', 'customPadding', '--blanc-popup-button-padding' ],
        [ 'responsiveMargin', 'customMargin', '--blanc-popup-button-margin' ],
    ];

    foreach ( $fields as $field ) {
        list( $responsive_attr, $legacy_attr, $css_var ) = $field;

        $value = blanc_modal_button_get_responsive_value(
            $attributes[ $responsive_attr ] ?? [],
            $attributes[ $legacy_attr ] ?? '',
            $device
        );

        if ( '' !== $value ) {
            $css .= $css_var . ':' . $value . ';';
        }
    }

    return $css;
}
endif;

$breakpoints = [
    'desktop'         => null,
    'tabletlandscape' => '1200px',
    'tablet'          => '1024px',
    'mobile'          => '767px',
];

$inline_css = '';

foreach ( $breakpoints as $device => $max_width_breakpoint ) {
    $rules = blanc_modal_button_build_device_css( $attributes, $device );

    if ( ! $rules ) {
        continue;
    }

    $selector = '.' . $unique_id;

    if ( null === $max_width_breakpoint ) {
        $inline_css .= $selector . '{' . $rules . '}';
    } else {
        $inline_css .= '@media(max-width:' . $max_width_breakpoint . '){' . $selector . '{' . $rules . '}}';
    }
}

if ( $inline_css ) {
    global $blanc_modal_popup_button_inline_css;

    if ( ! is_array( $blanc_modal_popup_button_inline_css ) ) {
        $blanc_modal_popup_button_inline_css = [];
    }

    $blanc_modal_popup_button_inline_css[] = $inline_css;
}

$button_styles = [];

$background_color = blanc_modal_sanitize_css_value( $attributes['backgroundColor'] ?? '' );
$background_gradient = blanc_modal_sanitize_css_value( $attributes['backgroundGradient'] ?? '' );
if ( '' !== $background_color ) {
    $button_styles[] = '--blanc-popup-button-solid-bg:' . $background_color;
}
if ( '' !== $background_gradient ) {
    $button_styles[] = '--blanc-popup-button-bg:' . $background_gradient;
}

$border_color = blanc_modal_sanitize_css_value( $attributes['borderColor'] ?? '' );
if ( '' !== $border_color ) {
    $button_styles[] = '--blanc-popup-button-border-color:' . $border_color;
}

$hover_background_color = blanc_modal_sanitize_css_value( $attributes['hoverBackgroundColor'] ?? '' );
$hover_background_gradient = blanc_modal_sanitize_css_value( $attributes['hoverBackgroundGradient'] ?? '' );

$text_color = blanc_modal_sanitize_css_value( $attributes['textColor'] ?? '' );
if ( '' !== $text_color ) {
    $button_styles[] = '--blanc-popup-button-color:' . $text_color;
}

if ( '' !== $hover_background_color ) {
    $button_styles[] = '--blanc-popup-button-hover-solid-bg:' . $hover_background_color;
}
if ( '' !== $hover_background_gradient ) {
    $button_styles[] = '--blanc-popup-button-hover-bg:' . $hover_background_gradient;
}

$hover_text_color = blanc_modal_sanitize_css_value( $attributes['hoverTextColor'] ?? '' );
if ( '' !== $hover_text_color ) {
    $button_styles[] = '--blanc-popup-button-hover-color:' . $hover_text_color;
}

$hover_border_color = blanc_modal_sanitize_css_value( $attributes['hoverBorderColor'] ?? '' );
if ( '' !== $hover_border_color ) {
    $button_styles[] = '--blanc-popup-button-hover-border-color:' . $hover_border_color;
}

$border_width = blanc_modal_sanitize_css_value( $attributes['borderWidth'] ?? '' );
if ( '' !== $border_width ) {
    $button_styles[] = '--blanc-popup-button-border-width:' . $border_width;
}

$box_shadow = blanc_modal_sanitize_css_value( $attributes['boxShadow'] ?? '' );
if ( '' !== $box_shadow ) {
    $button_styles[] = '--blanc-popup-button-box-shadow:' . $box_shadow;
}

$hover_box_shadow = blanc_modal_sanitize_css_value( $attributes['hoverBoxShadow'] ?? '' );
if ( '' !== $hover_box_shadow ) {
    $button_styles[] = '--blanc-popup-button-hover-box-shadow:' . $hover_box_shadow;
}

$content_direction = blanc_modal_sanitize_css_value( $attributes['contentDirection'] ?? '' );
if ( '' !== $content_direction ) {
    $button_styles[] = '--blanc-popup-button-content-direction:' . $content_direction;
}

$content_justify = blanc_modal_sanitize_css_value( $attributes['contentJustify'] ?? '' );
if ( '' !== $content_justify ) {
    $button_styles[] = '--blanc-popup-button-content-justify:' . $content_justify;
}

$content_align = blanc_modal_sanitize_css_value( $attributes['contentAlign'] ?? '' );
if ( '' !== $content_align ) {
    $button_styles[] = '--blanc-popup-button-content-align:' . $content_align;
}

$content_gap = blanc_modal_sanitize_css_value( $attributes['contentGap'] ?? '' );
if ( '' !== $content_gap ) {
    $button_styles[] = '--blanc-popup-button-content-gap:' . $content_gap;
}

$wrapper_attributes = get_block_wrapper_attributes(
    [
        'class' => 'blanc-popup-button blancModal-trigger wp-element-button ' . $unique_id,
        'style' => implode( ';', $button_styles ),
    ]
);

$trimmed_content = trim( $content );
$has_inner_wrapper = false !== strpos( $trimmed_content, 'blanc-popup-button__inner' );
$trigger_attributes = $modal_id
	? ' data-blanc-modal-open="blanc-modal-' . $modal_id . '" role="button" tabindex="0"'
    : ' aria-disabled="true"';
?>
<div <?php echo $wrapper_attributes; ?><?php echo $trigger_attributes; ?>>
    <?php
    if ( $trimmed_content ) {
        if ( $has_inner_wrapper ) {
            echo $trimmed_content;
        } else {
            echo '<div class="blanc-popup-button__inner">' . $trimmed_content . '</div>';
        }
    } else {
        echo '<div class="blanc-popup-button__inner"><span class="blanc-popup-button__legacy-text">' . $text . '</span></div>';
    }
    ?>
</div>
