/**
 * Popup Button block registration.
 *
 * Registers the `blanc-modals/popup-button` block type.
 * This block renders a button that opens a selected modal via data attributes.
 *
 * @package blanc-modals
 */
import { registerBlockType } from "@wordpress/blocks"

import "./style.scss"

import Edit from "./edit"
import save from "./save"
import metadata from "./block.json"

registerBlockType(metadata.name, {
	icon: {
		foreground: "#007cba",
		src: (
			<svg
				width="24"
				height="24"
				viewBox="0 0 24 24"
				fill="none"
				xmlns="http://www.w3.org/2000/svg"
			>
				<rect
					x="3"
					y="7"
					width="18"
					height="10"
					rx="3"
					stroke="currentColor"
					strokeWidth="2"
				/>
				<path
					d="M8 12H16"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
				/>
			</svg>
		),
	},

	edit: Edit,
	save,
})
