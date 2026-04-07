/**
 * Popup Content block registration.
 *
 * Registers the `blanc-modals/popup-content` block type and
 * the "Blanc Modals" block collection.
 *
 * @package blanc-modals
 */
import { registerBlockType, registerBlockCollection } from "@wordpress/blocks"

import "./style.scss"

import Edit from "./edit"
import save from "./save"
import metadata from "./block.json"

registerBlockCollection("blanc-modals", {
	title: "Blanc Modals",
	icon: "editor-expand",
})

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
				<path
					d="M3 5C3 3.89543 3.89543 3 5 3H19C20.1046 3 21 3.89543 21 5V19C21 20.1046 20.1046 21 19 21H5C3.89543 21 3 20.1046 3 19V5Z"
					stroke="currentColor"
					strokeWidth="2"
				/>
				<path
					d="M6 8H18M6 12H18M6 16H14"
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
