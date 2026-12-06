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
import { useDispatch, useSelect } from "@wordpress/data"
import { createBlock } from "@wordpress/blocks"
import {
	useBlockProps,
	InspectorControls,
	InnerBlocks,
	useInnerBlocksProps,
	store as blockEditorStore,
	__experimentalBorderRadiusControl as BorderRadiusControl,
} from "@wordpress/block-editor"
import {
	BaseControl,
	Button,
	ButtonGroup,
	ColorPalette,
	GradientPicker,
	PanelBody,
	RangeControl,
	SelectControl,
	TabPanel,
	TextControl,
	Tooltip,
	__experimentalUnitControl as UnitControl,
} from "@wordpress/components"
import { useState, useEffect, useRef } from "@wordpress/element"
import { desktop, tablet, mobile } from "@wordpress/icons"
import apiFetch from "@wordpress/api-fetch"

import "./editor.scss"

const COLOR_SWATCHES = [
	{ color: "#0f172a", name: __("Slate 950", "blanc-modals") },
	{ color: "#1d4ed8", name: __("Blue 700", "blanc-modals") },
	{ color: "#059669", name: __("Emerald 600", "blanc-modals") },
	{ color: "#f97316", name: __("Orange 500", "blanc-modals") },
	{ color: "#dc2626", name: __("Red 600", "blanc-modals") },
	{ color: "#ffffff", name: __("White", "blanc-modals") },
]

const DIMENSION_UNIT_OPTIONS = [
	{ value: "px", label: "px" },
	{ value: "%", label: "%" },
	{ value: "em", label: "em" },
	{ value: "rem", label: "rem" },
	{ value: "vw", label: "vw" },
]

const PADDING_UNIT_OPTIONS = [
	{ value: "px", label: "px" },
	{ value: "em", label: "em" },
	{ value: "rem", label: "rem" },
	{ value: "%", label: "%" },
]

const MARGIN_UNIT_OPTIONS = [
	{ value: "px", label: "px" },
	{ value: "em", label: "em" },
	{ value: "rem", label: "rem" },
	{ value: "%", label: "%" },
	{ value: "vh", label: "vh" },
	{ value: "vw", label: "vw" },
]

const DEFAULT_GRADIENTS = [
	{
		name: __("Ocean", "blanc-modals"),
		gradient:
			"linear-gradient(135deg, rgb(29, 78, 216) 0%, rgb(14, 165, 233) 100%)",
	},
	{
		name: __("Sunset", "blanc-modals"),
		gradient:
			"linear-gradient(135deg, rgb(249, 115, 22) 0%, rgb(220, 38, 38) 100%)",
	},
	{
		name: __("Forest", "blanc-modals"),
		gradient:
			"linear-gradient(135deg, rgb(5, 150, 105) 0%, rgb(21, 128, 61) 100%)",
	},
]

const FLEX_DIRECTION_OPTIONS = [
	{ label: __("Row", "blanc-modals"), value: "row" },
	{ label: __("Column", "blanc-modals"), value: "column" },
	{ label: __("Row Reverse", "blanc-modals"), value: "row-reverse" },
	{ label: __("Column Reverse", "blanc-modals"), value: "column-reverse" },
]

const FLEX_JUSTIFY_OPTIONS = [
	{ label: __("Start", "blanc-modals"), value: "flex-start" },
	{ label: __("Center", "blanc-modals"), value: "center" },
	{ label: __("End", "blanc-modals"), value: "flex-end" },
	{ label: __("Space Between", "blanc-modals"), value: "space-between" },
	{ label: __("Space Around", "blanc-modals"), value: "space-around" },
	{ label: __("Space Evenly", "blanc-modals"), value: "space-evenly" },
]

const FLEX_ALIGN_OPTIONS = [
	{ label: __("Start", "blanc-modals"), value: "flex-start" },
	{ label: __("Center", "blanc-modals"), value: "center" },
	{ label: __("End", "blanc-modals"), value: "flex-end" },
	{ label: __("Stretch", "blanc-modals"), value: "stretch" },
	{ label: __("Baseline", "blanc-modals"), value: "baseline" },
]

const GAP_UNIT_OPTIONS = [
	{ value: "px", label: "px" },
	{ value: "%", label: "%" },
	{ value: "em", label: "em" },
	{ value: "rem", label: "rem" },
]

