/**
 * Popup Button block editor component.
 *
 * Fetches published modals via the REST API and provides a SelectControl
 * to pick which modal the button should open. The actual frontend HTML is
 * rendered server-side via render.php.
 *
 * @package blanc-modals
 */
import { __ } from "@wordpress/i18n"
import { useBlockProps, InspectorControls } from "@wordpress/block-editor"
import { PanelBody, SelectControl, TextControl } from "@wordpress/components"
import { useState, useEffect } from "@wordpress/element"
import apiFetch from "@wordpress/api-fetch"

import "./editor.scss"

/**
 * Edit component for the Popup Button block.
 *
 * @param {Object}   props               Block edit props.
 * @param {Object}   props.attributes     Block attributes (modalId, text, uniqueId).
 * @param {Function} props.setAttributes  Setter for block attributes.
 * @param {string}   props.clientId       Unique block client ID.
 * @returns {JSX.Element}
 */
export default function Edit({ attributes, setAttributes, clientId }) {
	const blockProps = useBlockProps({ className: "blanc-popup-button" })
	const [modals, setModals] = useState([])

	// Generate uniqueId on first render.
	useEffect(() => {
		if (!attributes.uniqueId) {
			setAttributes({
				uniqueId: `blanc-btn-${clientId.substring(0, 8)}`,
			})
		}
	}, [])

	useEffect(() => {
		apiFetch({ path: "/blanc-modals/v1/modals" }).then((data) => {
			setModals(data || [])
		})
	}, [])

	const modalOptions = [
		{ label: __("— Select Modal —", "blanc-modals"), value: "" },
		...modals.map((m) => ({ label: m.label, value: m.value })),
	]

	return (
		<div {...blockProps}>
			<InspectorControls>
				<PanelBody
					title={__("Button Settings", "blanc-modals")}
					initialOpen={true}
				>
					<SelectControl
						label={__("Select Modal", "blanc-modals")}
						value={attributes.modalId}
						options={modalOptions}
						onChange={(val) => setAttributes({ modalId: val })}
					/>
					<TextControl
						label={__("Button Text", "blanc-modals")}
						value={attributes.text}
						onChange={(val) => setAttributes({ text: val })}
					/>
				</PanelBody>
			</InspectorControls>
			<button
				className="blancModal-trigger wp-element-button"
				onClick={(e) => e.preventDefault()}
			>
				{attributes.text || __("Open Modal", "blanc-modals")}
				{!attributes.modalId && (
					<span
						style={{
							marginLeft: "8px",
							opacity: 0.6,
							fontSize: "12px",
						}}
					>
						{__("(no modal selected)", "blanc-modals")}
					</span>
				)}
			</button>
		</div>
	)
}
