/**
 * tests for xss() function
 *
 * @author Zongmin Lei<leizongmin@gmail.com>
 */

var assert = require("assert");
var _xss = require("../");
var debug = require("debug")("xss:test");

function xss(html, options) {
  debug(JSON.stringify(html));
  var ret = _xss(html, options);
  debug("\t" + JSON.stringify(ret));
  return ret;
}

describe("test XSS", function() {
  it("#normal", function() {
    // 兼容各种奇葩输入
    assert.equal(xss(), "");
    assert.equal(xss(null), "");
    assert.equal(xss(123), "123");
    assert.equal(xss({ a: 1111 }), "[object Object]");

    // 清除不可见字符
    assert.equal(
      xss("a\u0000\u0001\u0002\u0003\r\n b"),
      "a\u0000\u0001\u0002\u0003\r\n b"
    );
    assert.equal(
      xss("a\u0000\u0001\u0002\u0003\r\n b", { stripBlankChar: true }),
      "a\r\n b"
    );

    // 过滤不在白名单的标签
    assert.equal(xss("<b>abcd</b>"), "<b>abcd</b>");
    assert.equal(xss("<o>abcd</o>"), "&lt;o&gt;abcd&lt;/o&gt;");
    assert.equal(xss("<b>abcd</o>"), "<b>abcd&lt;/o&gt;");
    assert.equal(xss("<b><o>abcd</b></o>"), "<b>&lt;o&gt;abcd</b>&lt;/o&gt;");
    assert.equal(xss("<hr>"), "<hr>");
    assert.equal(xss("<xss>"), "&lt;xss&gt;");
    assert.equal(xss('<xss o="x">'), '&lt;xss o="x"&gt;');
    assert.equal(xss("<a><b>c</b></a>"), "<a><b>c</b></a>");
    assert.equal(xss("<a><c>b</c></a>"), "<a>&lt;c&gt;b&lt;/c&gt;</a>");

    // 过滤不是标签的<>
    assert.equal(xss("<>>"), "&lt;&gt;&gt;");
    assert.equal(xss("<scri" + "pt>"), "&lt;script&gt;");
    assert.equal(xss("<<a>b>"), "&lt;<a>b&gt;");
    assert.equal(xss("<<<a>>b</a><x>"), "&lt;&lt;<a>&gt;b</a>&lt;x&gt;");

    // 过滤不在白名单中的属性
    assert.equal(
      xss('<a oo="1" xx="2" title="3">yy</a>'),
      '<a title="3">yy</a>'
    );
    assert.equal(xss("<a title xx oo>pp</a>"), "<a title>pp</a>");
    assert.equal(xss('<a title "">pp</a>'), "<a title>pp</a>");
    assert.equal(xss('<a t="">'), "<a>");

    // 属性内的特殊字符
    assert.equal(xss('<a title="\'<<>>">'), '<a title="\'&lt;&lt;&gt;&gt;">');
    assert.equal(xss('<a title=""">'), "<a title>");
    assert.equal(xss('<a h=title="oo">'), "<a>");
    assert.equal(xss('<a h= title="oo">'), "<a>");
    assert.equal(
      xss('<a title="javascript&colonalert(/xss/)">'),
      '<a title="javascript:alert(/xss/)">'
    );
    assert.equal(
      xss('<a title"hell aa="fdfd title="ok">hello</a>'),
      "<a>hello</a>"
    );

    // 自动将属性值的单引号转为双引号
    assert.equal(xss("<a title='abcd'>"), '<a title="abcd">');
    assert.equal(xss("<a title='\"'>"), '<a title="&quot;">');

    // 没有双引号括起来的属性值
    assert.equal(xss("<a title=home>"), '<a title="home">');
    assert.equal(xss('<a title=abc("d")>'), '<a title="abc(&quot;d&quot;)">');
    assert.equal(xss("<a title=abc('d')>"), "<a title=\"abc('d')\">");

    // 单个闭合标签
    assert.equal(xss("<img src/>"), "<img src />");
    assert.equal(xss("<img src />"), "<img src />");
    assert.equal(xss("<img src//>"), "<img src />");
    assert.equal(xss("<br/>"), "<br />");
    assert.equal(xss("<br />"), "<br />");
    assert.equal(xss("<img src=x onerror=alert('XSS')"), "<img src>");

    // 畸形属性格式
    assert.equal(
      xss('<a target = "_blank" title ="bbb">'),
      '<a target="_blank" title="bbb">'
    );
    assert.equal(
      xss('<a target = "_blank" title =  title =  "bbb">'),
      '<a target="_blank" title="title">'
    );
    assert.equal(
      xss('<img width = 100    height     =200 title="xxx">'),
      '<img width="100" height="200" title="xxx">'
    );
    assert.equal(
      xss("<img width = 100    height     =200 title=xxx>"),
      '<img width="100" height="200" title="xxx">'
    );
    assert.equal(
      xss("<img width = 100    height     =200 title= xxx>"),
      '<img width="100" height="200" title="xxx">'
    );
    assert.equal(
      xss('<img width = 100    height     =200 title= "xxx">'),
      '<img width="100" height="200" title="xxx">'
    );
    assert.equal(
      xss("<img width = 100    height     =200 title= 'xxx'>"),
      '<img width="100" height="200" title="xxx">'
    );
    assert.equal(
      xss("<img width = 100    height     =200 title = 'xxx'>"),
      '<img width="100" height="200" title="xxx">'
    );
    assert.equal(
      xss('<img width = 100    height     =200 title= "xxx" no=yes alt="yyy">'),
      '<img width="100" height="200" title="xxx" alt="yyy">'
    );
    assert.equal(
      xss(
        '<img width = 100    height     =200 title= "xxx" no=yes alt="\'yyy\'">'
      ),
      '<img width="100" height="200" title="xxx" alt="\'yyy\'">'
    );
    assert.equal(
      xss(
        '<img loading="lazy">'
      ),
      '<img loading="lazy">'
    );

    // 使用Tab或换行符分隔的属性
    assert.equal(
      xss('<img width=100 height=200\nsrc="#"/>'),
      '<img width="100" height="200" src="#" />'
    );
    assert.equal(
      xss('<a\ttarget="_blank"\ntitle="bbb">'),
      '<a target="_blank" title="bbb">'
    );
    assert.equal(
      xss('<a\ntarget="_blank"\ttitle="bbb">'),
      '<a target="_blank" title="bbb">'
    );
    assert.equal(
      xss('<a\n\n\n\ttarget="_blank"\t\t\t\ntitle="bbb">'),
      '<a target="_blank" title="bbb">'
    );
  });

  // 自定义白名单
  it("#white list", function() {
    // 过滤所有标签
    assert.equal(
      xss('<a title="xx">bb</a>', { whiteList: {} }),
      '&lt;a title="xx"&gt;bb&lt;/a&gt;'
    );
    assert.equal(xss("<hr>", { whiteList: {} }), "&lt;hr&gt;");
    // 增加白名单标签及属性
    assert.equal(
      xss('<ooxx yy="ok" cc="no">uu</ooxx>', { whiteList: { ooxx: ["yy"] } }),
      '<ooxx yy="ok">uu</ooxx>'
    );
  });

  it("#allowList", function() {
    // 过滤所有标签
    assert.equal(
      xss('<a title="xx">bb</a>', { allowList: {} }),
      '&lt;a title="xx"&gt;bb&lt;/a&gt;'
    );
    assert.equal(xss("<hr>", { allowList: {} }), "&lt;hr&gt;");
    // 增加白名单标签及属性
    assert.equal(
      xss('<ooxx yy="ok" cc="no">uu</ooxx>', { allowList: { ooxx: ["yy"] } }),
      '<ooxx yy="ok">uu</ooxx>'
    );
  })

  // XSS攻击测试：https://www.owasp.org/index.php/XSS_Filter_Evasion_Cheat_Sheet
  it("#XSS_Filter_Evasion_Cheat_Sheet", function() {
    assert.equal(
      xss(
        "></SCRI" +
          "PT>\">'><SCRI" +
          "PT>alert(String.fromCharCode(88,83,83))</SCRI" +
          "PT>"
      ),
      "&gt;&lt;/SCRIPT&gt;\"&gt;'&gt;&lt;SCRIPT&gt;alert(String.fromCharCode(88,83,83))&lt;/SCRIPT&gt;"
    );

    assert.equal(xss(';!--"<XSS>=&{()}'), ';!--"&lt;XSS&gt;=&{()}');

    assert.equal(
      xss("<SCRIPT SRC=http://ha.ckers.org/xss.js></SCRI" + "PT>"),
      "&lt;SCRIPT SRC=http://ha.ckers.org/xss.js&gt;&lt;/SCRIPT&gt;"
    );

    assert.equal(xss("<IMG SRC=\"javascript:alert('XSS');\">"), "<img src>");

    assert.equal(xss("<IMG SRC=javascript:alert('XSS')>"), "<img src>");

    assert.equal(xss("<IMG SRC=JaVaScRiPt:alert('XSS')>"), "<img src>");

    assert.equal(
      xss("<IMG SRC=`javascript:alert(\"RSnake says, 'XSS'\")`>"),
      "<img src>"
    );

    assert.equal(
      xss('<IMG """><SCRI' + 'PT>alert("XSS")</SCRI' + 'PT>">'),
      '<img>&lt;SCRIPT&gt;alert("XSS")&lt;/SCRIPT&gt;"&gt;'
    );

    assert.equal(
      xss("<IMG SRC=javascript:alert(String.fromCharCode(88,83,83))>"),
      "<img src>"
    );

    assert.equal(
      xss(
        "<IMG SRC=&#106;&#97;&#118;&#97;&#115;&#99;&#114;&#105;&#112;&#116;&#58;&#97;&#108;&#101;&#114;&#116;&#40;&#39;&#88;&#83;&#83;&#39;&#41;>"
      ),
      "<img src>"
    );

    assert.equal(
      xss(
        "<IMG SRC=&#0000106&#0000097&#0000118&#0000097&#0000115&#0000099&#0000114&#0000105&#0000112&#0000116&#0000058&#0000097&#0000108&#0000101&#0000114&#0000116&#0000040&#0000039&#0000088&#0000083&#0000083&#0000039&#0000041>"
      ),
      "<img src>"
    );

    assert.equal(
      xss(
        "<IMG SRC=&#x6A&#x61&#x76&#x61&#x73&#x63&#x72&#x69&#x70&#x74&#x3A&#x61&#x6C&#x65&#x72&#x74&#x28&#x27&#x58&#x53&#x53&#x27&#x29>"
      ),
      "<img src>"
    );

    assert.equal(xss("<IMG SRC=\"jav ascript:alert('XSS');\">"), "<img src>");

    assert.equal(
      xss("<IMG SRC=\"jav&#x09;ascript:alert('XSS');\">"),
      "<img src>"
    );

    assert.equal(xss("<IMG SRC=\"jav\nascript:alert('XSS');\">"), "<img src>");

    assert.equal(xss('<IMG SRC=java\0script:alert("XSS")>'), "<img src>");

    assert.equal(
      xss("<IMG SRC=\" &#14;  javascript:alert('XSS');\">"),
      "<img src>"
    );

    assert.equal(
      xss('<SCRIPT/XSS SRC="http://ha.ckers.org/xss.js"></SCRI' + "PT>"),
      '&lt;SCRIPT/XSS SRC="http://ha.ckers.org/xss.js"&gt;&lt;/SCRIPT&gt;'
    );

    assert.equal(
      xss('<BODY onload!#$%&()*~+-_.,:;?@[/|]^`=alert("XSS")>'),
      '&lt;BODY onload!#$%&()*~+-_.,:;?@[/|]^`=alert("XSS")&gt;'
    );

    assert.equal(
      xss("<<SCRI" + 'PT>alert("XSS");//<</SCRI' + "PT>"),
      '&lt;&lt;SCRIPT&gt;alert("XSS");//&lt;&lt;/SCRIPT&gt;'
    );

    assert.equal(
      xss("<SCRIPT SRC=http://ha.ckers.org/xss.js?< B >"),
      "&lt;SCRIPT SRC=http://ha.ckers.org/xss.js?&lt; B &gt;"
    );

    assert.equal(
      xss("<SCRIPT SRC=//ha.ckers.org/.j"),
      "&lt;SCRIPT SRC=//ha.ckers.org/.j"
    );

    assert.equal(
      xss('<ſcript src="https://xss.haozi.me/j.js"></ſcript>'),
      '&lt;ſcript src="https://xss.haozi.me/j.js"&gt;&lt;/ſcript&gt;'
    );

    assert.equal(
      xss("<IMG SRC=\"javascript:alert('XSS')\""),
      "&lt;IMG SRC=\"javascript:alert('XSS')\""
    );

    assert.equal(
      xss("<iframe src=http://ha.ckers.org/scriptlet.html <"),
      "&lt;iframe src=http://ha.ckers.org/scriptlet.html &lt;"
    );

    // 过滤 javascript:
    assert.equal(
      xss("<a style=\"url('javascript:alert(1)')\">", {
        whiteList: { a: ["style"] }
      }),
      "<a style>"
    );
    assert.equal(
      xss("<td background=\"url('javascript:alert(1)')\">", {
        whiteList: { td: ["background"] }
      }),
      "<td background>"
    );

    // 过滤 style
    assert.equal(
      xss('<DIV STYLE="width: \nexpression(alert(1));">', {
        whiteList: { div: ["style"] }
      }),
      "<div style>"
    );
    // 不正常的url
    assert.equal(
      xss('<DIV STYLE="background:\n url (javascript:ooxx);">', {
        whiteList: { div: ["style"] }
      }),
      "<div style>"
    );
    assert.equal(
      xss('<DIV STYLE="background:url (javascript:ooxx);">', {
        whiteList: { div: ["style"] }
      }),
      "<div style>"
    );
    // 正常的url
    assert.equal(
      xss('<DIV STYLE="background: url (ooxx);">', {
        whiteList: { div: ["style"] }
      }),
      '<div style="background:url (ooxx);">'
    );

    assert.equal(xss("<IMG SRC='vbscript:msgbox(\"XSS\")'>"), "<img src>");

    assert.equal(xss('<IMG SRC="livescript:[code]">'), "<img src>");

    assert.equal(xss('<IMG SRC="mocha:[code]">'), "<img src>");

    assert.equal(xss("<a href=\"javas/**/cript:alert('XSS');\">"), "<a href>");

    assert.equal(xss('<a href="javascript">'), "<a href>");
    assert.equal(xss('<a href="/javascript/a">'), '<a href="/javascript/a">');
    assert.equal(xss('<a href="/javascript/a">'), '<a href="/javascript/a">');
    assert.equal(xss('<a href="http://aa.com">'), '<a href="http://aa.com">');
    assert.equal(xss('<a href="https://aa.com">'), '<a href="https://aa.com">');
    assert.equal(
      xss('<a href="mailto:me@ucdok.com">'),
      '<a href="mailto:me@ucdok.com">'
    );
    assert.equal(xss('<a href="tel:0123456789">'), '<a href="tel:0123456789">');
    assert.equal(xss('<a href="#hello">'), '<a href="#hello">');
    assert.equal(xss('<a href="other">'), "<a href>");

    // 这个暂时不知道怎么处理
    //assert.equal(xss('¼script¾alert(¢XSS¢)¼/script¾'), '');

    assert.equal(
      xss(
        "<!--[if gte IE 4]><SCRI" +
          "PT>alert('XSS');</SCRI" +
          "PT><![endif]--> END",
        { allowCommentTag: true }
      ),
      "&lt;!--[if gte IE 4]&gt;&lt;SCRIPT&gt;alert('XSS');&lt;/SCRIPT&gt;&lt;![endif]--&gt; END"
    );
    assert.equal(
      xss(
        "<!--[if gte IE 4]><SCRI" +
          "PT>alert('XSS');</SCRI" +
          "PT><![endif]--> END"
      ),
      " END"
    );

    // HTML5新增实体编码 冒号&colon; 换行&NewLine;
    assert.equal(xss('<a href="javascript&colon;alert(/xss/)">'), "<a href>");
    assert.equal(xss('<a href="javascript&colonalert(/xss/)">'), "<a href>");
    assert.equal(xss('<a href="a&NewLine;b">'), "<a href>");
    assert.equal(xss('<a href="a&NewLineb">'), "<a href>");
    assert.equal(
      xss('<a href="javasc&NewLine;ript&colon;alert(1)">'),
      "<a href>"
    );

    // data URI 协议过滤
    assert.equal(xss('<a href="data:">'), "<a href>");
    assert.equal(xss('<a href="d a t a : ">'), "<a href>");
    assert.equal(xss('<a href="data: html/text;">'), "<a href>");
    assert.equal(xss('<a href="data:html/text;">'), "<a href>");
    assert.equal(xss('<a href="data:html /text;">'), "<a href>");
    assert.equal(xss('<a href="data: image/text;">'), "<a href>");
    assert.equal(xss('<img src="data: aaa/text;">'), "<img src>");
    assert.equal(
      xss('<img src="data:image/png; base64; ofdkofiodiofl">'),
      '<img src="data:image/png; base64; ofdkofiodiofl">'
    );

    // HTML备注处理
    assert.equal(
      xss("<!--                               -->", { allowCommentTag: false }),
      ""
    );
    assert.equal(
      xss("<!--      a           -->", { allowCommentTag: false }),
      ""
    );
    assert.equal(xss("<!--sa       -->ss", { allowCommentTag: false }), "ss");
    assert.equal(
      xss("<!--                               ", { allowCommentTag: false }),
      ""
    );
  });

  it("#singleQuotedAttributeValue", function() {
    assert.equal(xss('<a title="xx">not-defined</a>'), '<a title="xx">not-defined</a>');
    assert.equal(
      xss('<a title="xx">single-quoted</a>', { singleQuotedAttributeValue: true }),
      '<a title=\'xx\'>single-quoted</a>'
    );
    assert.equal(
      xss('<a title="xx">double-quoted</a>', { singleQuotedAttributeValue: false }),
      '<a title="xx">double-quoted</a>'
    );
    assert.equal(
      xss('<a title="xx">invalid-value</a>', { singleQuotedAttributeValue: 'invalid' }),
      '<a title="xx">invalid-value</a>'
    );
  })

  it("no options mutated", function() {
    var options = {};

    var ret = xss("test", options);
    // console.log(options);
    assert.deepEqual(options, {});

    var ret2 = new _xss.FilterXSS(options);
    // console.log(options);
    assert.deepEqual(options, {});
  });

  it("camel case tag names", function() {
    assert.equal(xss('<animateTransform attributeName="transform"' +
      'attributeType="XML"' +
      'type="rotate"' +
      'repeatCount="indefinite"/>', {
      whiteList: {
        animateTransform: ["attributeType", "repeatCount"]
      }
    }),
      '<animatetransform attributetype="XML" repeatcount="indefinite" />');
  });

  describe("prototype pollution protection", function() {
    it("should not use properties from Object.prototype when no options are given", function() {
      // Store original prototype
      const originalProto = Object.prototype;
      const originalOnTag = originalProto.onTag;
      const originalOnTagAttr = originalProto.onTagAttr;
      const originalOnIgnoreTag = originalProto.onIgnoreTag;
      const originalOnIgnoreTagAttr = originalProto.onIgnoreTagAttr;
      const originalSafeAttrValue = originalProto.safeAttrValue;
      const originalEscapeHtml = originalProto.escapeHtml;
      const originalWhiteList = originalProto.whiteList;
      const originalCss = originalProto.css;
      const originalStripIgnoreTag = originalProto.stripIgnoreTag;
      const originalSingleQuotedAttributeValue = originalProto.singleQuotedAttributeValue;

      try {
        // Pollute prototype
        let onTagCalled = false;
        let escapeHtmlCalled = false;
        let safeAttrValueCalled = false;
        const evilWhiteList = { script: ["src"] };
        const evilCss = false;
        
        Object.prototype.onTag = () => {
          onTagCalled = true;
          return '<img src=x onerror=alert(1)>';
        };
        Object.prototype.onTagAttr = () => {};
        Object.prototype.onIgnoreTag = () => {};
        Object.prototype.onIgnoreTagAttr = () => {};
        Object.prototype.safeAttrValue = () => {
          safeAttrValueCalled = true;
          return "javascript:alert(1)";
        };
        Object.prototype.escapeHtml = () => {
          escapeHtmlCalled = true;
          return '<img src=x onerror=alert(1)>';
        };
        Object.prototype.whiteList = evilWhiteList;
        Object.prototype.allowList = evilWhiteList;
        Object.prototype.stripIgnoreTag = true;
        Object.prototype.singleQuotedAttributeValue = true;
        Object.prototype.css = evilCss;

        // Test xss without options
        const result = xss("<p>text</p>");
        const result2 = xss('<script src="evil.js"></script>');
        const result3 = xss('<a href="https://example.com">click</a>');

        // Verify no pollution effects
        assert.equal(onTagCalled, false, "onTag should not be called from prototype");
        assert.equal(escapeHtmlCalled, false, "escapeHtml should not be called from prototype");
        assert.equal(safeAttrValueCalled, false, "safeAttrValue should not be called from prototype");
        assert.equal(result, "<p>text</p>");
        assert.equal(result2, "&lt;script src=\"evil.js\"&gt;&lt;/script&gt;");
        assert.equal(result3, '<a href="https://example.com">click</a>');
      } finally {
        // Restore prototype
        delete Object.prototype.onTag;
        delete Object.prototype.onTagAttr;
        delete Object.prototype.onIgnoreTag;
        delete Object.prototype.onIgnoreTagAttr;
        delete Object.prototype.safeAttrValue;
        delete Object.prototype.escapeHtml;
        delete Object.prototype.whiteList;
        delete Object.prototype.allowList;
        delete Object.prototype.stripIgnoreTag;
        delete Object.prototype.singleQuotedAttributeValue;
        delete Object.prototype.css;
      }
    });

    it("should not use properties from Object.prototype when options are given", function() {
      // Store original prototype
      const originalProto = Object.prototype;
      const originalOnTag = originalProto.onTag;
      const originalWhiteList = originalProto.whiteList;

      try {
        // Pollute prototype
        let prototypeOnTagCalled = false;
        let prototypeEscapeHtmlCalled = false;
        
        Object.prototype.onTag = () => {
          prototypeOnTagCalled = true;
          return '<evil>';
        };
        Object.prototype.escapeHtml = () => {
          prototypeEscapeHtmlCalled = true;
          return '<evil>';
        };

        // Test xss with options
        let customOnTagCalled = false;
        const options = {
          onTag: () => {
            customOnTagCalled = true;
            return null;
          }
        };
        const result = xss("<p>text</p>", options);

        // Verify
        assert.equal(prototypeOnTagCalled, false, "Prototype onTag should not be called");
        assert.equal(prototypeEscapeHtmlCalled, false, "Prototype escapeHtml should not be called");
        assert.equal(customOnTagCalled, true, "Custom onTag should be called");
        assert.equal(result, "<p>text</p>");
      } finally {
        // Restore prototype
        delete Object.prototype.onTag;
        delete Object.prototype.escapeHtml;
      }
    });

    it("should use default callbacks when an own property is undefined and the prototype is polluted", function() {
      var html = '<a href="https://example.com" onclick="alert(1)">x</a><script>y</script>';
      var keys = ["onTag", "onTagAttr", "onIgnoreTag", "onIgnoreTagAttr", "safeAttrValue", "escapeHtml"];
      var called = {};
      var options = {};
      keys.forEach(function (key) {
        called[key] = false;
        options[key] = undefined;
        Object.prototype[key] = function () {
          called[key] = true;
          return "<evil>";
        };
      });

      try {
        assert.equal(xss(html, options), xss(html));
        keys.forEach(function (key) {
          assert.equal(called[key], false, key + " should not be called from prototype");
        });
      } finally {
        keys.forEach(function (key) {
          delete Object.prototype[key];
        });
      }
    });

    it("should ignore inherited allowCommentTag, stripBlankChar and stripIgnoreTagBody options", function() {
      var commentHtml = "<!--<b>injected</b>-->hello";
      var blankCharHtml = "a\u0000b";
      var bodyHtml = "<x>keep</x>";

      Object.prototype.allowCommentTag = true;
      Object.prototype.stripBlankChar = true;
      Object.prototype.stripIgnoreTagBody = true;

      try {
        assert.equal(xss(commentHtml), "hello");
        assert.equal(xss(commentHtml, {}), "hello");
        assert.equal(xss(blankCharHtml), "a\u0000b");
        assert.equal(xss(bodyHtml), "&lt;x&gt;keep&lt;/x&gt;");

        // Explicit own options should still work
        assert.equal(
          xss(commentHtml, { allowCommentTag: true }),
          "&lt;!--<b>injected</b>--&gt;hello"
        );
        assert.equal(xss(blankCharHtml, { stripBlankChar: true }), "ab");
        assert.equal(xss(bodyHtml, { stripIgnoreTagBody: true }), "");
      } finally {
        delete Object.prototype.allowCommentTag;
        delete Object.prototype.stripBlankChar;
        delete Object.prototype.stripIgnoreTagBody;
      }
    });
  });

  describe("undefined callback options fall back to defaults", function() {
    var html = '<a href="https://example.com" onclick="alert(1)">x</a><script>y</script>';
    var plain = "width=280";

    it("should match the default output when callbacks are undefined", function() {
      assert.equal(xss(plain, { escapeHtml: undefined }), xss(plain));
      assert.equal(xss(html, { escapeHtml: undefined }), xss(html));
      assert.equal(xss(html, { onTag: undefined }), xss(html));
      assert.equal(xss(html, { onTagAttr: undefined }), xss(html));
      assert.equal(xss(html, { onIgnoreTag: undefined }), xss(html));
      assert.equal(xss(html, { onIgnoreTagAttr: undefined }), xss(html));
      assert.equal(xss(html, { safeAttrValue: undefined }), xss(html));
      assert.equal(xss(plain, { escapeHtml: null }), xss(plain));
    });

    it("should keep a caller-supplied function", function() {
      assert.equal(
        xss(plain, {
          escapeHtml: function () {
            return "ESCAPED";
          },
        }),
        "ESCAPED"
      );
      assert.equal(
        xss("<p>text</p>", {
          onTag: function () {
            return "TAG";
          },
        }),
        "TAGtextTAG"
      );
      assert.equal(
        xss('<a href="https://example.com">x</a>', {
          onTagAttr: function () {
            return 'title="t"';
          },
        }),
        '<a title="t">x</a>'
      );
      assert.equal(
        xss("<script>y</script>", {
          onIgnoreTag: function () {
            return "IGNORED";
          },
        }),
        "IGNOREDyIGNORED"
      );
      assert.equal(
        xss('<a onclick="alert(1)">x</a>', {
          onIgnoreTagAttr: function () {
            return 'data-x="1"';
          },
        }),
        '<a data-x="1">x</a>'
      );
      assert.equal(
        xss('<a href="https://example.com">x</a>', {
          safeAttrValue: function () {
            return "SAFE";
          },
        }),
        '<a href="SAFE">x</a>'
      );
    });

    it("should still strip ignored tags when onIgnoreTag is undefined", function() {
      var input = "<script>y</script>";
      assert.equal(
        xss(input, { stripIgnoreTag: true, onIgnoreTag: undefined }),
        xss(input, { stripIgnoreTag: true })
      );
    });
  });

  describe("undefined list options fall back to defaults", function() {
    var html = '<a href="https://example.com">x</a><b>y</b>';

    it("should use the default list when whiteList or allowList is nullish", function() {
      assert.equal(xss(html, { whiteList: undefined }), xss(html));
      assert.equal(xss(html, { allowList: undefined }), xss(html));
      assert.equal(xss(html, { whiteList: null }), xss(html));
      assert.equal(xss(html, { allowList: null }), xss(html));
      assert.equal(
        xss(html, { whiteList: undefined, allowList: undefined }),
        xss(html)
      );
    });

    it("should use allowList when whiteList is nullish", function() {
      var input = "<b>x</b><i>y</i>";
      var options = { allowList: { b: [] } };
      assert.equal(
        xss(input, { whiteList: undefined, allowList: options.allowList }),
        xss(input, options)
      );
      assert.equal(
        xss(input, { whiteList: null, allowList: options.allowList }),
        xss(input, options)
      );
    });

    it("should keep an explicit empty list", function() {
      var input = '<a href="https://example.com">x</a>';
      assert.equal(
        xss(input, { whiteList: {} }),
        '&lt;a href="https://example.com"&gt;x&lt;/a&gt;'
      );
      assert.equal(
        xss(input, { allowList: {} }),
        '&lt;a href="https://example.com"&gt;x&lt;/a&gt;'
      );
    });

    it("should ignore a polluted prototype list when the own list is nullish", function() {
      var input = '<a href="https://example.com">x</a><script src="e.js"></script>';
      var clean = xss(input);
      var allowOnlyB = xss('<b>x</b><script src="e.js"></script>', {
        allowList: { b: [] },
      });
      Object.prototype.whiteList = { script: ["src"] };
      Object.prototype.allowList = { script: ["src"] };
      try {
        assert.equal(xss(input, { whiteList: undefined }), clean);
        assert.equal(xss(input, { allowList: undefined }), clean);
        assert.equal(
          xss('<b>x</b><script src="e.js"></script>', {
            whiteList: undefined,
            allowList: { b: [] },
          }),
          allowOnlyB
        );
        assert.equal(
          xss('<script src="e.js"></script>', { whiteList: {} }),
          '&lt;script src="e.js"&gt;&lt;/script&gt;'
        );
      } finally {
        delete Object.prototype.whiteList;
        delete Object.prototype.allowList;
      }
    });
  });
});
