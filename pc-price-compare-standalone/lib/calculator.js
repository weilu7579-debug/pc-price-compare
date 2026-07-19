// 优惠计算引擎 — 到手价计算、排序、最低价查找

const Calculator = {

  /**
   * 计算单件商品的到手价
   * @param {Object} product — 含 listPrice 和 discounts 数组
   * @returns {number} 到手价（不小于 0）
   */
  calcFinalPrice(product) {
    const totalDiscount = product.discounts
      .filter(function(d) { return d.active !== false; })
      .reduce(function(sum, d) { return sum + d.amount; }, 0);
    return Math.max(0, product.listPrice - totalDiscount);
  },

  /**
   * 重新计算并返回更新后的 product（含 finalPrice）
   * @param {Object} product
   * @returns {Object}
   */
  recalc(product) {
    const discountsCopy = product.discounts.map(function(d) {
      return Object.assign({}, d);
    });
    return Object.assign({}, product, {
      discounts: discountsCopy,
      finalPrice: this.calcFinalPrice(product)
    });
  },

  /**
   * 格式化价格为显示字符串
   * @param {number} price
   * @returns {string} e.g. "¥2,299.00"
   */
  formatPrice(price) {
    return '¥' + price.toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  },

  /**
   * 按到手价升序排列（不影响原数组）
   * @param {Object[]} products
   * @returns {Object[]}
   */
  sortByPrice(products) {
    return products.slice().sort(function(a, b) {
      return a.finalPrice - b.finalPrice;
    });
  },

  /**
   * 找出最低价商品
   * @param {Object[]} products
   * @returns {Object|null}
   */
  findCheapest(products) {
    if (!products.length) return null;
    return this.sortByPrice(products)[0];
  }
};
