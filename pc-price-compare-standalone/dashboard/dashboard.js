// Dashboard — 比价主页面

var products = [];
var groups = [];

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

document.addEventListener('DOMContentLoaded', function() {
  loadData().then(function() { renderAll(); });

  document.getElementById('createGroup').onclick = createGroup;
  document.getElementById('manualEntry').onclick = openManualEntry;
  document.getElementById('exportBtn').onclick = exportData;
  document.getElementById('importBtn').onclick = importData;

  if (location.hash === '#manual') {
    openManualEntry();
    location.hash = '';
  }

  document.addEventListener('click', function(e) {
    var el = e.target;
    while (el && !el.getAttribute('data-action')) {
      el = el.parentElement;
    }
    if (!el) return;
    var action = el.getAttribute('data-action');
    if (action === 'deleteProduct') {
      deleteProduct(el.getAttribute('data-product-id'));
    } else if (action === 'deleteGroup') {
      deleteGroup(el.getAttribute('data-group-id'));
    } else if (action === 'removeFromGroup') {
      removeFromGroup(el.getAttribute('data-group-id'), el.getAttribute('data-product-id'));
    } else if (action === 'toggleHistory') {
      var historyDiv = document.getElementById('history-' + el.getAttribute('data-product-id'));
      if (historyDiv) {
        historyDiv.style.display = historyDiv.style.display === 'none' ? 'block' : 'none';
      }
    }
  });
});

function loadData() {
  return Promise.all([Storage.getAll(), Storage.getGroups()]).then(function(results) {
    products = results[0];
    groups = results[1];
  });
}

function refresh() {
  loadData().then(function() { renderAll(); });
}

function renderAll() {
  renderGroups();
  renderProducts();
}

function platformLabel(platform) {
  var map = { jd: '🐶 京东', taobao: '🐱 淘宝', pdd: '📦 拼多多' };
  return map[platform] || platform;
}

function fmt(price) {
  return typeof Calculator !== 'undefined' ? Calculator.formatPrice(price) : '¥' + price.toFixed(2);
}

function fmtDiff(price) {
  // 格式化差额（不带负号，外部加箭头）
  return typeof Calculator !== 'undefined' ? Calculator.formatPrice(Math.abs(price)) : '¥' + Math.abs(price).toFixed(2);
}

function getPriceTrend(product) {
  if (!product.priceHistory || product.priceHistory.length === 0) {
    return { text: '首次记录', cls: 'dim', hasHistory: false, diff: 0 };
  }
  var lastHistory = product.priceHistory[product.priceHistory.length - 1];
  var diff = product.finalPrice - lastHistory.price;
  if (diff < -0.005) {
    return { text: '📉 -' + fmtDiff(diff), cls: 'green', hasHistory: true, diff: diff };
  } else if (diff > 0.005) {
    return { text: '📈 +' + fmtDiff(diff), cls: 'red', hasHistory: true, diff: diff };
  } else {
    return { text: '➡ 持平', cls: 'dim', hasHistory: true, diff: 0 };
  }
}

function formatHistoryDate(dateStr) {
  // dateStr 格式: "2026-07-19 16:00:00" (北京时间)
  if (!dateStr || dateStr.length < 16) return '未知日期';
  return dateStr.slice(5, 16); // "07-19 16:00"
}

function buildHistoryList(product) {
  if (!product.priceHistory || product.priceHistory.length === 0) {
    return '';
  }
  var items = '';
  for (var i = product.priceHistory.length - 1; i >= 0; i--) {
    var h = product.priceHistory[i];
    var dateStr = formatHistoryDate(h.date);
    items += '<div class="history-item">' + dateStr + ' — ' + fmt(h.price) + '</div>';
  }
  return '<div class="history-list" style="display:none;" id="history-' + product.id + '">'
    + '<div class="history-title">历史价格（北京时间）</div>'
    + items
    + '</div>';
}

// === 比价组 ===

