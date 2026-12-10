<?php
declare(strict_types=1);

/**
 * Loads a class from its file the first time it is used, so files never need require lines.
 * Each class lives in a file with the same name in one of these folders.
 */
spl_autoload_register(function (string $class): void {
    foreach (['core', 'entities', 'repositories', 'services', 'controllers'] as $folder) {
        $file = __DIR__ . "/../$folder/$class.php";
        if (is_file($file)) {
            require $file;
            return;
        }
    }
});
