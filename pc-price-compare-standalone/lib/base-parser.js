// 共享解析器基类 — 提取价格的通用逻辑

var BaseParser = {
  _extractAmount: function(text) {
    // 支持多种优惠文案：“满2000减150” / “直降100” / “券后减50” / “领券省200” / “立减30”
    var patterns = [
      /减(\d+(?:\.\d{1,2})?)/,
      /直降(\d+(?:\.\d{1,2})?)/,
      /省(\d+(?:\.\d{1,2})?)/,
      /便宜(\d+(?:\.\d{1,2})?)/,
      /补贴(\d+(?:\.\d{1,2})?)/
    ];
    for (var i = 0; i < patterns.length; i++) {
      var match = text.match(patterns[i]);
      if (match) return parseFloat(match[1]);
    }
    return 0;
  },

  parse: function(doc) {
    var name = this._getName(doc);
    var price = this._getPrice(doc);
    var discounts = this._getDiscounts(doc);

    return {
      platform: this.platform,
      name: name,
      listPrice: price,
      discounts: discounts,
      url: window.location.href
    };
  }
};
