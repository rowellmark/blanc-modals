=== BuildForUser Modals ===
Contributors: rowellblanca
Tags: modal, popup, exit intent, lead capture, gutenberg blocks
Requires at least: 6.0
Tested up to: 6.7
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Create and manage popup modals, exit intent popups, scroll popups, inactivity triggers, and floating forms with template support.

== Description ==

BuildForUser Modals is an ultra-fast, accessible, Gutenberg-native WordPress modal and popup manager.

= Key Features =
* **Trigger Types**: On Page Load (with custom delay), On Scroll (% of page), On Exit Intent (desktop cursor & mobile fast-scroll detection), On Inactivity (idle timer), and Floating Popup.
* **Targeting & Display Rules**: Show on All Pages, Front Page Only, Specific Post Types, or Specific Post/Page IDs — with Exclusion rules.
* **Audience & Device Targeting**: Target Logged-in vs Guests, and Desktop vs Mobile/Tablet devices.
* **URL & Hash Direct Opening**: Trigger any modal directly via link query `?modal=123` or anchor hash `#blanc-modal-123`.
* **Shortcode Support**: Easy integration for Classic Editor, Elementor, and custom themes: `[bfu_modal id="123"]`, `[bfu_modal_button id="123"]`, and `[bfu_modal_link id="123"]`.
* **Gutenberg Blocks**: Includes Popup Content and Popup Button blocks with granular styling controls.
* **Accessibility**: Full ARIA modal attributes (`role="dialog"`, `aria-modal="true"`), keyboard Escape close, and accessible Tab focus trapping & restoring.

== Installation ==

1. Upload the `buildforuser-modals` directory to your `/wp-content/plugins/` directory.
2. Activate the plugin through the 'Plugins' menu in WordPress.
3. Access **BuildForUser Modals** in your WordPress dashboard to start creating popups.

== Changelog ==

= 1.0.0 =
* Initial release with Gutenberg blocks, responsive controls, inactivity triggers, and WordPress.org release packager.