function renderGroups() {
  var container = document.getElementById('groupsList');
  if (groups.length === 0) {
    container.innerHTML = '<p class="empty">还没有比价组。在下方商品列表中选几个同类商品创建一个吧。</p>';
    return;
  }

  container.innerHTML = groups.map(function(group) {
    var groupProducts = products.filter(function(p) { return group.productIds.indexOf(p.id) !== -1; });
    var sorted = typeof Calculator !== 'undefined'
      ? Calculator.sortByPrice(groupProducts) : groupProducts;
    var cheapest = typeof Calculator !== 'undefined'
      ? Calculator.findCheapest(groupProducts) : (sorted[0] || null);

    var rows = sorted.map(function(p) {
      var isCheapest = cheapest && p.id === cheapest.id;
      var discHtml = '';
      if (p.discounts.length === 0) {
        discHtml = '<span class="dim">无</span>';
      } else {
        for (var i = 0; i < p.discounts.length; i++) {
          var d = p.discounts[i];
          discHtml += '<div class="discount-item' + (d.active === false ? ' inactive' : '') + '">'
            + escapeHtml(d.label) + ' <span class="green">-¥' + d.amount + '</span></div>';
        }
      }

      // 紧凑价格趋势（比价组）
      var trendCompact = '';
      if (p.priceHistory && p.priceHistory.length > 0) {
        var lastH = p.priceHistory[p.priceHistory.length - 1];
        var d = p.finalPrice - lastH.price;
        if (d < -0.005) {
          trendCompact = ' <span class="green" style="font-size:11px;">▼' + fmtDiff(d) + '</span>';
        } else if (d > 0.005) {
          trendCompact = ' <span class="red" style="font-size:11px;">▲' + fmtDiff(d) + '</span>';
        } else {
          trendCompact = ' <span class="dim" style="font-size:11px;">持平</span>';
        }
      }

      return '<tr class="' + (isCheapest ? 'cheapest' : '') + '">'
        + '<td class="name-cell" title="' + escapeHtml(p.name) + '">' + escapeHtml(p.name)
          + (p.notes ? '<div class="notes">📝 ' + escapeHtml(p.notes) + '</div>' : '') + '</td>'
        + '<td>' + platformLabel(p.platform) + '</td>'
        + '<td class="price">' + fmt(p.finalPrice) + trendCompact + '</td>'
        + '<td>' + discHtml + '</td>'
        + '<td><a href="' + p.url + '" target="_blank" class="link">去购买 →</a></td>'
        + '<td><button class="btn small danger" data-action="removeFromGroup" data-group-id="' + escapeHtml(group.id) + '" data-product-id="' + escapeHtml(p.id) + '">移出</button></td>'
        + '</tr>';
    });

    return '<div class="group-card">'
      + '<div class="group-header">'
        + '<h3>' + escapeHtml(group.name) + '</h3>'
        + '<span class="group-count">' + groupProducts.length + ' 个商品</span>'
        + '<button class="btn small danger" data-action="deleteGroup" data-group-id="' + escapeHtml(group.id) + '">删除组</button>'
      + '</div>'
      + '<table class="group-table"><thead><tr><th>商品</th><th>平台</th><th>到手价</th><th>优惠拆解</th><th>链接</th><th>移出</th></tr></thead><tbody>'
      + rows.join('') + '</tbody></table>'
      + '</div>';
  }).join('');
}

// === 商品列表 ===

function renderProducts() {
  document.getElementById('productCount').textContent = products.length;
  var tbody = document.getElementById('productsBody');

  if (products.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty">暂无商品。去京东/淘宝/拼多多逛逛吧！</td></tr>';
    return;
  }

  var sorted = products.slice().reverse();

  tbody.innerHTML = sorted.map(function(p) {
    var discHtml = '';
    if (p.discounts.length === 0) {
      discHtml = '<span class="dim">无</span>';
    } else {
      for (var i = 0; i < p.discounts.length; i++) {
        var d = p.discounts[i];
        discHtml += '<div class="discount-item' + (d.active === false ? ' inactive' : '') + '">'
          + escapeHtml(d.label) + ' <span class="green">-¥' + d.amount + '</span></div>';
      }
    }

    var groupName = '';
    if (p.groupId) {
      var g = groups.filter(function(g) { return g.id === p.groupId; })[0];
      groupName = g ? g.name : '—';
    } else {
      groupName = '<span class="dim">未分组</span>';
    }

    var trend = getPriceTrend(p);
    var historyHtml = buildHistoryList(p);
    var trendCell = '<td class="trend-cell">'
      + '<span class="trend-toggle ' + trend.cls + '" data-action="toggleHistory" data-product-id="' + escapeHtml(p.id) + '" style="cursor:pointer;">'
      + trend.text + '</span>'
      + historyHtml
      + '</td>';

    return '<tr>'
      + '<td class="name-cell" title="' + escapeHtml(p.name) + '">' + escapeHtml(p.name)
        + (p.notes ? '<div class="notes">📝 ' + escapeHtml(p.notes) + '</div>' : '') + '</td>'
      + '<td>' + platformLabel(p.platform) + '</td>'
      + '<td>' + fmt(p.listPrice) + '</td>'
      + '<td>' + discHtml + '</td>'
      + '<td class="price">' + fmt(p.finalPrice) + '</td>'
      + trendCell
      + '<td>' + groupName + '</td>'
      + '<td><button class="btn small danger" data-action="deleteProduct" data-product-id="' + escapeHtml(p.id) + '">删除</button></td>'
      + '</tr>';
  }).join('');
}

