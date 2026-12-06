/**
 * Popup Content block editor component.
 *
 * Renders a device-responsive inspector panel with RangeControls for
 * borderRadius, width, height, maxWidth, and maxHeight. Syncs with the WordPress editor
 * device preview (Desktop / Tablet / Mobile) and injects a `<style>` tag
 * for live responsive preview.
 *
 * @package blanc-modals
 */
import { __ } from "@wordpress/i18n"
import { useDispatch, useSelect } from "@wordpress/data"

import {
	useBlockProps,
	InnerBlocks,
	InspectorControls,
} from "@wordpress/block-editor"

import {
	PanelBody,
	PanelRow,
	RangeControl,
	BaseControl,
	ButtonGroup,
	Button,
	ColorPalette,
	SelectControl,
	TextControl,
	Tooltip,
	__experimentalUnitControl as UnitControl,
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

const EDITOR_DEVICE_STORES = [
	globalThis?.wp?.editor?.store,
	"core/edit-post",
	"core/edit-site",
]

function getEditorPreviewDevice(select) {
	for (const store of EDITOR_DEVICE_STORES) {
		if (!store) {
			continue
		}

		const storeSelectors = select(store)

		if (!storeSelectors) {
			continue
		}

		if (typeof storeSelectors.getDeviceType === "function") {
			return storeSelectors.getDeviceType()
		}

		if (
			typeof storeSelectors.__experimentalGetPreviewDeviceType ===
			"function"
		) {
			return storeSelectors.__experimentalGetPreviewDeviceType()
		}
	}

	return "Desktop"
}

function setEditorPreviewDevice(deviceType) {
	const dataDispatch = globalThis?.wp?.data?.dispatch

	if (typeof dataDispatch !== "function") {
		return
	}

	for (const store of EDITOR_DEVICE_STORES) {
		if (!store) {
			continue
		}

		const storeDispatch = dataDispatch(store)

		if (!storeDispatch) {
			continue
		}

		if (typeof storeDispatch.setDeviceType === "function") {
			storeDispatch.setDeviceType(deviceType)
			return
		}

		if (
			typeof storeDispatch.__experimentalSetPreviewDeviceType ===
			"function"
		) {
			storeDispatch.__experimentalSetPreviewDeviceType(deviceType)
			return
		}
	}
}

const BACKGROUND_SWATCHES = [
	{ color: "#ffffff", name: __("White", "blanc-modals") },
	{ color: "#f8fafc", name: __("Slate 50", "blanc-modals") },
	{ color: "#eff6ff", name: __("Blue 50", "blanc-modals") },
	{ color: "#ecfdf5", name: __("Emerald 50", "blanc-modals") },
	{ color: "#fff7ed", name: __("Orange 50", "blanc-modals") },
	{ color: "#111827", name: __("Gray 900", "blanc-modals") },
]

const DIMENSION_UNIT_OPTIONS = [
	{ value: "px", label: "px" },
	{ value: "%", label: "%" },
	{ value: "vw", label: "vw" },
	{ value: "vh", label: "vh" },
]

const BorderControlComponent =
	globalThis?.wp?.components?.BorderControl ||
	globalThis?.wp?.components?.__experimentalBorderControl ||
	null

function parseUnitControlValue(nextValue, fallbackUnit, units) {
	const normalizedValue = `${nextValue || ""}`.trim()

	if (!normalizedValue) {
		return ""
	}

	const matchedValue = normalizedValue.match(/^(-?\d*\.?\d+)([a-z%]+)?$/i)

	if (!matchedValue) {
		return null
	}

	const parsedValue = Number.parseFloat(matchedValue[1])
	const parsedUnit = matchedValue[2] || fallbackUnit

	if (
		Number.isNaN(parsedValue) ||
		!units.some(({ value }) => value === parsedUnit)
	) {
		return null
	}

	return `${parsedValue}${parsedUnit}`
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
	const { editPost } = useDispatch("core/editor")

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
		useSelect((select) => getEditorPreviewDevice(select), []) ||
		"Desktop"
	).toLowerCase()

	const activeDevice = WP_DEVICE_MAP[currentDevice] || "desktop"
	const meta = useSelect(
		(select) => select("core/editor").getEditedPostAttribute("meta") || {},
		[]
	)
	const modalType = meta._blanc_modal_type || "page_load"
	const delay = meta._blanc_modal_delay || 0
	const scroll = meta._blanc_modal_scroll || 50
	const frequency = meta._blanc_modal_frequency || "always"
	const position = meta._blanc_modal_position || "bottom-right"
	const popupBackgroundColor = attributes.backgroundColor || ""
	const borderValue =
		attributes.borderColor || attributes.borderWidth || attributes.borderStyle
			? {
					color: attributes.borderColor || undefined,
					width: attributes.borderWidth || undefined,
					style: attributes.borderStyle || undefined,
				}
			: undefined

	const updateMeta = (key, value) => {
		editPost({
			meta: {
				...meta,
				[key]: value,
			},
		})
	}

	const updateBackgroundColor = (value) => {
		setAttributes({ backgroundColor: value || "" })
	}

	const updateBorder = (value) => {
		setAttributes({
			borderColor: value?.color || "",
			borderWidth: value?.width || "",
			borderStyle: value?.style || "solid",
		})
	}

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

	const getResponsiveValue = (attrObj, device) => attrObj?.[device] ?? ""

	return (
		<>
			{styleTag && <style>{styleTag}</style>}

			<InspectorControls>
				<PanelBody
					title={__("Modal Settings", "blanc-modals")}
					initialOpen={true}
				>
					<SelectControl
						label={__("Modal Type", "blanc-modals")}
						value={modalType}
						options={[
							{
								label: __("On Page Load Popup", "blanc-modals"),
								value: "page_load",
							},
							{
								label: __("On Scroll Popup", "blanc-modals"),
								value: "scroll",
							},
							{
								label: __("On Exit Popup", "blanc-modals"),
								value: "exit_intent",
							},
							{
								label: __("Floating Popup", "blanc-modals"),
								value: "floating",
							},
							{
								label: __("On Button Click Popup", "blanc-modals"),
								value: "button_click",
							},
						]}
						onChange={(value) => updateMeta("_blanc_modal_type", value)}
					/>

					{modalType === "page_load" && (
						<RangeControl
							label={__("Delay (seconds)", "blanc-modals")}
							help={__(
								"How long to wait before showing the popup.",
								"blanc-modals"
							)}
							value={delay}
							onChange={(value) => updateMeta("_blanc_modal_delay", value)}
							min={0}
							max={60}
							step={1}
						/>
					)}

					{modalType === "scroll" && (
						<RangeControl
							label={__("Scroll Percentage", "blanc-modals")}
							help={__(
								"How far down the page (%) before triggering.",
								"blanc-modals"
							)}
							value={scroll}
							onChange={(value) => updateMeta("_blanc_modal_scroll", value)}
							min={5}
							max={100}
							step={5}
						/>
					)}

					{modalType === "floating" && (
						<SelectControl
							label={__("Position", "blanc-modals")}
							value={position}
							options={[
								{
									label: __("Bottom Right", "blanc-modals"),
									value: "bottom-right",
								},
								{
									label: __("Bottom Left", "blanc-modals"),
									value: "bottom-left",
								},
								{
									label: __("Top Right", "blanc-modals"),
									value: "top-right",
								},
								{
									label: __("Top Left", "blanc-modals"),
									value: "top-left",
								},
							]}
							onChange={(value) => updateMeta("_blanc_modal_position", value)}
						/>
					)}

					<SelectControl
						label={__("Show Frequency", "blanc-modals")}
						value={frequency}
						options={[
							{
								label: __("Every page load", "blanc-modals"),
								value: "always",
							},
							{
								label: __("Once per session", "blanc-modals"),
								value: "once",
							},
							{
								label: __("Once per day", "blanc-modals"),
								value: "daily",
							},
						]}
						onChange={(value) =>
							updateMeta("_blanc_modal_frequency", value)
						}
					/>
				</PanelBody>

				<PanelBody
					title={__("Popup Style", "blanc-modals")}
					initialOpen={false}
				>
					<BaseControl
						label={__("Background Color", "blanc-modals")}
						help={__(
							"Choose the popup panel background color.",
							"blanc-modals"
						)}
					>
						<ColorPalette
							colors={BACKGROUND_SWATCHES}
							value={popupBackgroundColor}
							onChange={updateBackgroundColor}
							clearable={true}
						/>
					</BaseControl>

					<TextControl
						label={__("Box Shadow", "blanc-modals")}
						help={__(
							"Use any valid CSS box-shadow value.",
							"blanc-modals"
						)}
						value={attributes.boxShadow || ""}
						onChange={(value) =>
							setAttributes({ boxShadow: value })
						}
						placeholder={"0 24px 48px rgba(15, 23, 42, 0.18)"}
					/>

					{BorderControlComponent && (
						<BorderControlComponent
							label={__("Border", "blanc-modals")}
							help={__(
								"Control the popup border width, style, and color from one field.",
								"blanc-modals"
							)}
							colors={BACKGROUND_SWATCHES}
							enableAlpha={true}
							enableStyle={true}
							__experimentalIsRenderedInSidebar={true}
							value={borderValue}
							onChange={updateBorder}
						/>
					)}

					<div className="blanc-device-selector">
						<ButtonGroup>
							{DEVICES.map(({ key, label, icon }) => (
								<Tooltip key={key} text={label}>
									<Button
										icon={icon}
										isPressed={activeDevice === key}
										onClick={() => {
											// Switch WP editor preview device
											const wpKey =
												key === "tabletlandscape"
													? "Tablet"
													: key.charAt(0).toUpperCase() +
														key.slice(1)
											setEditorPreviewDevice(wpKey)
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
						<UnitControl
							label={__("Width", "blanc-modals")}
							help={__(
								"Set the popup max-width for the selected device using px, %, vw, or vh.",
								"blanc-modals"
							)}
							units={DIMENSION_UNIT_OPTIONS}
							min={0}
							value={getResponsiveValue(
								attributes.maxWidth?.[activeDevice] !== undefined &&
								attributes.maxWidth?.[activeDevice] !== ""
									? attributes.maxWidth
									: attributes.width,
								activeDevice
							)}
							onChange={(nextValue) => {
								const parsedValue = parseUnitControlValue(
									nextValue,
									"px",
									DIMENSION_UNIT_OPTIONS
								)

								if (parsedValue === null) {
									return
								}

								setAttributes({
									maxWidth: {
										...(attributes.maxWidth || {}),
										[activeDevice]: parsedValue,
									},
									width: {
										...(attributes.width || {}),
										[activeDevice]: "",
									},
								})
							}}
						/>
					</PanelRow>

					<PanelRow>
						<UnitControl
							label={__("Height", "blanc-modals")}
							help={__(
								"Set a fixed popup height for the selected device using px, %, vw, or vh. Content will scroll if needed.",
								"blanc-modals"
							)}
							units={DIMENSION_UNIT_OPTIONS}
							min={0}
							value={getResponsiveValue(
								attributes.height,
								activeDevice
							)}
							onChange={(nextValue) => {
								const parsedValue = parseUnitControlValue(
									nextValue,
									"px",
									DIMENSION_UNIT_OPTIONS
								)

								if (parsedValue === null) {
									return
								}

								updateResponsiveAttr("height", activeDevice)(parsedValue)
							}}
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
					renderAppender={InnerBlocks.ButtonBlockAppender}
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
