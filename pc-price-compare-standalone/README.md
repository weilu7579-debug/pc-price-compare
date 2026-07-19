# PC配件比价助手

Chrome 扩展，一键抓取京东/淘宝/拼多多电脑配件价格，自动算优惠，找最低价。

## 安装

1. 打开 Chrome，地址栏输入 `chrome://extensions/`
2. 右上角开启「开发者模式」
3. 点击「加载已解压的扩展程序」
4. 选择本目录（`pc-price-compare/`）

## 使用

### 收集商品

1. 打开京东/淘宝/拼多多任意商品页
2. 右下角出现「🔍 加入比价」按钮
3. 点击确认 → 商品保存

### 比价

1. 点击扩展图标 →「📊 打开比价面板」
2. 点击「📁 新建比价组」→ 选几个同类商品
3. 自动排序，绿色高亮 = 最低价
4. 点击展开看每项优惠来源

### 导出/导入

- Popup 或 Dashboard 中点击「导出」→ 下载 JSON
- 点击「导入」→ 选择之前导出的 JSON 恢复数据

## 项目结构

```
pc-price-compare/
├── manifest.json          # Chrome 扩展配置
├── lib/
│   ├── storage.js         # 数据存储（Chrome Storage）
│   ├── calculator.js      # 优惠计算引擎
│   └── parser-registry.js # 解析器注册表
├── content/
│   ├── jd-parser.js       # 京东页面解析
│   ├── taobao-parser.js   # 淘宝页面解析
│   ├── pdd-parser.js      # 拼多多页面解析
│   └── inject.js          # 页面注入（按钮+弹窗）
├── popup/                 # 扩展弹窗
├── dashboard/             # 比价主页面
└── icons/                 # 扩展图标
```

## 限制

- 优惠仅计算商品页可见部分，结算页隐性优惠无法抓取
- 配套需手动分组（不做自动跨平台匹配）
- 纯本地存储，换设备需导出/导入
- 平台改版后 parser 可能需要更新 selector

## 技术

- Manifest V3
- Vanilla JS (ES6+)
- chrome.storage.local
- 零依赖，零构建