// === 操作 ===

function createGroup() {
  var ungrouped = products.filter(function(p) { return !p.groupId; });
  if (ungrouped.length === 0) {
    alert('没有可加入比价组的商品。请先去电商平台收集商品。');
    return;
  }

  var name = prompt('比价组名称（如 "RTX 4070 Ti"）：');
  if (!name) return;

  var list = '';
  for (var i = 0; i < ungrouped.length; i++) {
    var p = ungrouped[i];
    list += (i + 1) + '. [' + platformLabel(p.platform) + '] ' + p.name + ' — ' + fmt(p.finalPrice) + '\n';
  }
  var input = prompt('输入要加入的商品序号（逗号分隔，如 1,3,5）：\n\n' + list);
  if (!input) return;

  var indices = input.split(',').map(function(s) { return parseInt(s.trim(), 10) - 1; });
  var selected = [];
  for (var j = 0; j < indices.length; j++) {
    if (indices[j] >= 0 && indices[j] < ungrouped.length) {
      selected.push(ungrouped[indices[j]]);
    }
  }

  if (selected.length === 0) { alert('未选择任何商品。'); return; }

  var group = { name: name, productIds: selected.map(function(p) { return p.id; }) };
  Storage.saveGroup(group).then(function(savedGroup) {
    var updates = selected.map(function(p) {
      return Storage.update(p.id, { groupId: savedGroup.id });
    });
    return Promise.all(updates);
  }).then(function() { refresh(); });
}

function deleteGroup(id) {
  if (!confirm('确定删除此比价组？（商品不会被删除）')) return;
  var group = groups.filter(function(g) { return g.id === id; })[0];
  var updates = [];
  if (group) {
    for (var i = 0; i < group.productIds.length; i++) {
      updates.push(Storage.update(group.productIds[i], { groupId: null }));
    }
  }
  Promise.all(updates).then(function() {
    return Storage.deleteGroup(id);
  }).then(function() { refresh(); });
}

function removeFromGroup(groupId, productId) {
  var group = groups.filter(function(g) { return g.id === groupId; })[0];
  if (!group) return;
  group.productIds = group.productIds.filter(function(id) { return id !== productId; });
  Storage.saveGroup(group).then(function() {
    return Storage.update(productId, { groupId: null });
  }).then(function() { refresh(); });
}

function deleteProduct(id) {
  if (!confirm('确定删除此商品？')) return;
  var product = products.filter(function(p) { return p.id === id; })[0];
  var promise = Promise.resolve();
  if (product && product.groupId) {
    var group = groups.filter(function(g) { return g.id === product.groupId; })[0];
    if (group) {
      group.productIds = group.productIds.filter(function(pid) { return pid !== id; });
      promise = Storage.saveGroup(group);
    }
  }
  promise.then(function() {
    return Storage.delete(id);
  }).then(function() { refresh(); });
}

// === 导入导出 ===

