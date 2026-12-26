<?php

// Roteador do servidor local: entrega os arquivos de public/ e manda o resto para o Laravel.
$publico = dirname(__DIR__).'/app/public';
$uri = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/');

if ($uri !== '/' && is_file($publico.$uri)) {
    return false;
}

$_SERVER['SCRIPT_FILENAME'] = $publico.'/index.php';
$_SERVER['SCRIPT_NAME'] = '/index.php';
$_SERVER['PHP_SELF'] = '/index.php';

require $publico.'/index.php';
