{php}$furllIsGoodsIframe = request()->param('view_html') === 'goods_iframe' && strpos((string)($themes_cart ?? ''), 'FurLLV10') !== false;{/php}{if !$furllIsGoodsIframe}
</body>
</html>{/if}
