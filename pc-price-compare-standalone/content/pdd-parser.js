// 拼多多商品页解析器

var PDDParser = {
  platform: 'pdd',

  parse: BaseParser.parse,

  _getName: function(doc) {
    var el = doc.querySelector('.goods-name, h1[data-testid="goods-name"], .GoodsTitle-title');
    return el ? el.textContent.trim() : doc.title;
  },

  _getPrice: function(doc) {
    var selectors = ['.normal-price .price-num', '.goods-price .price', '[data-testid="goods-price"]', '.basic-price', '.PriceInfo-price'];
    for (var i = 0; i < selectors.length; i++) {
      var el = doc.querySelector(selectors[i]);
      if (el && el.textContent.trim()) {
        var num = parseFloat(el.textContent.replace(/[^\d.]/g, ''));
        if (num > 0) return num;
      }
    }
    return 0;
  },

  _getDiscounts: function(doc) {
    var discounts = [];

    doc.querySelectorAll('.goods-promotion, .promotion-tag, .coupon-tag, .activity-tag').forEach(function(el) {
      var text = el.textContent.trim();
      var amount = BaseParser._extractAmount(text);
      if (amount > 0) {
        discounts.push({
          type: text.indexOf('补贴') !== -1 ? '平台补贴' : '满减',
          label: text,
          amount: amount,
          active: true
        });
      }
    });

    return discounts;
  },
};

if (typeof ParserRegistry !== 'undefined') {
  ParserRegistry.register('pdd', PDDParser);
}
