<?php
/**
 * Simple file autoloader for the Blanc Modals plugin.
 *
 * @package Blanc\Modals
 */

namespace BuildForUser\Modals;

if (! defined('ABSPATH')) {
    exit;
}

/**
 * Secure file loader for the BuildForUser Modals plugin.
 *
 * Implements strict path validation, directory boundary confinement,
 * null-byte rejection, and path traversal prevention.
 */
class FileLoader
{
    /** @var string Canonical base directory path. */
    private $base_dir;

    public function __construct()
    {
        $this->base_dir = wp_normalize_path(realpath(BUILDFORUSER_MODALS_DIR));
    }

    /**
     * Require each file safely, strictly confined within the plugin directory.
     *
     * @param string[] $file_names Relative paths (without .php extension).
     * @return void
     */
    public function load_files($file_names = [])
    {
        if (! is_array($file_names)) {
            return;
        }

        foreach ($file_names as $file_name) {
            $this->load_file($file_name);
        }
    }

    /**
     * Safely load a single PHP file with defensive security checks.
     *
     * @param string $relative_path Relative path without .php extension.
     * @return bool True if loaded successfully, false otherwise.
     */
    public function load_file($relative_path)
    {
        if (! is_string($relative_path) || trim($relative_path) === '') {
            return false;
        }

        // 1. Null-byte rejection
        if (strpos($relative_path, "\0") !== false) {
            return false;
        }

        // 2. Reject stream wrappers or protocols (e.g. phar://, php://, file://, data:)
        if (preg_match('/^[a-zA-Z0-9]+:\/\//', $relative_path)) {
            return false;
        }

        // 3. Reject directory traversal attempts (.. or // or \\)
        if (strpos($relative_path, '..') !== false) {
            return false;
        }

        // 4. Validate character set: allow only alphanumeric characters, slashes, hyphens, and underscores
        if (preg_match('/[^a-zA-Z0-9_\-\/\\\\]/', $relative_path)) {
            return false;
        }

        // 5. Restrict allowed subdirectories (only load within app/)
        $normalized_rel = wp_normalize_path($relative_path);
        if (strpos($normalized_rel, 'app/') !== 0) {
            return false;
        }

        // 6. Build the target absolute path
        $target_path = BUILDFORUSER_MODALS_DIR . ltrim($relative_path, '/\\') . '.php';

        // 7. Verify file existence before realpath to avoid null returns on missing files
        if (! file_exists($target_path) || ! is_file($target_path) || ! is_readable($target_path)) {
            return false;
        }

        // 8. Canonical boundary check: target must strictly reside within the plugin base directory
        $real_target = wp_normalize_path(realpath($target_path));
        if ($real_target === false || strpos($real_target, $this->base_dir . '/') !== 0) {
            return false;
        }

        // 9. Enforce .php extension
        if (substr($real_target, -4) !== '.php') {
            return false;
        }

        require_once $real_target;
        return true;
    }
}
