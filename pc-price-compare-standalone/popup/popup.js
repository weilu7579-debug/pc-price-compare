// Popup — 轻量状态面板

document.addEventListener('DOMContentLoaded', function() {
  loadCount();

  document.getElementById('openDashboard').onclick = function() {
    chrome.tabs.create({ url: chrome.runtime.getURL('dashboard/dashboard.html') });
  };

  document.getElementById('manualEntry').onclick = function() {
    chrome.tabs.create({ url: chrome.runtime.getURL('dashboard/dashboard.html#manual') });
  };

  document.getElementById('exportBtn').onclick = function() {
    Storage.exportJSON().then(function(json) {
      var blob = new Blob([json], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'pc-compare-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      a.click();
      URL.revokeObjectURL(url);
    });
  };

  document.getElementById('importBtn').onclick = function() {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = function(e) {
      var file = e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function(ev) {
        Storage.importJSON(ev.target.result).then(function() {
          loadCount();
          alert('✅ 导入成功！');
        }).catch(function(err) {
          alert('❌ 导入失败：' + err.message);
        });
      };
      reader.readAsText(file);
    };
    input.click();
  };
});

function loadCount() {
  Storage.getAll().then(function(products) {
    document.getElementById('count').textContent = products.length;
  });
}
