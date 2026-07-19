// 淘宝商品页解析器

var TaobaoParser = {
  platform: 'taobao',

  parse: BaseParser.parse,

  _getName: function(doc) {
    // 淘宝页面标题格式稳定："商品名-淘宝网"，直接取 title 最可靠
    var name = doc.title;
    // 去掉尾部平台后缀
    name = name.replace(/\s*[-–—|]\s*(淘宝网|天猫|淘宝|TMALL).*$/i, '');
    return name.trim();
  },

  _getPrice: function(doc) {
    // 淘宝用 CSS Modules，class 名含随机后缀。用属性选择器模糊匹配。
    var selectors = [
      '[class*="normalPrice"]',
      '[class*="highlightPrice"]',
      '[class*="priceWrap"]',
      '[class*="price"] span',
      '.tb-rmb-num',
      '.tm-price .price',
      '#J_StrPrice .tb-rmb-num'
    ];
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

    // 淘宝优惠信息 — 模糊匹配 class 名
    doc.querySelectorAll([
      '#J_PromoBox [class*="item"]',
      '[class*="coupon"]',
      '[class*="promo"]',
      '[class*="sku"] [class*="优惠"]',
      '[class*="activity"]'
    ].join(', ')).forEach(function(el) {
      var text = el.textContent.trim();
      // 过滤太长的文本（可能是描述段落）
      if (text.length > 120) return;
      var amount = BaseParser._extractAmount(text);
      if (amount > 0) {
        discounts.push({
          type: text.indexOf('券') !== -1 ? '优惠券' : '满减',
          label: text.substring(0, 80),
          amount: amount,
          active: true
        });
      }
    });

    // 88VIP / 会员折扣
    var listPrice = this._getPrice(doc);
    var vipEl = doc.querySelector('[class*="member"], [class*="vip"], [class*="88VIP"]');
    if (vipEl && listPrice > 0) {
      var num = parseFloat(vipEl.textContent.replace(/[^\d.]/g, ''));
      if (num > 0 && num < listPrice) {
        discounts.push({ type: '会员价', label: '会员折扣', amount: listPrice - num, active: true });
      }
    }

    return discounts;
  },
};

if (typeof ParserRegistry !== 'undefined') {
  ParserRegistry.register('taobao', TaobaoParser);
}
