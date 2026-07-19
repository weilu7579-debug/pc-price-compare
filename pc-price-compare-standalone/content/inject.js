// Content Script — 注入按钮 + 确认弹窗 + 保存到 Storage

(function() {
  'use strict';

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function waitForParsers(callback) {
    var attempts = 0;
    var check = setInterval(function() {
      attempts++;
      if (typeof ParserRegistry !== 'undefined' && typeof Storage !== 'undefined') {
        clearInterval(check);
        callback();
      }
      if (attempts > 50) {
        clearInterval(check);
      }
    }, 200);
  }

  function createButton() {
    var btn = document.createElement('div');
    btn.id = '__pc_compare_btn';
    btn.textContent = '🔍 加入比价';
    btn.style.cssText = [
      'position:fixed;bottom:30px;right:30px;z-index:99999;',
      'background:#1a73e8;color:#fff;padding:12px 20px;',
      'border-radius:24px;font-size:15px;cursor:pointer;',
      'box-shadow:0 4px 12px rgba(0,0,0,0.3);font-family:sans-serif;',
      'transition:transform 0.2s;user-select:none;'
    ].join('');
    btn.onmouseenter = function() { btn.style.transform = 'scale(1.05)'; };
    btn.onmouseleave = function() { btn.style.transform = 'scale(1)'; };
    btn.onclick = showConfirmDialog;
    document.body.appendChild(btn);
  }

  function showConfirmDialog() {
    var product = ParserRegistry.parseCurrentPage();

    // 诊断日志（失败时输出到 Console，在扩展 Context 下可见）
    if (!product || product.listPrice === 0) {
      var diag = {
        平台: ParserRegistry.detectPlatform(location.href),
        解析结果: product,
        页面URL: location.href,
        页面标题: document.title,
        所有H1: (function() {
          var hs = document.querySelectorAll('h1');
          var r = [];
          for (var i = 0; i < Math.min(hs.length, 5); i++) r.push(hs[i].textContent.trim().substring(0, 100));
          return r;
        })(),
        含价格元素: (function() {
          var all = document.querySelectorAll('[class*="price"], [class*="Price"]');
          var r = [];
          for (var i = 0; i < Math.min(all.length, 10); i++) {
            var txt = all[i].textContent.trim().substring(0, 80);
            if (txt && /\d/.test(txt)) r.push('.' + all[i].className.substring(0, 60) + ' => "' + txt + '"');
          }
          return r;
        })()
      };
      console.log('=== PC比价 解析失败诊断 ===');
      console.log(JSON.stringify(diag, null, 2));
      alert('未能解析到此页面商品信息。\n\n诊断数据已输出到 Console。\n请切换 Console 上下文到 "PC配件比价助手" 查看。');
      return;
    }

    if (typeof Calculator !== 'undefined') {
      product.finalPrice = Calculator.calcFinalPrice(product);
    }

    // 异步检查是否已有同 URL 商品，用于显示重复提示
    Storage.getAll().then(function(existingProducts) {
      var hasExisting = false;
      for (var i = 0; i < existingProducts.length; i++) {
        if (existingProducts[i].url === product.url) {
          hasExisting = true;
          break;
        }
      }

      var platformNames = { jd: '京东', taobao: '淘宝', pdd: '拼多多' };
      var pName = platformNames[product.platform] || product.platform;
      var formattedListPrice = typeof Calculator !== 'undefined'
        ? Calculator.formatPrice(product.listPrice) : product.listPrice;
      var formattedFinalPrice = typeof Calculator !== 'undefined'
        ? Calculator.formatPrice(product.finalPrice) : product.finalPrice;

      var discountHtml = '';
      if (product.discounts.length === 0) {
        discountHtml = '<span style="color:#999;font-size:13px;">未检测到优惠</span>';
      } else {
        for (var i2 = 0; i2 < product.discounts.length; i2++) {
          var d = product.discounts[i2];
          discountHtml += '<div style="font-size:13px;color:#2e7d32;margin:2px 0;" data-idx="' + i2 + '">' +
            '✅ ' + escapeHtml(d.label) + '（-¥' + d.amount + '）' +
            '<label style="cursor:pointer;margin-left:8px;color:#999;">' +
            '<input type="checkbox" checked data-idx="' + i2 + '"> 启用</label></div>';
        }
      }

      var duplicateNotice = '';
      if (hasExisting) {
        duplicateNotice = '<div style="background:#fff3cd;border:1px solid #ffc107;border-radius:8px;padding:10px 14px;margin-bottom:16px;font-size:13px;color:#856404;">' +
          '⚠️ 此商品已有价格记录，将更新当前价格并保留历史</div>';
      }

      var html = '<div id="__pc_overlay" style="position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:100000;display:flex;align-items:center;justify-content:center;">'
        + '<div style="background:#fff;border-radius:12px;padding:28px;max-width:480px;width:90%;max-height:80vh;overflow-y:auto;box-shadow:0 8px 32px rgba(0,0,0,0.2);font-family:sans-serif;">'
        + '<h3 style="margin:0 0 16px;font-size:18px;">📋 确认添加到比价清单</h3>'
        + duplicateNotice
        + '<div style="margin-bottom:12px;"><label style="font-size:13px;color:#666;">商品名称</label><div style="font-size:14px;font-weight:500;margin-top:4px;">' + escapeHtml(product.name) + '</div></div>'
        + '<div style="margin-bottom:12px;"><label style="font-size:13px;color:#666;">平台</label><div style="font-size:14px;margin-top:4px;">' + pName + '</div></div>'
        + '<div style="margin-bottom:12px;"><label style="font-size:13px;color:#666;">标价</label><div style="font-size:20px;font-weight:700;color:#e4393c;margin-top:4px;">' + formattedListPrice + '</div></div>'
        + '<div style="margin-bottom:12px;"><label style="font-size:13px;color:#666;">优惠明细</label><div id="__pc_discounts" style="margin-top:4px;">' + discountHtml + '</div></div>'
        + '<div style="margin-bottom:16px;padding:12px;background:#f5f5f5;border-radius:8px;"><label style="font-size:13px;color:#666;">预估到手价</label><div style="font-size:24px;font-weight:700;color:#e4393c;margin-top:4px;">' + formattedFinalPrice + '</div></div>'
        + '<div style="margin-bottom:16px;"><label style="font-size:13px;color:#666;">备注（可选）</label><input id="__pc_notes" type="text" placeholder="如：盒装/散片、店铺名" style="width:100%;padding:8px;border:1px solid #ddd;border-radius:6px;margin-top:4px;font-size:14px;box-sizing:border-box;"></div>'
        + '<div style="display:flex;gap:12px;justify-content:flex-end;"><button id="__pc_cancel" style="padding:10px 24px;border:1px solid #ddd;background:#fff;border-radius:8px;cursor:pointer;font-size:14px;">取消</button><button id="__pc_save" style="padding:10px 24px;border:none;background:#1a73e8;color:#fff;border-radius:8px;cursor:pointer;font-size:14px;font-weight:500;">✓ 加入比价清单</button></div>'
        + '</div></div>';

      var dialog = document.createElement('div');
      dialog.id = '__pc_compare_dialog';
      dialog.innerHTML = html;
      document.body.appendChild(dialog);

      document.getElementById('__pc_cancel').onclick = function() { dialog.remove(); };
      document.getElementById('__pc_overlay').onclick = function(e) {
        if (e.target.id === '__pc_overlay') dialog.remove();
      };

      document.getElementById('__pc_save').onclick = function() {
        var notes = document.getElementById('__pc_notes').value.trim();
        var checkboxes = dialog.querySelectorAll('#__pc_discounts input[type="checkbox"]');
        for (var k = 0; k < checkboxes.length; k++) {
          var idx = parseInt(checkboxes[k].getAttribute('data-idx'), 10);
          if (product.discounts[idx]) {
            product.discounts[idx].active = checkboxes[k].checked;
          }
        }
        if (typeof Calculator !== 'undefined') {
          product.finalPrice = Calculator.calcFinalPrice(product);
        }
        product.notes = notes;

        Storage.add(product).then(function() {
          dialog.remove();
          showToast('✅ 已加入比价清单！');
        }).catch(function(err) {
          alert('保存失败：' + err.message);
        });
      };
    });
  }

  function showToast(msg) {
    var toast = document.createElement('div');
    toast.textContent = msg;
    toast.style.cssText = [
      'position:fixed;top:20px;left:50%;transform:translateX(-50%);',
      'background:#333;color:#fff;padding:12px 24px;border-radius:8px;',
      'font-size:14px;z-index:100001;font-family:sans-serif;',
      'transition:opacity 0.5s;'
    ].join('');
    document.body.appendChild(toast);
    setTimeout(function() {
      toast.style.opacity = '0';
      setTimeout(function() { toast.remove(); }, 500);
    }, 2000);
  }

  waitForParsers(function() {
    createButton();
    console.log('[PC比价] 注入完成 — 平台:', ParserRegistry.detectPlatform(window.location.href));
  });
})();
