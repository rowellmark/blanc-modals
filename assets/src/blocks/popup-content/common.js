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

/**
 * Build CSS declarations for a single device breakpoint.
 *
 * @param {Object} attributes Block attributes containing borderRadius, maxWidth, maxHeight.
 * @param {string} device     Device key (desktop, tabletlandscape, tablet, mobile).
 * @returns {string} CSS declarations string (e.g. "border-radius:10px;max-width:600px;").
 */
function buildDeviceCss(attributes, device) {
	const { borderRadius, maxWidth, maxHeight } = attributes
	let css = ""

	const br = borderRadius?.[device] ?? ""
	if (br !== "") {
		css += `border-radius:${parseInt(br, 10)}px;`
	}

	const mw = maxWidth?.[device] ?? ""
	if (mw !== "") {
		const val = parseInt(mw, 10)
		css += val ? `max-width:${val}px;` : "max-width:none;"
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
