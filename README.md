# Blanc Modals

A WordPress plugin for creating and managing popup modals, exit-intent popups, scroll-triggered popups, and floating forms — all built with the Gutenberg block editor.

## Features

- **4 Modal Types**: Page load, scroll-triggered, exit intent, and floating popups
- **5 Templates**: Default, Minimal, Banner, Slide In, Fullscreen
- **Gutenberg Integration**: Build modal content with any blocks using the Popup Content wrapper
- **Popup Button Block**: Place trigger buttons anywhere in your content
- **Responsive Controls**: Per-device border radius, max width, and max height (desktop, tablet landscape, tablet, mobile)
- **Display Rules**: Target all pages, front page, specific post types, or individual posts/pages — with exclude support
- **Frequency Control**: Show always, once per session, or once per day
- **Gallery Support**: Optional Embla Carousel integration for gallery modals
- **Keyboard Accessible**: Escape to close, arrow keys for gallery navigation, focus management

## Requirements

- WordPress 6.0+
- PHP 7.4+
- Node.js 18+ (for development)

## Installation

1. Copy the `blanc-modals` folder into `wp-content/plugins/`
2. Activate the plugin from **Plugins → Installed Plugins**
3. Navigate to **Blanc Modals** in the admin menu to create your first modal

## Development Setup

```bash
cd wp-content/plugins/blanc-modals
npm install
npm run dev    # Starts Vite + wp-scripts in watch mode
npm run build  # Production build
```

### Build System

The plugin uses a **dual build system**:

| Tool | Purpose | Input | Output |
|------|---------|-------|--------|
| **Vite** | Admin & frontend assets | `assets/src/admin/`, `assets/src/frontend/` | `assets/dist/` |
| **@wordpress/scripts** | Gutenberg blocks | `assets/src/blocks/` | `assets/build/blocks/` |

Both run concurrently during development via the `dev` script.

## Usage

### Creating a Modal

1. Go to **Blanc Modals → Add New Modal**
2. Enter a title (displayed as a heading inside the modal)
3. Build the modal body using the **Popup Content** block and any inner blocks
4. Configure settings in the editor sidebar panels:
   - **Modal Settings** — Type, delay, scroll threshold, position, frequency
   - **Display Rules** — Where the modal appears
   - **Modal Template** — Visual template and max width
5. Publish the modal

### Modal Types

| Type | Trigger | Options |
|------|---------|---------|
| **Page Load** | Fires after page loads | Delay (0–60 seconds) |
| **Scroll** | Fires at scroll percentage | Scroll threshold (5–100%) |
| **Exit Intent** | Fires when cursor leaves viewport top | Optional delay |
| **Floating** | Always visible as a floating element | Position (4 corners) |

### Display Rules

| Rule | Description |
|------|-------------|
| **All Pages** | Show on every page of the site |
| **Front Page Only** | Show only on the homepage |
| **Specific Post Types** | Show on selected post types (post, page, custom) |
| **Specific Pages/Posts** | Show on specific post/page IDs (comma-separated) |
| **Exclude IDs** | Always available — exclude specific post/page IDs |

### Trigger Buttons

Use the **Popup Button** block to place modal trigger buttons anywhere:

1. Add a **Popup Button** block to any post or page
2. Select which modal to open from the dropdown
3. Customize the button text

Or use the `data-blanc-modal-open` attribute on any HTML element:

```html
<button data-blanc-modal-open="blanc-modal-123">Open Modal</button>
```

### Templates

| Template | Description |
|----------|-------------|
| `default` | Centered modal with overlay |
| `minimal` | Clean, minimal styling |
| `banner` | Full-width banner style |
| `slide-in` | Slides in from the side |
| `fullscreen` | Covers the entire viewport |

Templates are filterable:

```php
add_filter( 'blanc_modal_templates', function ( $templates ) {
    $templates['custom'] = 'My Custom Template';
    return $templates;
});
```

## File Structure

