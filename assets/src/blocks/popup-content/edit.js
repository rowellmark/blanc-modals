/**
 * Popup Content block editor component.
 *
 * Renders a device-responsive inspector panel with RangeControls for
 * borderRadius, maxWidth, and maxHeight. Syncs with the WordPress editor
 * device preview (Desktop / Tablet / Mobile) and injects a `<style>` tag
 * for live responsive preview.
 *
 * @package blanc-modals
 */
import { __ } from "@wordpress/i18n"
import { useSelect } from "@wordpress/data"
import { store as editorStore } from "@wordpress/editor"

import {
	useBlockProps,
	InnerBlocks,
	InspectorControls,
} from "@wordpress/block-editor"

import {
	PanelBody,
	PanelRow,
	RangeControl,
	ButtonGroup,
	Button,
	Tooltip,
} from "@wordpress/components"

import { useEffect } from "@wordpress/element"
import { desktop, tablet, mobile } from "@wordpress/icons"

import { blockPropsAtts } from "./common"
import "./editor.scss"

/** Available device breakpoints for the inspector device selector. */
const DEVICES = [
	{ key: "desktop", label: "Desktop", icon: desktop },
	{ key: "tabletlandscape", label: "Tablet Landscape", icon: tablet },
	{ key: "tablet", label: "Tablet", icon: tablet },
	{ key: "mobile", label: "Mobile", icon: mobile },
]

/**
 * Map WordPress editor device types to our breakpoint keys.
 */
const WP_DEVICE_MAP = {
	desktop: "desktop",
	tablet: "tablet",
	mobile: "mobile",
}

/**
 * Edit component for the Popup Content block.
 *
 * @param {Object}   props               Block edit props.
 * @param {Object}   props.attributes     Block attributes from block.json.
 * @param {Function} props.setAttributes  Setter for block attributes.
 * @param {string}   props.clientId       Unique block client ID.
 * @returns {JSX.Element}
 */
export default function Edit({ attributes, setAttributes, clientId }) {
	const blockProps = useBlockProps(blockPropsAtts(attributes))
	const styleTag = blockProps.styleTag
	delete blockProps.styleTag

	// Generate uniqueId on first render.
	useEffect(() => {
		if (!attributes.uniqueId) {
			setAttributes({
				uniqueId: `blanc-popup-${clientId.substring(0, 8)}`,
			})
		}
	}, [])

	// Sync with WordPress editor preview device (Desktop / Tablet / Mobile).
	const currentDevice = (
		useSelect((select) => select(editorStore).getDeviceType(), []) ||
		"Desktop"
	).toLowerCase()

	const activeDevice = WP_DEVICE_MAP[currentDevice] || "desktop"

	// Helper to update a responsive attribute for a specific device.
	const updateResponsiveAttr = (attrName, device) => (val) => {
		setAttributes({
			[attrName]: {
				...(attributes[attrName] || {}),
				[device]: val !== undefined ? String(val) : "",
			},
		})
	}

	// Get current numeric value for a responsive attribute on a device.
	const getDeviceValue = (attrObj, device) => {
		const val = attrObj?.[device] ?? ""
		return val !== "" ? parseInt(val, 10) : undefined
	}

	return (
		<>
			{styleTag && <style>{styleTag}</style>}

			<InspectorControls>
				<PanelBody
					title={__("Popup Style", "blanc-modals")}
					initialOpen={true}
				>
					<div className="blanc-device-selector">
						<ButtonGroup>
							{DEVICES.map(({ key, label, icon }) => (
								<Tooltip key={key} text={label}>
									<Button
										icon={icon}
										isPressed={activeDevice === key}
										onClick={() => {
											// Switch WP editor preview device
											const dispatch =
												wp.data.dispatch(editorStore)
											const wpKey =
												key === "tabletlandscape"
													? "Tablet"
													: key.charAt(0).toUpperCase() +
														key.slice(1)
											if (dispatch.setDeviceType) {
												dispatch.setDeviceType(wpKey)
											}
										}}
										className={`blanc-device-selector__btn ${activeDevice === key ? "is-active" : ""}`}
										label={label}
										size="small"
									/>
								</Tooltip>
							))}
						</ButtonGroup>
					</div>

					<PanelRow>
						<RangeControl
							label={__("Border Radius (px)", "blanc-modals")}
							value={getDeviceValue(
								attributes.borderRadius,
								activeDevice
							)}
							onChange={updateResponsiveAttr(
								"borderRadius",
								activeDevice
							)}
							min={0}
							max={50}
							step={1}
							allowReset
							onReset={() =>
								updateResponsiveAttr(
									"borderRadius",
									activeDevice
								)("")
							}
						/>
					</PanelRow>

					<PanelRow>
						<RangeControl
							label={__("Max Width (px)", "blanc-modals")}
							value={getDeviceValue(
								attributes.maxWidth,
								activeDevice
							)}
							onChange={updateResponsiveAttr(
								"maxWidth",
								activeDevice
							)}
							min={0}
							max={1400}
							step={10}
							allowReset
							onReset={() =>
								updateResponsiveAttr(
									"maxWidth",
									activeDevice
								)("")
							}
						/>
					</PanelRow>

					<PanelRow>
						<RangeControl
							label={__("Max Height (px)", "blanc-modals")}
							help={__(
								"0 = no limit. Content scrolls if it exceeds this height.",
								"blanc-modals"
							)}
							value={getDeviceValue(
								attributes.maxHeight,
								activeDevice
							)}
							onChange={updateResponsiveAttr(
								"maxHeight",
								activeDevice
							)}
							min={0}
							max={1000}
							step={10}
							allowReset
							onReset={() =>
								updateResponsiveAttr(
									"maxHeight",
									activeDevice
								)("")
							}
						/>
					</PanelRow>
				</PanelBody>
			</InspectorControls>

			<div {...blockProps}>
				<div className="blanc-popup-content-editor__label">
					{__("Modal Popup Content", "blanc-modals")}
				</div>
				<InnerBlocks
					templateLock={false}
					template={[
						[
							"core/heading",
							{ level: 3, placeholder: "Modal Title..." },
						],
						[
							"core/paragraph",
							{
								placeholder:
									"Add your modal content here...",
							},
						],
					]}
				/>
			</div>
		</>
	)
}
