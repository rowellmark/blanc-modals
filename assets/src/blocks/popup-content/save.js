/**
 * Popup Content block save component.
 *
 * Returns only `<InnerBlocks.Content />` — the actual frontend HTML
 * is rendered server-side via render.php.
 */
import { InnerBlocks } from "@wordpress/block-editor"

/** @returns {JSX.Element} Serialized inner block content. */
const Save = () => {
	return <InnerBlocks.Content />
}

export default Save