```
blanc-modals/
├── index.php                          # Plugin entry point, constants, file loader
├── FileLoader.php                     # Simple file autoloader
├── package.json                       # NPM scripts & dependencies
├── vite.config.js                     # Vite config for admin/frontend builds
├── app/
│   ├── App.php                        # Block registration, REST routes, block category
│   ├── Controllers/
│   │   ├── AdminController.php        # Editor asset enqueue
│   │   └── FrontendController.php     # Frontend assets, modal rendering in wp_footer
│   ├── Helpers/
│   │   └── helpers.php                # ModalHelper — display rule matching
│   └── post-type/
│       └── post-type.php              # CPT registration, meta fields, admin columns
└── assets/
    ├── src/
    │   ├── admin/
    │   │   ├── js/editor-sidebar.js   # Gutenberg sidebar panels (Settings, Display, Template)
    │   │   └── scss/editor-sidebar.scss
    │   ├── frontend/
    │   │   ├── js/modal.js            # BlancModal class — triggers, open/close, gallery
    │   │   └── scss/modal.scss
    │   └── blocks/
    │       ├── popup-content/         # Popup Content block (InnerBlocks wrapper)
    │       │   ├── block.json         # Block metadata & responsive attributes
    │       │   ├── index.js           # Block registration + collection
    │       │   ├── edit.js            # Editor UI with device selector
    │       │   ├── save.js            # Saves InnerBlocks.Content
    │       │   ├── common.js          # Responsive CSS builder (shared edit/render)
    │       │   ├── render.php         # Server-side render with wp_add_inline_style
    │       │   ├── view.js            # Frontend view script (placeholder)
    │       │   ├── editor.scss        # Editor-only styles
    │       │   └── style.scss         # Shared front/editor styles
    │       └── popup-button/          # Popup Button block (dynamic render)
    │           ├── block.json         # Block metadata
    │           ├── index.js           # Block registration
    │           ├── edit.js            # Editor UI with modal selector
    │           ├── save.js            # Returns null (server-rendered)
    │           ├── render.php         # Outputs <button> with data attribute
    │           ├── view.js            # Frontend view script (placeholder)
    │           ├── editor.scss        # Editor-only styles
    │           └── style.scss         # Shared front/editor styles
    ├── build/blocks/                  # wp-scripts output (gitignored)
    └── dist/                          # Vite output (gitignored)
```

## REST API