const DEVICES = [
	{ key: "desktop", label: "Desktop", icon: desktop },
	{ key: "tabletlandscape", label: "Tablet Landscape", icon: tablet },
	{ key: "tablet", label: "Tablet", icon: tablet },
	{ key: "mobile", label: "Mobile", icon: mobile },
]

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

const BREAKPOINTS = {
	desktop: null,
	tabletlandscape: "1200px",
	tablet: "1024px",
	mobile: "767px",
}

const RESPONSIVE_FIELD_CONFIG = [
	{
		responsiveAttr: "responsiveWidth",
		legacyAttr: "width",
		cssVar: "--blanc-popup-button-width",
	},
	{
		responsiveAttr: "responsiveHeight",
		legacyAttr: "height",
		cssVar: "--blanc-popup-button-height",
	},
	{
		responsiveAttr: "responsiveMaxWidth",
		legacyAttr: "maxWidth",
		cssVar: "--blanc-popup-button-max-width",
	},
	{
		responsiveAttr: "responsiveBorderRadius",
		legacyAttr: "borderRadius",
		cssVar: "--blanc-popup-button-border-radius",
	},
	{
		responsiveAttr: "responsivePadding",
		legacyAttr: "customPadding",
		cssVar: "--blanc-popup-button-padding",
	},
	{
		responsiveAttr: "responsiveMargin",
		legacyAttr: "customMargin",
		cssVar: "--blanc-popup-button-margin",
	},
]

function getResponsiveValue(responsiveValues, legacyValue, device) {
	const deviceValue = responsiveValues?.[device] ?? ""

	if (deviceValue !== "") {
		return deviceValue
	}

	return device === "desktop" ? legacyValue || "" : ""
}

function buildResponsiveVariableDeclarations(attributes, device) {
	let declarations = ""

	RESPONSIVE_FIELD_CONFIG.forEach(
		({ responsiveAttr, legacyAttr, cssVar }) => {
			const value = getResponsiveValue(
				attributes[responsiveAttr],
				attributes[legacyAttr],
				device
			)

			if (value !== "") {
				declarations += `${cssVar}:${value};`
			}
		}
	)

	return declarations
}

function buildResponsiveStyleTag(attributes, uniqueId) {
	if (!uniqueId) {
		return ""
	}

	const selector = `.${uniqueId}`
	let styleTag = ""

	for (const [device, maxWidth] of Object.entries(BREAKPOINTS)) {
		const rules = buildResponsiveVariableDeclarations(attributes, device)

		if (!rules) {
			continue
		}

		if (maxWidth === null) {
			styleTag += `${selector}{${rules}}`
		} else {
			styleTag += `@media(max-width:${maxWidth}){${selector}{${rules}}}`
		}
	}

	return styleTag
}

