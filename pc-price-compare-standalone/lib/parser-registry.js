// 解析器注册表 — 管理各平台 parser 并自动检测当前页面平台

var ParserRegistry = {
  _parsers: {},

  register: function(platform, parser) {
    this._parsers[platform] = parser;
  },

  get: function(platform) {
    return this._parsers[platform] || null;
  },

  detectPlatform: function(url) {
    if (url.indexOf('jd.com') !== -1) return 'jd';
    if (url.indexOf('taobao.com') !== -1) return 'taobao';
    if (url.indexOf('pinduoduo.com') !== -1) return 'pdd';
    if (url.indexOf('yangkeduo.com') !== -1) return 'pdd';
    return null;
  },

  parseCurrentPage: function() {
    var platform = this.detectPlatform(window.location.href);
    if (!platform) return null;
    var parser = this.get(platform);
    if (!parser) return null;
    try {
      return parser.parse(document);
    } catch (e) {
      console.error('[PC比价] ' + platform + ' 解析失败:', e);
      return null;
    }
  }
};