Both endpoints require the `edit_posts` capability.

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/wp-json/blanc-modals/v1/post-types` | GET | Public post types (excludes `blanc_modal`) |
| `/wp-json/blanc-modals/v1/modals` | GET | Published modals (ID + title) |

## Post Meta Fields

All meta fields are registered on the `blanc_modal` post type with `show_in_rest = true`.

| Meta Key | Type | Default | Description |
|----------|------|---------|-------------|
| `_blanc_modal_type` | string | `page_load` | Trigger type |
| `_blanc_modal_delay` | integer | `0` | Delay in seconds (page_load) |
| `_blanc_modal_scroll` | integer | `50` | Scroll percentage threshold |
| `_blanc_modal_frequency` | string | `always` | `always`, `once`, or `daily` |
| `_blanc_modal_position` | string | `bottom-right` | Floating popup corner |
| `_blanc_modal_display_on` | string | `all` | Display rule type |
| `_blanc_modal_post_types` | string | `''` | Comma-separated post types |
| `_blanc_modal_specific_ids` | string | `''` | Comma-separated post/page IDs |
| `_blanc_modal_exclude_ids` | string | `''` | Comma-separated exclude IDs |
| `_blanc_modal_template` | string | `default` | Template slug |
| `_blanc_modal_max_width` | integer | `600` | Max width in pixels |

## CSS Reference

### BEM Classes

| Class | Description |
|-------|-------------|
| `.blancModal` | Modal root element |
| `.blancModal--page_load` | Page load type modifier |
| `.blancModal--scroll` | Scroll type modifier |
| `.blancModal--exit_intent` | Exit intent type modifier |
| `.blancModal--floating` | Floating type modifier |
| `.blancModal--tpl-{name}` | Template modifier (e.g. `--tpl-default`) |
| `.blancModal--{position}` | Position modifier (e.g. `--bottom-right`) |
| `.blancModal--fullscreen` | Fullscreen template modifier |
| `.blancModal__content` | Content wrapper |
| `.blancModal__close` | Close button |
| `.blancModal__title` | Modal title (h2) |
| `.blancModal__body` | Inner content body |
| `.blancModal__inner` | Popup Content block wrapper |

### State Classes

| Class | Description |
|-------|-------------|
| `.is-open` | Modal is visible |
| `.fade-in` | Applied during open animation |
| `.fade-out` | Applied during close animation |
| `.is-removing` | Applied during close transition |
| `.is-loading` | Preloader active |
| `.is-align-top` | Top-aligned modal |

### CSS Custom Properties

| Property | Usage |
|----------|-------|
| `--blanc-modal-max-width` | Inline max-width on modal root |

### Data Attributes

| Attribute | Element | Description |
|-----------|---------|-------------|
| `data-blanc-modal` | Modal root | Modal identifier |
| `data-blanc-modal-open` | Trigger element | Opens the named modal |
| `data-blanc-modal-close` | Close button | Closes the parent modal |
| `data-blanc-modal-gallery` | Trigger element | Gallery group identifier |

## JavaScript API

The `BlancModal` class is exposed on `window.BlancModal`. An auto-initialized instance is available at `window.blancModal`.

```js
// Use the auto-initialized instance
window.blancModal.open('blanc-modal-123');
window.blancModal.close(modalElement);

// Or create a custom instance
const modal = new BlancModal({
    closeOnBgClick: true,
    enableEscapeKey: true,
    fadeDuration: 200,
    callbacks: {
        afterOpen: ({ id, modal }) => console.log('Opened', id),
        afterClose: ({ id }) => console.log('Closed', id),
    },
});
```

### Constructor Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `closeOnBgClick` | boolean | `true` | Close on overlay click |
| `closeOnContentClick` | boolean | `false` | Close on content click |
| `enableEscapeKey` | boolean | `true` | Close on Escape key |
| `fixedContentPos` | boolean | `false` | Don't lock body scroll |
| `alignTop` | boolean | `false` | Align modal to top |
| `focus` | string\|null | `null` | Selector to focus on open |
| `removalDelay` | number | `0` | Delay before removing (ms) |
| `fadeDuration` | number | `200` | Fade animation duration (ms) |
| `gallery.enabled` | boolean | `false` | Enable gallery navigation |
| `gallery.useEmbla` | boolean | `false` | Use Embla Carousel |
| `callbacks.*` | function | `null` | Lifecycle callbacks |

### Callbacks

| Name | Payload | Fires |
|------|---------|-------|
| `beforeOpen` | `{ id, modal, trigger? }` | Before modal opens |
| `afterOpen` | `{ id, modal, trigger? }` | After modal opens |
| `beforeClose` | `{ id, modal, trigger? }` | Before modal closes |
| `afterClose` | `{ id, modal, trigger? }` | After modal closes |
| `change` | `{ from, to, modal, direction? }` | Gallery modal change |

### Preventing Auto-Initialization

```js
window.BlancModalAutoInit = false; // Must be set before DOMContentLoaded
```

### Custom Options for Auto-Init

```js
window.BlancModalOptions = {
    fadeDuration: 300,
    callbacks: { afterOpen: (p) => console.log(p) }
};
```

## Responsive Breakpoints

The Popup Content block uses these breakpoints for responsive styling:

| Key | Max Width | Description |
|-----|-----------|-------------|
| `desktop` | — (base) | No media query |
| `tabletlandscape` | 1200px | Tablet landscape |
| `tablet` | 1024px | Tablet portrait |
| `mobile` | 767px | Mobile |

## License

See [license.txt](../../license.txt).