function parseUnitControlValue(nextValue, fallbackValue, fallbackUnit, units) {
	const normalizedValue = `${nextValue || ""}`.trim()

	if (!normalizedValue) {
		return {
			value: fallbackValue,
			unit: fallbackUnit,
		}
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

	return {
		value: parsedValue,
		unit: parsedUnit,
	}
}

function parseSpacingValue(value, units) {
	const normalizedValue = `${value || ""}`.trim()

	if (!normalizedValue) {
		return ["", "", "", ""]
	}

	const tokens = normalizedValue.split(/\s+/)

	if (tokens.length < 1 || tokens.length > 4) {
		return null
	}

	const parsedTokens = tokens.map((token) => {
		const parsedToken = parseUnitControlValue(token, 0, "px", units)

		if (!parsedToken) {
			return null
		}

		return `${parsedToken.value}${parsedToken.unit}`
	})

	if (parsedTokens.some((token) => token === null)) {
		return null
	}

	if (parsedTokens.length === 1) {
		return [
			parsedTokens[0],
			parsedTokens[0],
			parsedTokens[0],
			parsedTokens[0],
		]
	}

	if (parsedTokens.length === 2) {
		return [
			parsedTokens[0],
			parsedTokens[1],
			parsedTokens[0],
			parsedTokens[1],
		]
	}

	if (parsedTokens.length === 3) {
		return [
			parsedTokens[0],
			parsedTokens[1],
			parsedTokens[2],
			parsedTokens[1],
		]
	}

	return parsedTokens
}

function serializeSpacingValue(values) {
	const normalizedValues = values.map((value) => `${value || ""}`.trim())

	if (normalizedValues.every((value) => !value)) {
		return ""
	}

	const [top, right, bottom, left] = normalizedValues.map(
		(value) => value || "0px"
	)

	if (top === right && top === bottom && top === left) {
		return top
	}

	if (top === bottom && right === left) {
		return `${top} ${right}`
	}

	if (right === left) {
		return `${top} ${right} ${bottom}`
	}

	return `${top} ${right} ${bottom} ${left}`
}

function parseBorderRadiusValue(value) {
	const normalizedValue = `${value || ""}`.trim()

	if (!normalizedValue) {
		return {
			topLeft: "",
			topRight: "",
			bottomRight: "",
			bottomLeft: "",
		}
	}

	const tokens = normalizedValue.split(/\s+/)

	if (tokens.length === 1) {
		return {
			topLeft: tokens[0],
			topRight: tokens[0],
			bottomRight: tokens[0],
			bottomLeft: tokens[0],
		}
	}

	if (tokens.length === 2) {
		return {
			topLeft: tokens[0],
			topRight: tokens[1],
			bottomRight: tokens[0],
			bottomLeft: tokens[1],
		}
	}

	if (tokens.length === 3) {
		return {
			topLeft: tokens[0],
			topRight: tokens[1],
			bottomRight: tokens[2],
			bottomLeft: tokens[1],
		}
	}

	return {
		topLeft: tokens[0] || "",
		topRight: tokens[1] || "",
		bottomRight: tokens[2] || "",
		bottomLeft: tokens[3] || "",
	}
}

function serializeBorderRadiusValue(values) {
	const normalizedValues = [
		values?.topLeft,
		values?.topRight,
		values?.bottomRight,
		values?.bottomLeft,
	].map((value) => `${value || ""}`.trim())

	if (normalizedValues.every((value) => !value)) {
		return ""
	}

	const [topLeft, topRight, bottomRight, bottomLeft] = normalizedValues.map(
		(value) => value || "0px"
	)

	if (
		topLeft === topRight &&
		topLeft === bottomRight &&
		topLeft === bottomLeft
	) {
		return topLeft
	}

	if (topLeft === bottomRight && topRight === bottomLeft) {
		return `${topLeft} ${topRight}`
	}

	if (topRight === bottomLeft) {
		return `${topLeft} ${topRight} ${bottomRight}`
	}

	return `${topLeft} ${topRight} ${bottomRight} ${bottomLeft}`
}

function ColorSetting({ label, value, onChange, help }) {
	return (
		<BaseControl label={label} help={help}>
			<ColorPalette
				colors={COLOR_SWATCHES}
				value={value || undefined}
				onChange={(nextValue) => onChange(nextValue || "")}
				clearable={true}
			/>
			<TextControl
				label={__("Custom Color", "blanc-modals")}
				value={value}
				placeholder="#1d4ed8"
				onChange={onChange}
			/>
		</BaseControl>
	)
}

function BackgroundFillSetting({
	label,
	colorValue,
	onColorChange,
	gradientValue,
	onGradientChange,
}) {
	return (
		<BaseControl label={label}>
			<TabPanel
				className="blanc-popup-button-fill-tabs"
				activeClass="is-active"
				tabs={[
					{
						name: "color",
						title: __("Color", "blanc-modals"),
						className: "blanc-popup-button-fill-tabs__color",
					},
					{
						name: "gradient",
						title: __("Gradient", "blanc-modals"),
						className: "blanc-popup-button-fill-tabs__gradient",
					},
				]}
			>
				{(tab) =>
					tab.name === "gradient" ? (
						<div className={tab.className}>
							<GradientPicker
								value={gradientValue || undefined}
								onChange={(nextValue) =>
									onGradientChange(nextValue || "")
								}
								gradients={DEFAULT_GRADIENTS}
								clearable={true}
								enableAlpha={true}
								__experimentalIsRenderedInSidebar={true}
							/>
							<TextControl
								label={__("Custom Gradient", "blanc-modals")}
								value={gradientValue}
								placeholder="linear-gradient(135deg, #1d4ed8 0%, #0ea5e9 100%)"
								onChange={onGradientChange}
							/>
						</div>
					) : (
						<div className={tab.className}>
							<ColorPalette
								colors={COLOR_SWATCHES}
								value={colorValue || undefined}
								onChange={(nextValue) =>
									onColorChange(nextValue || "")
								}
								clearable={true}
							/>
							<TextControl
								label={__("Custom Color", "blanc-modals")}
								value={colorValue}
								placeholder="#1d4ed8"
								onChange={onColorChange}
							/>
						</div>
					)
				}
			</TabPanel>
		</BaseControl>
	)
}

function DimensionControl({
	label,
	value,
	units,
	fallbackValue,
	fallbackUnit,
	min,
	max,
	step,
	isCustom,
	onToggleCustom,
	onChange,
}) {
	const parsedValue = parseUnitControlValue(
		value,
		fallbackValue,
		fallbackUnit,
		units
	)

	if (isCustom) {
		return (
			<>
				<TextControl
					label={`${label} ${__("Custom Value", "blanc-modals")}`}
					help={__(
						"Examples: 42rem, min(100%, 24rem), clamp(14px, 2vw, 18px)",
						"blanc-modals"
					)}
					value={value}
					onChange={onChange}
				/>
				<Button variant="tertiary" onClick={() => onToggleCustom(false)}>
					{__("Use Unit Control", "blanc-modals")}
				</Button>
			</>
		)
	}

	return (
		<>
			<UnitControl
				label={label}
				min={min}
				max={max}
				step={step}
				units={units}
				value={`${parsedValue?.value ?? fallbackValue}${parsedValue?.unit ?? fallbackUnit}`}
				onChange={(nextValue) => {
					const nextParsedValue = parseUnitControlValue(
						nextValue,
						fallbackValue,
						fallbackUnit,
						units
					)

					if (!nextParsedValue) {
						return
					}

					onChange(
						`${nextParsedValue.value}${nextParsedValue.unit}`
					)
				}}
			/>
			<Button variant="tertiary" onClick={() => onToggleCustom(true)}>
				{__("Use Custom CSS Value", "blanc-modals")}
			</Button>
		</>
	)
}

function SpacingControl({
	label,
	value,
	units,
	isCustom,
	onToggleCustom,
	onChange,
	min,
	max,
	step,
}) {
	const parsedValue = parseSpacingValue(value, units)
	const spacingValues = parsedValue || ["", "", "", ""]
	const sideLabels = [
		__("Top", "blanc-modals"),
		__("Right", "blanc-modals"),
		__("Bottom", "blanc-modals"),
		__("Left", "blanc-modals"),
	]

	if (isCustom) {
		return (
			<>
				<TextControl
					label={`${label} ${__("Custom Value", "blanc-modals")}`}
					help={__(
						"Use CSS shorthand like 12px 24px, 1rem 1.5rem, or 0 auto.",
						"blanc-modals"
					)}
					value={value}
					onChange={onChange}
				/>
				<Button variant="tertiary" onClick={() => onToggleCustom(false)}>
					{__("Use Side Controls", "blanc-modals")}
				</Button>
			</>
		)
	}

	return (
		<>
			<BaseControl label={label}>
				<div className="blanc-popup-button-spacing-control">
					{sideLabels.map((sideLabel, index) => (
						<UnitControl
							key={sideLabel}
							label={sideLabel}
							min={min}
							max={max}
							step={step}
							units={units}
							value={spacingValues[index] || undefined}
							onChange={(nextValue) => {
								const nextSpacingValues = [...spacingValues]

								if (!nextValue) {
									nextSpacingValues[index] = ""
									onChange(
										serializeSpacingValue(nextSpacingValues)
									)
									return
								}

								const parsedSideValue = parseUnitControlValue(
									nextValue,
									0,
									"px",
									units
								)

								if (!parsedSideValue) {
									return
								}

								nextSpacingValues[index] = `${parsedSideValue.value}${parsedSideValue.unit}`
								onChange(serializeSpacingValue(nextSpacingValues))
							}}
						/>
					))}
				</div>
			</BaseControl>
			<Button variant="tertiary" onClick={() => onToggleCustom(true)}>
				{__("Use Custom CSS Value", "blanc-modals")}
			</Button>
		</>
	)
}

function ResponsiveDeviceSelector({ activeDevice, setActiveDevice }) {
	return (
		<div className="blanc-device-selector">
			<ButtonGroup>
				{DEVICES.map(({ key, label, icon }) => (
					<Tooltip key={key} text={label}>
						<Button
							icon={icon}
							isPressed={activeDevice === key}
							onClick={() => {
								setActiveDevice(key)
								const wpKey =
									key === "tabletlandscape"
										? "Tablet"
										: key.charAt(0).toUpperCase() + key.slice(1)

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
	)
}

function getButtonStyleVariables(attributes) {
	const {
		textColor,
		backgroundColor,
		backgroundGradient,
		borderColor,
		hoverBackgroundColor,
		hoverBackgroundGradient,
		hoverTextColor,
		hoverBorderColor,
		borderWidth,
		boxShadow,
		hoverBoxShadow,
		contentDirection,
		contentJustify,
		contentAlign,
		contentGap,
	} = attributes

	return {
		...(textColor
			? { "--blanc-popup-button-color": textColor }
			: {}),
		...(backgroundColor
			? { "--blanc-popup-button-solid-bg": backgroundColor }
			: {}),
		...(backgroundGradient
			? { "--blanc-popup-button-bg": backgroundGradient }
			: {}),
		...(borderColor
			? { "--blanc-popup-button-border-color": borderColor }
			: {}),
		...(hoverBackgroundColor
			? { "--blanc-popup-button-hover-solid-bg": hoverBackgroundColor }
			: {}),
		...(hoverBackgroundGradient
			? { "--blanc-popup-button-hover-bg": hoverBackgroundGradient }
			: {}),
		...(hoverTextColor
			? { "--blanc-popup-button-hover-color": hoverTextColor }
			: {}),
		...(hoverBorderColor
			? { "--blanc-popup-button-hover-border-color": hoverBorderColor }
			: {}),
		...(borderWidth
			? { "--blanc-popup-button-border-width": borderWidth }
			: {}),
		...(boxShadow
			? { "--blanc-popup-button-box-shadow": boxShadow }
			: {}),
		...(hoverBoxShadow
			? { "--blanc-popup-button-hover-box-shadow": hoverBoxShadow }
			: {}),
		...(contentDirection
			? { "--blanc-popup-button-content-direction": contentDirection }
			: {}),
		...(contentJustify
			? { "--blanc-popup-button-content-justify": contentJustify }
			: {}),
		...(contentAlign
			? { "--blanc-popup-button-content-align": contentAlign }
			: {}),
		...(contentGap
			? { "--blanc-popup-button-content-gap": contentGap }
			: {}),
	}
}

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
	const blockProps = useBlockProps({
		className: [
			"blanc-popup-button",
			"blancModal-trigger",
			"wp-element-button",
			attributes.uniqueId,
		]
			.filter(Boolean)
			.join(" "),
		style: getButtonStyleVariables(attributes),
	})
	const [modals, setModals] = useState([])
	const didHydrateInnerBlocksRef = useRef(false)
	const [customModes, setCustomModes] = useState(() => ({
		width: {},
		height: {},
		maxWidth: {},
		customPadding: {},
		customMargin: {},
	}))
	const currentDevice = (
		useSelect((select) => getEditorPreviewDevice(select), []) ||
		"Desktop"
	).toLowerCase()
	const editorDevice = WP_DEVICE_MAP[currentDevice] || "desktop"
	const [activeDevice, setActiveDevice] = useState("desktop")

	useEffect(() => {
		setActiveDevice(editorDevice)
	}, [editorDevice])

	const blockRecord = useSelect(
		(select) => select(blockEditorStore).getBlock(clientId),
		[clientId]
	)
	const innerBlockCount = blockRecord?.innerBlocks?.length || 0
	const { replaceInnerBlocks } = useDispatch(blockEditorStore)
	const styleTag = buildResponsiveStyleTag(attributes, attributes.uniqueId)
	const getResponsiveControlValue = (responsiveAttr, legacyAttr) =>
		getResponsiveValue(
			attributes[responsiveAttr],
			attributes[legacyAttr],
			activeDevice
		)
	const updateResponsiveAttr = (responsiveAttr, device) => (value) => {
		setAttributes({
			[responsiveAttr]: {
				...(attributes[responsiveAttr] || {}),
				[device]: value !== undefined ? String(value) : "",
			},
		})
	}
	const updateCustomMode = (key, device, nextValue) => {
		setCustomModes((currentModes) => ({
			...currentModes,
			[key]: {
				...(currentModes[key] || {}),
				[device]: nextValue,
			},
		}))
	}
	const widthValue = getResponsiveControlValue("responsiveWidth", "width")
	const widthParsedValue = parseUnitControlValue(
		widthValue,
		250,
		"px",
		DIMENSION_UNIT_OPTIONS
	)
	const heightValue = getResponsiveControlValue("responsiveHeight", "height")
	const heightParsedValue = parseUnitControlValue(
		heightValue,
		48,
		"px",
		DIMENSION_UNIT_OPTIONS
	)
	const maxWidthValue = getResponsiveControlValue(
		"responsiveMaxWidth",
		"maxWidth"
	)
	const maxWidthParsedValue = parseUnitControlValue(
		maxWidthValue,
		320,
		"px",
		DIMENSION_UNIT_OPTIONS
	)
	const paddingValue = getResponsiveControlValue(
		"responsivePadding",
		"customPadding"
	)
	const paddingParsedValue = parseSpacingValue(
		paddingValue,
		PADDING_UNIT_OPTIONS
	)
	const marginValue = getResponsiveControlValue(
		"responsiveMargin",
		"customMargin"
	)
	const marginParsedValue = parseSpacingValue(
		marginValue,
		MARGIN_UNIT_OPTIONS
	)
	const borderRadiusValue = getResponsiveControlValue(
		"responsiveBorderRadius",
		"borderRadius"
	)
	const borderRadiusValues = parseBorderRadiusValue(attributes.borderRadius)
	const responsiveBorderRadiusValues =
		parseBorderRadiusValue(borderRadiusValue)
	const gapParsedValue = parseUnitControlValue(
		attributes.contentGap,
		8,
		"px",
		GAP_UNIT_OPTIONS
	)
	// Generate uniqueId on first render, or regenerate after duplication.
	// When a block is duplicated WordPress copies all attributes (including
	// uniqueId) but assigns a new clientId.  We detect that mismatch and
	// mint a fresh id so the duplicated block gets its own CSS scope.
	useEffect(() => {
		const expectedSuffix = clientId.substring(0, 8)
		const needsNewId =
			!attributes.uniqueId ||
			!attributes.uniqueId.endsWith(expectedSuffix)

		if (needsNewId) {
			setAttributes({
				uniqueId: `blanc-btn-${expectedSuffix}`,
			})
		}
	}, [])

	useEffect(() => {
		apiFetch({ path: "/blanc-modals/v1/modals" }).then((data) => {
			setModals(data || [])
		})
	}, [])

	useEffect(() => {
		if (didHydrateInnerBlocksRef.current) {
			return
		}

		if (!blockRecord) {
			return
		}

		if (innerBlockCount > 0) {
			didHydrateInnerBlocksRef.current = true
			return
		}

		replaceInnerBlocks(
			clientId,
			[
				createBlock("core/paragraph", {
					content:
						attributes.text || __("Open Modal", "blanc-modals"),
				}),
			],
			false
		)

		didHydrateInnerBlocksRef.current = true
	}, [attributes.text, blockRecord, clientId, innerBlockCount, replaceInnerBlocks])

	const modalOptions = [
		{ label: __("— Select Modal —", "blanc-modals"), value: "" },
		...modals.map((m) => ({ label: m.label, value: m.value })),
	]
	const innerBlocksProps = useInnerBlocksProps(
		{
			className: "blanc-popup-button__inner",
		},
		{
			templateLock: false,
			renderAppender: InnerBlocks.ButtonBlockAppender,
		}
	)

	return (
		<>
			{styleTag && <style>{styleTag}</style>}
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
				</PanelBody>
				<PanelBody
					title={__("Content Layout", "blanc-modals")}
					initialOpen={false}
				>
					<SelectControl
						label={__("Direction", "blanc-modals")}
						value={attributes.contentDirection || "row"}
						options={FLEX_DIRECTION_OPTIONS}
						onChange={(value) =>
							setAttributes({ contentDirection: value })
						}
					/>
					<SelectControl
						label={__("Justify Content", "blanc-modals")}
						value={attributes.contentJustify || "center"}
						options={FLEX_JUSTIFY_OPTIONS}
						onChange={(value) =>
							setAttributes({ contentJustify: value })
						}
					/>
					<SelectControl
						label={__("Align Items", "blanc-modals")}
						value={attributes.contentAlign || "center"}
						options={FLEX_ALIGN_OPTIONS}
						onChange={(value) =>
							setAttributes({ contentAlign: value })
						}
					/>
					<UnitControl
						label={__("Gap", "blanc-modals")}
						units={GAP_UNIT_OPTIONS}
						min={0}
						value={attributes.contentGap || ""}
						onChange={(nextValue) => {
							const parsedValue = parseUnitControlValue(
								nextValue,
								gapParsedValue?.value || 8,
								gapParsedValue?.unit || "px",
								GAP_UNIT_OPTIONS
							)

							if (parsedValue === null) {
								return
							}

							setAttributes({
								contentGap:
									typeof parsedValue === "string"
										? parsedValue
										: `${parsedValue.value}${parsedValue.unit}`,
							})
						}}
					/>
				</PanelBody>
				<PanelBody
					title={__("Button Styles", "blanc-modals")}
					initialOpen={false}
				>
					<TabPanel
						className="blanc-popup-button-tabs"
						activeClass="is-active"
						tabs={[
							{
								name: "normal",
								title: __("Normal", "blanc-modals"),
								className: "blanc-popup-button-tabs__normal",
							},
							{
								name: "hover",
								title: __("Hover", "blanc-modals"),
								className: "blanc-popup-button-tabs__hover",
							},
						]}
					>
						{(tab) =>
							tab.name === "hover" ? (
								<div className={tab.className}>
									<ColorSetting
										label={__("Hover Text Color", "blanc-modals")}
										value={attributes.hoverTextColor}
										onChange={(val) =>
											setAttributes({ hoverTextColor: val })
										}
									/>
									<BackgroundFillSetting
										label={__("Hover Background", "blanc-modals")}
										colorValue={attributes.hoverBackgroundColor}
										onColorChange={(val) =>
											setAttributes({ hoverBackgroundColor: val, hoverBackgroundGradient: "" })
										}
										gradientValue={attributes.hoverBackgroundGradient}
										onGradientChange={(val) =>
											setAttributes({ hoverBackgroundGradient: val, hoverBackgroundColor: "" })
										}
									/>
									<ColorSetting
										label={__("Hover Border Color", "blanc-modals")}
										value={attributes.hoverBorderColor}
										onChange={(val) =>
											setAttributes({ hoverBorderColor: val })
										}
									/>
									<TextControl
										label={__("Hover Box Shadow", "blanc-modals")}
										help={__(
											"Example: 0 10px 30px rgba(15, 23, 42, 0.18)",
											"blanc-modals"
										)}
										value={attributes.hoverBoxShadow}
										onChange={(val) =>
											setAttributes({ hoverBoxShadow: val })
										}
									/>
								</div>
							) : (
								<div className={tab.className}>
									<ColorSetting
										label={__("Text Color", "blanc-modals")}
										value={attributes.textColor}
										onChange={(val) =>
											setAttributes({ textColor: val })
										}
									/>
									<BackgroundFillSetting
										label={__("Background", "blanc-modals")}
										colorValue={attributes.backgroundColor}
										onColorChange={(val) =>
											setAttributes({ backgroundColor: val, backgroundGradient: "" })
										}
										gradientValue={attributes.backgroundGradient}
										onGradientChange={(val) =>
											setAttributes({ backgroundGradient: val, backgroundColor: "" })
										}
									/>
									<ColorSetting
										label={__("Border Color", "blanc-modals")}
										value={attributes.borderColor}
										onChange={(val) =>
											setAttributes({ borderColor: val })
										}
									/>
									<RangeControl
										label={__("Border Width", "blanc-modals")}
										value={Number.parseInt(attributes.borderWidth || "1", 10)}
										onChange={(val) =>
											setAttributes({ borderWidth: `${val || 0}px` })
										}
										min={0}
										max={12}
										step={1}
					/>
									<BorderRadiusControl
										values={borderRadiusValues}
										onChange={(values) =>
											setAttributes({
												borderRadius:
													serializeBorderRadiusValue(values),
											})
										}
									/>
									<TextControl
										label={__("Box Shadow", "blanc-modals")}
										help={__(
											"Example: 0 10px 30px rgba(15, 23, 42, 0.12)",
											"blanc-modals"
										)}
										value={attributes.boxShadow}
										onChange={(val) =>
											setAttributes({ boxShadow: val })
										}
									/>
								</div>
							)
						}
					</TabPanel>
					<ResponsiveDeviceSelector activeDevice={activeDevice} setActiveDevice={setActiveDevice} />
					<BorderRadiusControl
						values={responsiveBorderRadiusValues}
						onChange={(values) =>
							updateResponsiveAttr(
								"responsiveBorderRadius",
								activeDevice
							)(serializeBorderRadiusValue(values))
						}
					/>
					<DimensionControl
						label={__("Width", "blanc-modals")}
						value={widthValue}
						units={DIMENSION_UNIT_OPTIONS}
						fallbackValue={250}
						fallbackUnit="px"
						min={0}
						max={1000}
						step={1}
						isCustom={
							!!customModes.width?.[activeDevice] ||
							(!!widthValue && !widthParsedValue)
						}
						onToggleCustom={(nextValue) => {
							updateCustomMode("width", activeDevice, nextValue)

							if (!nextValue && !widthParsedValue) {
								updateResponsiveAttr(
									"responsiveWidth",
									activeDevice
								)("")
							}
						}}
						onChange={updateResponsiveAttr(
							"responsiveWidth",
							activeDevice
						)}
					/>
					<DimensionControl
						label={__("Max Width", "blanc-modals")}
						value={maxWidthValue}
						units={DIMENSION_UNIT_OPTIONS}
						fallbackValue={320}
						fallbackUnit="px"
						min={0}
						max={1400}
						step={1}
						isCustom={
							!!customModes.maxWidth?.[activeDevice] ||
							(!!maxWidthValue && !maxWidthParsedValue)
						}
						onToggleCustom={(nextValue) => {
							updateCustomMode(
								"maxWidth",
								activeDevice,
								nextValue
							)

							if (!nextValue && !maxWidthParsedValue) {
								updateResponsiveAttr(
									"responsiveMaxWidth",
									activeDevice
								)("")
							}
						}}
						onChange={updateResponsiveAttr(
							"responsiveMaxWidth",
							activeDevice
						)}
					/>
				</PanelBody>
				<PanelBody
					title={__("Spacing", "blanc-modals")}
					initialOpen={false}
				>
					<ResponsiveDeviceSelector activeDevice={activeDevice} setActiveDevice={setActiveDevice} />
					<SpacingControl
						label={__("Padding", "blanc-modals")}
						value={paddingValue}
						units={PADDING_UNIT_OPTIONS}
						isCustom={
							!!customModes.customPadding?.[activeDevice] ||
							(!!paddingValue && !paddingParsedValue)
						}
						onToggleCustom={(nextValue) => {
							updateCustomMode(
								"customPadding",
								activeDevice,
								nextValue
							)

							if (!nextValue && !paddingParsedValue) {
								updateResponsiveAttr(
									"responsivePadding",
									activeDevice
								)("")
							}
						}}
						onChange={updateResponsiveAttr(
							"responsivePadding",
							activeDevice
						)}
						min={0}
						max={200}
						step={1}
					/>
					<SpacingControl
						label={__("Margin", "blanc-modals")}
						value={marginValue}
						units={MARGIN_UNIT_OPTIONS}
						isCustom={
							!!customModes.customMargin?.[activeDevice] ||
							(!!marginValue && !marginParsedValue)
						}
						onToggleCustom={(nextValue) => {
							updateCustomMode(
								"customMargin",
								activeDevice,
								nextValue
							)

							if (!nextValue && !marginParsedValue) {
								updateResponsiveAttr(
									"responsiveMargin",
									activeDevice
								)("")
							}
						}}
						onChange={updateResponsiveAttr(
							"responsiveMargin",
							activeDevice
						)}
						min={-200}
						max={200}
						step={1}
					/>
				</PanelBody>
			</InspectorControls>
			<div {...blockProps}>
				<div {...innerBlocksProps} />
			</div>
			{!attributes.modalId && (
				<div className="blanc-popup-button__notice">
					{__("No modal selected", "blanc-modals")}
				</div>
			)}
		</>
	)
}