function exportData() {
  Storage.exportJSON().then(function(json) {
    var blob = new Blob([json], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'pc-compare-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    URL.revokeObjectURL(url);
  });
}

function importData() {
  var input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = function(e) {
    var file = e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function(ev) {
      Storage.importJSON(ev.target.result).then(function(skipped) {
        refresh();
        var msg = '✅ 导入成功！';
        if (skipped > 0) {
          msg += '（跳过 ' + skipped + ' 条无效记录）';
        }
        alert(msg);
      }).catch(function(err) {
        alert('❌ 导入失败：' + err.message);
      });
    };
    reader.readAsText(file);
  };
  input.click();
}

// === 手动录入 ===

function openManualEntry() {
  var existing = document.getElementById('manualModal');
  if (existing) existing.parentNode.removeChild(existing);

  var overlay = document.createElement('div');
  overlay.id = 'manualModal';
  overlay.className = 'modal-overlay';
  overlay.onclick = function(e) {
    if (e.target === overlay) closeManualEntry();
  };

  var card = document.createElement('div');
  card.className = 'modal-card';

  var html = '<h2>✏️ 手动录入</h2>';
  html += '<div class="form-group">';
  html += '<label>商品名称 <span class="required">*</span></label>';
  html += '<input type="text" id="mfName" required placeholder="如：RTX 4070 Ti SUPER">';
  html += '</div>';

  html += '<div class="form-group">';
  html += '<label>平台 <span class="required">*</span></label>';
  html += '<select id="mfPlatform" required>';
  html += '<option value="">请选择平台</option>';
  html += '<option value="jd">🐶 京东</option>';
  html += '<option value="taobao">🐱 淘宝</option>';
  html += '<option value="pdd">📦 拼多多</option>';
  html += '</select>';
  html += '</div>';

  html += '<div class="form-group">';
  html += '<label>标价（元） <span class="required">*</span></label>';
  html += '<input type="number" id="mfListPrice" required step="0.01" min="0" placeholder="0.00">';
  html += '</div>';

  html += '<div class="form-group">';
  html += '<label>优惠</label>';
  html += '<div id="mfDiscounts"></div>';
  html += '<button type="button" id="mfAddDiscount" class="btn small">+ 添加优惠</button>';
  html += '</div>';

  html += '<div class="form-group">';
  html += '<label>备注</label>';
  html += '<input type="text" id="mfNotes" placeholder="选填">';
  html += '</div>';

  html += '<div class="form-group">';
  html += '<div id="mfPreview" class="final-preview">到手价：¥0.00</div>';
  html += '</div>';

  html += '<div class="modal-actions">';
  html += '<button type="button" id="mfCancel" class="btn">取消</button>';
  html += '<button type="button" id="mfSubmit" class="btn primary">✅ 提交</button>';
  html += '</div>';

  card.innerHTML = html;
  overlay.appendChild(card);
  document.body.appendChild(overlay);

  document.getElementById('mfCancel').onclick = closeManualEntry;
  document.getElementById('mfSubmit').onclick = submitManualEntry;
  document.getElementById('mfAddDiscount').onclick = function() { addDiscountRow(); };
  document.getElementById('mfListPrice').oninput = updateManualPreview;

  updateManualPreview();
}

function closeManualEntry() {
  var modal = document.getElementById('manualModal');
  if (modal) modal.parentNode.removeChild(modal);
}

function addDiscountRow(label, amount) {
  var container = document.getElementById('mfDiscounts');
  var row = document.createElement('div');
  row.className = 'discount-row';

  var labelHtml = '<input type="text" class="disc-label" placeholder="描述（如：满减券）"';
  if (label) labelHtml += ' value="' + escapeHtml(label) + '"';
  labelHtml += '>';

  var amountHtml = '<input type="number" class="disc-amount" placeholder="金额" step="0.01" min="0"';
  if (amount !== undefined) amountHtml += ' value="' + amount + '"';
  amountHtml += '>';

  row.innerHTML = labelHtml + amountHtml + '<button type="button" class="btn small danger disc-remove">✕</button>';

  row.querySelector('.disc-amount').oninput = updateManualPreview;
  row.querySelector('.disc-remove').onclick = function() {
    row.parentNode.removeChild(row);
    updateManualPreview();
  };

  container.appendChild(row);
}

function updateManualPreview() {
  var listPrice = parseFloat(document.getElementById('mfListPrice').value) || 0;
  var totalDiscount = getTotalDiscount();
  var finalPrice = listPrice - totalDiscount;
  if (finalPrice < 0) finalPrice = 0;
  document.getElementById('mfPreview').textContent = '到手价：¥' + finalPrice.toFixed(2);
}

function getDiscounts() {
  var rows = document.querySelectorAll('#mfDiscounts .discount-row');
  var discounts = [];
  for (var i = 0; i < rows.length; i++) {
    var labelInput = rows[i].querySelector('.disc-label');
    var amountInput = rows[i].querySelector('.disc-amount');
    var label = labelInput ? labelInput.value.trim() : '';
    var amount = amountInput ? (parseFloat(amountInput.value) || 0) : 0;
    if (label && amount > 0) {
      discounts.push({ label: label, amount: amount });
    }
  }
  return discounts;
}

function getTotalDiscount() {
  var discounts = getDiscounts();
  var total = 0;
  for (var i = 0; i < discounts.length; i++) {
    total += discounts[i].amount;
  }
  return total;
}

function submitManualEntry() {
  var name = document.getElementById('mfName').value.trim();
  var platform = document.getElementById('mfPlatform').value;
  var listPrice = parseFloat(document.getElementById('mfListPrice').value);

  if (!name) {
    alert('请输入商品名称');
    return;
  }
  if (!platform) {
    alert('请选择平台');
    return;
  }
  if (isNaN(listPrice) || listPrice < 0) {
    alert('请输入有效的标价');
    return;
  }

  var discounts = getDiscounts();
  var totalDiscount = getTotalDiscount();
  var finalPrice = listPrice - totalDiscount;
  if (finalPrice < 0) finalPrice = 0;
  var notes = document.getElementById('mfNotes').value.trim();

  var product = {
    name: name,
    platform: platform,
    listPrice: listPrice,
    discounts: discounts,
    finalPrice: finalPrice,
    url: 'manual',
    notes: notes
  };

  Storage.add(product).then(function() {
    closeManualEntry();
    refresh();
  });
}
