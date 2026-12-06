/**
 * Blanc Modal — Gutenberg Sidebar Settings Panel
 *
 * Renders all modal settings (type, trigger options, display rules, template)
 * in the block editor sidebar using the PluginDocumentSettingPanel API.
 */
import '../scss/editor-sidebar.scss';

const { registerPlugin } = wp.plugins;
const { PluginDocumentSettingPanel } = wp.editPost;
const {
    PanelBody,
    PanelRow,
    SelectControl,
    RangeControl,
    TextControl,
    CheckboxControl,
    __experimentalNumberControl: NumberControl,
} = wp.components;
const { useSelect, useDispatch } = wp.data;
const { useState, useEffect } = wp.element;
const { __ } = wp.i18n;
const apiFetch = wp.apiFetch;

/* ── Modal Settings Panel ── */
/**
 * Sidebar panel for configuring modal trigger type, delay, scroll threshold,
 * floating position, and show frequency.
 *
 * @returns {wp.element.Element}
 */
function ModalSettingsPanel() {
    const { meta } = useSelect((select) => ({
        meta: select('core/editor').getEditedPostAttribute('meta') || {},
    }));

    const { editPost } = useDispatch('core/editor');

    const updateMeta = (key, value) => {
        editPost({ meta: { ...meta, [key]: value } });
    };

    const modalType       = meta._blanc_modal_type || 'page_load';
    const delay           = meta._blanc_modal_delay || 0;
    const scroll          = meta._blanc_modal_scroll || 50;
    const inactivityDelay = meta._blanc_modal_inactivity_delay || 30;
    const frequency       = meta._blanc_modal_frequency || 'always';
    const position        = meta._blanc_modal_position || 'bottom-right';

    return wp.element.createElement(
        PluginDocumentSettingPanel,
        {
            name: 'blanc-modal-settings',
            title: __('Modal Settings', 'buildforuser-modals'),
            icon: 'editor-expand',
        },
        wp.element.createElement(SelectControl, {
            label: __('Modal Type', 'buildforuser-modals'),
            value: modalType,
            options: [
                { label: 'On Page Load Popup', value: 'page_load' },
                { label: 'On Scroll Popup', value: 'scroll' },
                { label: 'On Exit Intent Popup', value: 'exit_intent' },
                { label: 'On Inactivity Popup', value: 'inactivity' },
                { label: 'Floating Popup', value: 'floating' },
                { label: 'On Button Click Popup', value: 'button_click' },
            ],
            onChange: (val) => updateMeta('_blanc_modal_type', val),
        }),

        // Delay — for page_load
        modalType === 'page_load' && wp.element.createElement(RangeControl, {
            label: __('Delay (seconds)', 'buildforuser-modals'),
            help: __('How long to wait before showing the popup.', 'buildforuser-modals'),
            value: delay,
            onChange: (val) => updateMeta('_blanc_modal_delay', val),
            min: 0,
            max: 60,
            step: 1,
        }),

        // Scroll percentage — for scroll
        modalType === 'scroll' && wp.element.createElement(RangeControl, {
            label: __('Scroll Percentage', 'buildforuser-modals'),
            help: __('How far down the page (%) before triggering.', 'buildforuser-modals'),
            value: scroll,
            onChange: (val) => updateMeta('_blanc_modal_scroll', val),
            min: 5,
            max: 100,
            step: 5,
        }),

        // Inactivity delay — for inactivity
        modalType === 'inactivity' && wp.element.createElement(RangeControl, {
            label: __('Inactivity Delay (seconds)', 'buildforuser-modals'),
            help: __('Show modal after visitor is idle (no mouse/scroll/keyboard) for this duration.', 'buildforuser-modals'),
            value: inactivityDelay,
            onChange: (val) => updateMeta('_blanc_modal_inactivity_delay', val),
            min: 5,
            max: 300,
            step: 5,
        }),

        // Position — for floating
        modalType === 'floating' && wp.element.createElement(SelectControl, {
            label: __('Position', 'buildforuser-modals'),
            value: position,
            options: [
                { label: 'Bottom Right', value: 'bottom-right' },
                { label: 'Bottom Left', value: 'bottom-left' },
                { label: 'Top Right', value: 'top-right' },
                { label: 'Top Left', value: 'top-left' },
            ],
            onChange: (val) => updateMeta('_blanc_modal_position', val),
        }),

        wp.element.createElement(SelectControl, {
            label: __('Show Frequency', 'buildforuser-modals'),
            value: frequency,
            options: [
                { label: 'Every page load', value: 'always' },
                { label: 'Once per session', value: 'once' },
                { label: 'Once per day', value: 'daily' },
            ],
            onChange: (val) => updateMeta('_blanc_modal_frequency', val),
        })
    );
}

