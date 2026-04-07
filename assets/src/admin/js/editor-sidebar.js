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

    const modalType = meta._blanc_modal_type || 'page_load';
    const delay     = meta._blanc_modal_delay || 0;
    const scroll    = meta._blanc_modal_scroll || 50;
    const frequency = meta._blanc_modal_frequency || 'always';
    const position  = meta._blanc_modal_position || 'bottom-right';

    return wp.element.createElement(
        PluginDocumentSettingPanel,
        {
            name: 'blanc-modal-settings',
            title: __('Modal Settings', 'blanc-modals'),
            icon: 'editor-expand',
        },
        wp.element.createElement(SelectControl, {
            label: __('Modal Type', 'blanc-modals'),
            value: modalType,
            options: [
                { label: 'On Page Load Popup', value: 'page_load' },
                { label: 'On Scroll Popup', value: 'scroll' },
                { label: 'On Exit Popup', value: 'exit_intent' },
                { label: 'Floating Popup', value: 'floating' },
            ],
            onChange: (val) => updateMeta('_blanc_modal_type', val),
        }),

        // Delay — for page_load
        modalType === 'page_load' && wp.element.createElement(RangeControl, {
            label: __('Delay (seconds)', 'blanc-modals'),
            help: __('How long to wait before showing the popup.', 'blanc-modals'),
            value: delay,
            onChange: (val) => updateMeta('_blanc_modal_delay', val),
            min: 0,
            max: 60,
            step: 1,
        }),

        // Scroll percentage — for scroll
        modalType === 'scroll' && wp.element.createElement(RangeControl, {
            label: __('Scroll Percentage', 'blanc-modals'),
            help: __('How far down the page (%) before triggering.', 'blanc-modals'),
            value: scroll,
            onChange: (val) => updateMeta('_blanc_modal_scroll', val),
            min: 5,
            max: 100,
            step: 5,
        }),

        // Position — for floating
        modalType === 'floating' && wp.element.createElement(SelectControl, {
            label: __('Position', 'blanc-modals'),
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
            label: __('Show Frequency', 'blanc-modals'),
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
 * specific post types, or specific post/page IDs — with exclude support.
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
        apiFetch({ path: '/blanc-modals/v1/post-types' }).then(setPostTypes);
    }, []);

    const updateMeta = (key, value) => {
        editPost({ meta: { ...meta, [key]: value } });
    };

    const displayOn     = meta._blanc_modal_display_on || 'all';
    const selectedTypes = (meta._blanc_modal_post_types || '').split(',').filter(Boolean);
    const specificIds   = meta._blanc_modal_specific_ids || '';
    const excludeIds    = meta._blanc_modal_exclude_ids || '';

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
            title: __('Display Rules', 'blanc-modals'),
            icon: 'visibility',
        },
        wp.element.createElement(SelectControl, {
            label: __('Show On', 'blanc-modals'),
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
            label: __('Post/Page IDs', 'blanc-modals'),
            help: __('Comma-separated IDs', 'blanc-modals'),
            value: specificIds,
            onChange: (val) => updateMeta('_blanc_modal_specific_ids', val),
        }),

        wp.element.createElement(TextControl, {
            label: __('Exclude IDs', 'blanc-modals'),
            help: __('Comma-separated IDs to exclude', 'blanc-modals'),
            value: excludeIds,
            onChange: (val) => updateMeta('_blanc_modal_exclude_ids', val),
        })
    );
}

/* ── Template Panel ── */
/**
 * Sidebar panel for selecting the visual template and overriding the
 * --blanc-modal-max-width CSS custom property.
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
    const maxWidth = meta._blanc_modal_max_width || 600;

    return wp.element.createElement(
        PluginDocumentSettingPanel,
        {
            name: 'blanc-modal-template',
            title: __('Modal Template', 'blanc-modals'),
            icon: 'layout',
        },
        wp.element.createElement(SelectControl, {
            label: __('Template', 'blanc-modals'),
            value: template,
            options: [
                { label: 'Default', value: 'default' },
                { label: 'Minimal', value: 'minimal' },
                { label: 'Banner', value: 'banner' },
                { label: 'Slide In', value: 'slide-in' },
                { label: 'Fullscreen', value: 'fullscreen' },
            ],
            onChange: (val) => updateMeta('_blanc_modal_template', val),
        }),
        wp.element.createElement(RangeControl, {
            label: __('Max Width (px)', 'blanc-modals'),
            value: maxWidth,
            onChange: (val) => updateMeta('_blanc_modal_max_width', val),
            min: 200,
            max: 1400,
            step: 10,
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
        wp.element.createElement(TemplatePanel)
    ),
    icon: 'editor-expand',
});
