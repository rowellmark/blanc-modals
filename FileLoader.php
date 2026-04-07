<?php
/**
 * Simple file autoloader for the Blanc Modals plugin.
 *
 * @package Blanc\Modals
 */

namespace Blanc\Modals;

/**
 * Loads PHP files from the plugin directory by relative path.
 */
class FileLoader
{
    /**
     * Require each file once, resolved relative to BLANC_MODALS_DIR.
     *
     * @param string[] $file_names Relative paths (without .php extension).
     */
    public function load_files($file_names = [])
    {
        foreach ($file_names as $file_name) {
            $path = BLANC_MODALS_DIR . $file_name . '.php';
            if (file_exists($path)) {
                require_once $path;
            }
        }
    }
}
