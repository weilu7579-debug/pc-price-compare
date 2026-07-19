// 京东商品页解析器

var JDParser = {
  platform: 'jd',

  parse: BaseParser.parse,

  _getName: function(doc) {
    // 京东商品标题可能不在 .sku-name 中（新版页面）。优先用页面标题。
    var el = doc.querySelector('.sku-name, [class*="sku-name"], [class*="title-text"], [class*="master-title"]');
    if (el && el.textContent.trim().length > 5) {
      var n = el.textContent.trim();
      n = n.replace(/\s*[-–—|]\s*(京东|JD).*$/i, '');
      return n;
    }
    // 回退到页面标题
    var title = doc.title;
    // 去掉京东后缀："【行情 报价 价格 评测】-京东"
    title = title.replace(/\s*【[^】]*】.*$/, '').replace(/\s*[-–—|]\s*(京东|JD).*$/i, '');
    return title.trim() || doc.title;
  },

  _getPrice: function(doc) {
    // 京东新版页面用 product-price--main/product-price--value 等 CSS Modules class
    var selectors = [
      '.product-price--main',
      '.product-price--value',
      '[class*="product-price--main"]',
      '[class*="product-price--value"]',
      '.price .p-price span',
      '.summary-price .price',
      '#jd-price',
      '.p-price'
    ];
    for (var i = 0; i < selectors.length; i++) {
      var els = doc.querySelectorAll(selectors[i]);
      for (var j = 0; j < els.length; j++) {
        var txt = els[j].textContent.trim();
        if (txt && /[\d]/.test(txt) && txt.length < 30) {
          var num = parseFloat(txt.replace(/[^\d.]/g, ''));
          if (num > 0) return num;
        }
      }
    }
    return 0;
  },

  _getDiscounts: function(doc) {
    var discounts = [];

    // 满减/促销/优惠券 — 精确 + 模糊
    doc.querySelectorAll('.prom-msg, .promotion-item, .quan-item, .J-prom-msg, [class*="prom"], [class*="quan"], [class*="coupon"]').forEach(function(el) {
      var text = el.textContent.trim();
      if (text.length > 120) return;
      var amount = BaseParser._extractAmount(text);
      if (amount > 0) {
        discounts.push({ type: text.indexOf('券') !== -1 ? '优惠券' : '满减', label: text.substring(0, 80), amount: amount, active: true });
      }
    });

    // Plus 会员价
    var listPrice = this._getPrice(doc);
    var userPrice = doc.querySelector('.user-price, .vip-price, [class*="member"], [class*="vip"]');
    if (userPrice && listPrice > 0) {
      var num = parseFloat(userPrice.textContent.replace(/[^\d.]/g, ''));
      if (num > 0 && num < listPrice) {
        discounts.push({ type: '会员价', label: 'Plus会员价', amount: listPrice - num, active: true });
      }
    }

    return discounts;
  },
};

if (typeof ParserRegistry !== 'undefined') {
  ParserRegistry.register('jd', JDParser);
}
