/**
 * Shared responsive CSS utilities for the Popup Content block.
 *
 * Used by both the editor (edit.js) and the server-rendered output (render.php mirrors this logic).
 *
 * @package blanc-modals
 */

/**
 * Breakpoint map: device key → max-width value (null = base/desktop, no media query).
 * @type {Object<string, string|null>}
 */
const BREAKPOINTS = {
	desktop: null,
	tabletlandscape: "1200px",
	tablet: "1024px",
	mobile: "767px",
}

const DIMENSION_UNITS = ["px", "%", "vw", "vh"]

function normalizeDimensionValue(value, fallbackUnit = "px") {
	const normalizedValue = `${value || ""}`.trim()

	if (!normalizedValue) {
		return ""
	}

	const matchedValue = normalizedValue.match(/^(-?\d*\.?\d+)([a-z%]+)?$/i)

	if (!matchedValue) {
		return ""
	}

	const parsedValue = Number.parseFloat(matchedValue[1])
	const parsedUnit = matchedValue[2] || fallbackUnit

	if (Number.isNaN(parsedValue) || !DIMENSION_UNITS.includes(parsedUnit)) {
		return ""
	}

	return `${parsedValue}${parsedUnit}`
}

/**
 * Build CSS declarations for a single device breakpoint.
 *
 * @param {Object} attributes Block attributes containing borderRadius, width, height, maxWidth, maxHeight, boxShadow.
 * @param {string} device     Device key (desktop, tabletlandscape, tablet, mobile).
 * @returns {string} CSS declarations string (e.g. "border-radius:10px;max-width:600px;").
 */
function buildDeviceCss(attributes, device) {
	const { borderRadius, width, height, maxWidth, maxHeight } = attributes
	let css = ""

	const br = borderRadius?.[device] ?? ""
	if (br !== "") {
		css += `border-radius:${parseInt(br, 10)}px;`
	}

	const mw = maxWidth?.[device] ?? width?.[device] ?? ""
	if (mw !== "") {
		const val = normalizeDimensionValue(mw)
		if (val) {
			css += `max-width:${val} !important;`
		}
	}

	const h = height?.[device] ?? ""
	if (h !== "") {
		const val = normalizeDimensionValue(h)
		if (val) {
			css += `height:${val};overflow:auto;`
		}
	}

	const mh = maxHeight?.[device] ?? ""
	if (mh !== "") {
		const val = parseInt(mh, 10)
		if (val) {
			css += `max-height:${val}px;overflow:auto;`
		} else {
			css += "max-height:none;overflow:visible;"
		}
	}

	return css
}

/**
 * Build base CSS declarations that apply across all breakpoints.
 *
 * @param {Object} attributes Block attributes containing boxShadow.
 * @returns {string} CSS declarations string.
 */
function buildBaseCss(attributes) {
	const {
		backgroundColor,
		boxShadow,
		borderColor,
		borderWidth,
		borderStyle,
	} = attributes
	let css = ""

	if (backgroundColor) {
		css += `background-color:${backgroundColor};`
	}

	if (boxShadow) {
		css += `box-shadow:${boxShadow};`
	}

	if (borderColor) {
		css += `border-color:${borderColor};`
	}

	if (borderWidth) {
		css += `border-width:${borderWidth};border-style:${borderStyle || "solid"};`
	}

	return css
}

/**
 * Generate block wrapper props including className and a responsive `<style>` tag string.
 *
 * @param {Object} attributes Block attributes from block.json.
 * @returns {{ uniqueId: string, className: string, styleTag: string }} Props for useBlockProps / wrapper.
 */
export function blockPropsAtts(attributes = {}) {
	const { uniqueId } = attributes

	const instanceClass = uniqueId || ""
	const classes = ["blanc-popup-content", instanceClass]
		.filter(Boolean)
		.join(" ")

	const selector = `.${uniqueId}`
	let styleTag = ""
	const baseRules = buildBaseCss(attributes)

	if (baseRules) {
		styleTag += `${selector}{${baseRules}}`
	}

	for (const [device, maxWidth] of Object.entries(BREAKPOINTS)) {
		const rules = buildDeviceCss(attributes, device)
		if (!rules) continue

		if (maxWidth === null) {
			styleTag += `${selector}{${rules}}`
		} else {
			styleTag += `@media(max-width:${maxWidth}){${selector}{${rules}}}`
		}
	}

	return {
		uniqueId,
		className: classes,
		styleTag,
	}
}
