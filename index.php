<?php
/**
 * Plugin Name: BuildForUser Modals
 * Description: Create and manage popup modals, exit intent popups, and floating forms with template support.
 * Version: 1.0.0
 * Author: Rowell Mark Blanca
 * Author URI: https://www.rowellblanca.dev/
 * Text Domain: buildforuser-modals
 */

namespace BuildForUser\Modals;

if (! defined('ABSPATH')) {
    exit;
}

/** @var string Full URL to the plugin directory (with trailing slash). */
define('BUILDFORUSER_MODALS_URL', plugin_dir_url(__FILE__));

/** @var string Absolute filesystem path to the plugin directory (with trailing separator). */
define('BUILDFORUSER_MODALS_DIR', realpath(plugin_dir_path(__FILE__)) . DIRECTORY_SEPARATOR);

/** @var string Full URL to the assets/ directory. */
define('BUILDFORUSER_MODALS_ASSETS', BUILDFORUSER_MODALS_URL . 'assets/');

// Legacy compatibility fallbacks
if (!defined('BLANC_MODALS_URL')) {
    define('BLANC_MODALS_URL', BUILDFORUSER_MODALS_URL);
}
if (!defined('BLANC_MODALS_DIR')) {
    define('BLANC_MODALS_DIR', BUILDFORUSER_MODALS_DIR);
}
if (!defined('BLANC_MODALS_ASSETS')) {
    define('BLANC_MODALS_ASSETS', BUILDFORUSER_MODALS_ASSETS);
}

require 'FileLoader.php';

// Register autoloader fallback compatibility for legacy namespace Blanc\Modals\...
spl_autoload_register(function ($class) {
    $legacy_prefix = 'Blanc\\Modals\\';
    $modern_prefix = 'BuildForUser\\Modals\\';
    
    if (strpos($class, $legacy_prefix) === 0) {
        $relative = substr($class, strlen($legacy_prefix));
        $modern_class = $modern_prefix . $relative;
        if (!class_exists($class, false) && class_exists($modern_class)) {
            class_alias($modern_class, $class);
        }
    }
});

$fileLoader = new FileLoader();

$fileLoader->load_files([
    'app' . DIRECTORY_SEPARATOR . 'App',
    'app' . DIRECTORY_SEPARATOR . 'post-type' . DIRECTORY_SEPARATOR . 'post-type',
    'app' . DIRECTORY_SEPARATOR . 'Helpers' . DIRECTORY_SEPARATOR . 'helpers',
    'app' . DIRECTORY_SEPARATOR . 'Controllers' . DIRECTORY_SEPARATOR . 'AdminController',
    'app' . DIRECTORY_SEPARATOR . 'Controllers' . DIRECTORY_SEPARATOR . 'FrontendController',
]);

/** Bootstrap the main application class. */
$app = new App\App(__FILE__);