/* ── Display Rules Panel ── */
/**
 * Sidebar panel for choosing where the modal appears: all pages, front page,
 * specific post types, or specific post/page IDs — with user and device targeting.
 *
 * @returns {wp.element.Element}
 */
function DisplayRulesPanel() {
    const { meta } = useSelect((select) => ({
        meta: select('core/editor').getEditedPostAttribute('meta') || {},
    }));

    const { editPost } = useDispatch('core/editor');
    const [postTypes, setPostTypes] = useState([]);

    useEffect(() => {
        apiFetch({ path: '/blanc-modals/v1/post-types' }).then(setPostTypes).catch(() => {});
    }, []);

    const updateMeta = (key, value) => {
        editPost({ meta: { ...meta, [key]: value } });
    };

    const displayOn      = meta._blanc_modal_display_on || 'all';
    const selectedTypes  = (meta._blanc_modal_post_types || '').split(',').filter(Boolean);
    const specificIds    = meta._blanc_modal_specific_ids || '';
    const excludeIds     = meta._blanc_modal_exclude_ids || '';
    const userTargeting  = meta._blanc_modal_user_targeting || 'all';
    const deviceTargeting= meta._blanc_modal_device_targeting || 'all';

    const togglePostType = (type) => {
        const updated = selectedTypes.includes(type)
            ? selectedTypes.filter((t) => t !== type)
            : [...selectedTypes, type];
        updateMeta('_blanc_modal_post_types', updated.join(','));
    };

    return wp.element.createElement(
        PluginDocumentSettingPanel,
        {
            name: 'blanc-modal-display',
            title: __('Display Rules & Targeting', 'buildforuser-modals'),
            icon: 'visibility',
        },
        wp.element.createElement(SelectControl, {
            label: __('Show On Pages', 'buildforuser-modals'),
            value: displayOn,
            options: [
                { label: 'All Pages', value: 'all' },
                { label: 'Front Page Only', value: 'front' },
                { label: 'Specific Post Types', value: 'post_type' },
                { label: 'Specific Pages/Posts (by ID)', value: 'specific' },
            ],
            onChange: (val) => updateMeta('_blanc_modal_display_on', val),
        }),

        displayOn === 'post_type' && postTypes.map((pt) =>
            wp.element.createElement(CheckboxControl, {
                key: pt.value,
                label: pt.label,
                checked: selectedTypes.includes(pt.value),
                onChange: () => togglePostType(pt.value),
            })
        ),

        displayOn === 'specific' && wp.element.createElement(TextControl, {
            label: __('Post/Page IDs', 'buildforuser-modals'),
            help: __('Comma-separated IDs (e.g. 12, 45, 88)', 'buildforuser-modals'),
            value: specificIds,
            onChange: (val) => updateMeta('_blanc_modal_specific_ids', val),
        }),

        wp.element.createElement(TextControl, {
            label: __('Exclude IDs', 'buildforuser-modals'),
            help: __('Comma-separated IDs to exclude', 'buildforuser-modals'),
            value: excludeIds,
            onChange: (val) => updateMeta('_blanc_modal_exclude_ids', val),
        }),

        wp.element.createElement(SelectControl, {
            label: __('Audience Targeting', 'buildforuser-modals'),
            help: __('Target visitors based on login status.', 'buildforuser-modals'),
            value: userTargeting,
            options: [
                { label: 'All Visitors', value: 'all' },
                { label: 'Logged-In Users Only', value: 'logged_in' },
                { label: 'Logged-Out / Guests Only', value: 'logged_out' },
            ],
            onChange: (val) => updateMeta('_blanc_modal_user_targeting', val),
        }),

        wp.element.createElement(SelectControl, {
            label: __('Device Targeting', 'buildforuser-modals'),
            help: __('Show only on selected device types.', 'buildforuser-modals'),
            value: deviceTargeting,
            options: [
                { label: 'All Devices', value: 'all' },
                { label: 'Desktop / Laptops Only', value: 'desktop' },
                { label: 'Mobile & Tablet Only', value: 'mobile' },
            ],
            onChange: (val) => updateMeta('_blanc_modal_device_targeting', val),
        })
    );
}

