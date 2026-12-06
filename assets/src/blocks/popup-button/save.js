/**
 * Popup Button block save component.
 *
 * Serializes inner block content for the dynamic popup button render callback.
 */

import { useInnerBlocksProps } from "@wordpress/block-editor"

/** @returns {JSX.Element} Serialized inner blocks content. */
const Save = () => {
	const innerBlocksProps = useInnerBlocksProps.save({
		className: "blanc-popup-button__inner",
	})

	return <div {...innerBlocksProps} />
}

export default Save
