// StorageInterface — Chrome Storage API wrapper
// 未来可通过实现相同接口切换为 REST API 后端

// 北京时间格式化工具（ES5 兼容）
var BeijingTime = {
  now: function() {
    return BeijingTime.format(new Date());
  },
  format: function(date) {
    var d = date ? new Date(date) : new Date();
    var utc = d.getTime() + (d.getTimezoneOffset() * 60000);
    var bj = new Date(utc + (8 * 3600000));
    var y = bj.getFullYear();
    var mo = ('0' + (bj.getMonth() + 1)).slice(-2);
    var da = ('0' + bj.getDate()).slice(-2);
    var h = ('0' + bj.getHours()).slice(-2);
    var mi = ('0' + bj.getMinutes()).slice(-2);
    var s = ('0' + bj.getSeconds()).slice(-2);
    return y + '-' + mo + '-' + da + ' ' + h + ':' + mi + ':' + s;
  }
};

const Storage = {

  // === Products ===

  async getAll() {
    const result = await chrome.storage.local.get(['products']);
    return result.products || [];
  },

  async add(product) {
    var products = await this.getAll();

    // 检查是否已有同 URL + 同平台的商品，构建 priceHistory
    var priceHistory = [];
    var existingIndex = -1;
    for (var i = 0; i < products.length; i++) {
      if (products[i].url === product.url && products[i].platform === product.platform) {
        existingIndex = i;
        break;
      }
    }

    if (existingIndex !== -1) {
      var oldProduct = products[existingIndex];
      // 继承旧商品的 priceHistory
      if (oldProduct.priceHistory && oldProduct.priceHistory.length > 0) {
        priceHistory = oldProduct.priceHistory.slice();
      }
      // 把旧价格追加到历史（使用北京时间）
      var historyDate = oldProduct.capturedAt ? BeijingTime.format(oldProduct.capturedAt) : BeijingTime.now();
      priceHistory.push({ price: oldProduct.finalPrice, date: historyDate });
      // 继承旧商品的 groupId（如果有）
      if (!product.groupId && oldProduct.groupId) {
        product.groupId = oldProduct.groupId;
      }
      // 移除旧记录
      products.splice(existingIndex, 1);
    }

    product.id = crypto.randomUUID();
    product.capturedAt = BeijingTime.now();
    product.notes = product.notes || '';
    product.groupId = product.groupId || null;
    product.priceHistory = priceHistory;
    products.push(product);
    await chrome.storage.local.set({ products });
    return product;
  },

  async update(id, updates) {
    const products = await this.getAll();
    const index = products.findIndex(p => p.id === id);
    if (index === -1) throw new Error('Product ' + id + ' not found');
    // 确保 priceHistory 不被意外覆盖（除非明确传入）
    var existing = products[index];
    var merged = {};
    var keys = Object.keys(existing);
    for (var i = 0; i < keys.length; i++) { merged[keys[i]] = existing[keys[i]]; }
    var updateKeys = Object.keys(updates);
    for (var j = 0; j < updateKeys.length; j++) { merged[updateKeys[j]] = updates[updateKeys[j]]; }
    // 确保 priceHistory 始终是数组
    if (!Array.isArray(merged.priceHistory)) {
      merged.priceHistory = [];
    }
    products[index] = merged;
    await chrome.storage.local.set({ products });
    return products[index];
  },

  async delete(id) {
    const products = await this.getAll();
    const filtered = products.filter(p => p.id !== id);
    await chrome.storage.local.set({ products: filtered });
  },

  // === Compare Groups ===

  async getGroups() {
    const result = await chrome.storage.local.get(['groups']);
    return result.groups || [];
  },

  async saveGroup(group) {
    const groups = await this.getGroups();
    const index = groups.findIndex(g => g.id === group.id);
    if (index >= 0) {
      groups[index] = group;
    } else {
      group.id = crypto.randomUUID();
      group.createdAt = BeijingTime.now();
      groups.push(group);
    }
    await chrome.storage.local.set({ groups });
    return group;
  },

  async deleteGroup(id) {
    const groups = await this.getGroups();
    const filtered = groups.filter(g => g.id !== id);
    await chrome.storage.local.set({ groups: filtered });
  },

  // === Import / Export ===

  async exportJSON() {
    const products = await this.getAll();
    const groups = await this.getGroups();
    return JSON.stringify({ products, groups }, null, 2);
  },

  async importJSON(json) {
    const data = JSON.parse(json);
    if (!data.products || !Array.isArray(data.products)) {
      throw new Error('无效的数据格式：缺少 products 数组');
    }
    const VALID_PLATFORMS = ['jd', 'taobao', 'pdd'];
    let skipped = 0;
    const validProducts = data.products.filter(function(p) {
      if (typeof p.id !== 'string' || !p.id) { skipped++; return false; }
      if (VALID_PLATFORMS.indexOf(p.platform) === -1) { skipped++; return false; }
      if (typeof p.name !== 'string' || !p.name.trim()) { skipped++; return false; }
      if (typeof p.listPrice !== 'number' || p.listPrice < 0) { skipped++; return false; }
      if (!Array.isArray(p.discounts)) { skipped++; return false; }
      return true;
    });
    await chrome.storage.local.set({
      products: validProducts,
      groups: data.groups || []
    });
    return skipped;
  }
};