/* ── Template Panel ── */
/**
 * Sidebar panel for selecting the visual template.
 *
 * @returns {wp.element.Element}
 */
function TemplatePanel() {
    const { meta } = useSelect((select) => ({
        meta: select('core/editor').getEditedPostAttribute('meta') || {},
    }));

    const { editPost } = useDispatch('core/editor');

    const updateMeta = (key, value) => {
        editPost({ meta: { ...meta, [key]: value } });
    };

    const template = meta._blanc_modal_template || 'default';

    return wp.element.createElement(
        PluginDocumentSettingPanel,
        {
            name: 'blanc-modal-template',
            title: __('Modal Template', 'buildforuser-modals'),
            icon: 'layout',
        },
        wp.element.createElement(SelectControl, {
            label: __('Template', 'buildforuser-modals'),
            value: template,
            options: [
                { label: 'Default (Centered Overlay)', value: 'default' },
                { label: 'Minimal (Clean White)', value: 'minimal' },
                { label: 'Banner (Top/Bottom Bar)', value: 'banner' },
                { label: 'Slide In (Corner drawer)', value: 'slide-in' },
                { label: 'Fullscreen (Full Viewport)', value: 'fullscreen' },
            ],
            onChange: (val) => updateMeta('_blanc_modal_template', val),
        })
    );
}

/* ── Integration & Shortcode Panel ── */
/**
 * Sidebar panel providing ready-to-copy shortcodes and HTML triggers.
 *
 * @returns {wp.element.Element}
 */
function IntegrationPanel() {
    const postId = useSelect((select) => select('core/editor').getCurrentPostId());

    if (!postId) return null;

    const modalShortcode = `[bfu_modal id="${postId}"]`;
    const btnShortcode   = `[bfu_modal_button id="${postId}" text="Open Modal"]`;
    const htmlAttr       = `data-blanc-modal-open="blanc-modal-${postId}"`;
    const directUrl      = `?modal=${postId}`;

    return wp.element.createElement(
        PluginDocumentSettingPanel,
        {
            name: 'blanc-modal-integration',
            title: __('Integration & Shortcode', 'buildforuser-modals'),
            icon: 'shortcode',
        },
        wp.element.createElement('p', { style: { fontSize: '12px', color: '#646970', margin: '0 0 8px' } },
            __('Use these snippets to open this modal from anywhere in content, menus, or external links:', 'buildforuser-modals')
        ),
        wp.element.createElement(TextControl, {
            label: __('Embed Shortcode', 'buildforuser-modals'),
            value: modalShortcode,
            readOnly: true,
            onClick: (e) => e.target.select(),
        }),
        wp.element.createElement(TextControl, {
            label: __('Button Shortcode', 'buildforuser-modals'),
            value: btnShortcode,
            readOnly: true,
            onClick: (e) => e.target.select(),
        }),
        wp.element.createElement(TextControl, {
            label: __('HTML Trigger Attribute', 'buildforuser-modals'),
            help: __('Add to any custom button or link.', 'buildforuser-modals'),
            value: htmlAttr,
            readOnly: true,
            onClick: (e) => e.target.select(),
        }),
        wp.element.createElement(TextControl, {
            label: __('URL Query Trigger', 'buildforuser-modals'),
            help: __('Add to any link to auto-open on page load.', 'buildforuser-modals'),
            value: directUrl,
            readOnly: true,
            onClick: (e) => e.target.select(),
        })
    );
}

/* ── Register All Panels ── */
registerPlugin('blanc-modal-sidebar', {
    render: () => wp.element.createElement(
        wp.element.Fragment,
        null,
        wp.element.createElement(ModalSettingsPanel),
        wp.element.createElement(DisplayRulesPanel),
        wp.element.createElement(TemplatePanel),
        wp.element.createElement(IntegrationPanel)
    ),
    icon: 'editor-expand',
});
