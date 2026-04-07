<?php
/**
 * Plugin Name: Blanc Modals
 * Description: Create and manage popup modals, exit intent popups, and floating forms with template support.
 * Version: 1.0.0
 * Author: Blanc
 */

namespace Blanc\Modals;

/** @var string Full URL to the plugin directory (with trailing slash). */
define('BLANC_MODALS_URL', plugin_dir_url(__FILE__));

/** @var string Absolute filesystem path to the plugin directory (with trailing separator). */
define('BLANC_MODALS_DIR', realpath(plugin_dir_path(__FILE__)) . DIRECTORY_SEPARATOR);

/** @var string Full URL to the assets/ directory. */
define('BLANC_MODALS_ASSETS', BLANC_MODALS_URL . 'assets/');

require 'FileLoader.php';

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


