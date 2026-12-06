{php}
$furllData = [
    'title'                    => '',
    'description'              => '',
    'template_catalog'         => 'clientarea',
    'themes'                   => 'pc/default',
    'public_themes'            => 'pc/default',
    'template_catalog_cart'    => 'cart',
    'themes_cart'              => 'pc/default',
    'clientarea_theme_color'   => isset($clientarea_theme_color) ? $clientarea_theme_color : 'default',
    'system_version'           => isset($system_version) ? $system_version : '',
    'addons'                   => isset($addons) ? $addons : [],
    'home_no_login_pages_json' => class_exists('app\common\logic\ClientareaGuestPageLogic') ? (new \app\common\logic\ClientareaGuestPageLogic())->templateJson() : '[]',
];
$furllData = assign_clientarea_lang_config($furllData);
$furllHeader = \think\facade\View::fetch(IDCSMART_ROOT . 'public/clientarea/template/pc/default/header.php', $furllData);
$furllFooter = \think\facade\View::fetch(IDCSMART_ROOT . 'public/clientarea/template/pc/default/footer.php', $furllData);
\think\facade\View::config(['view_path' => '../public/cart/template/pc/default/', 'view_suffix' => 'php']);
$furllPage = \think\facade\View::fetch('/goods_iframe', $furllData);
echo $furllHeader . $furllPage . $furllFooter;
{/php}
