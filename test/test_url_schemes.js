/**
 * Regression tests for case-insensitive URL schemes in href/src (#179).
 * URL schemes are case-insensitive, so HTTP://, Mailto: and DATA:image/
 * must be treated like their lowercase forms, while unsafe schemes stay
 * rejected whatever their case.
 */
var assert = require("assert");
var xss = require("../");

describe("URL schemes in href and src", function () {
  [
    '<a href="HTTP://www.google.com">Google</a>',
    '<a href="HTTPS://example.com/path">x</a>',
    '<a href="Https://example.com/path">x</a>',
    '<a href="MAILTO:recipient@example.com">x</a>',
    '<a href="Mailto:recipient@example.com">x</a>',
    '<a href="TEL:+123456789">x</a>',
    '<a href="FTP://example.com/file">x</a>',
    '<area href="HTTP://example.com/map">',
    '<img src="HTTP://example.com/image.png">',
    '<img src="DATA:image/png;base64,iVBORw0KGgo=">',
    '<img src="Data:Image/Png;base64,iVBORw0KGgo=">',
    '<audio src="HTTPS://example.com/audio.mp3"></audio>',
    '<video src="HTTPS://example.com/video.mp4"></video>',
  ].forEach(function (html) {
    it("preserves " + html, function () {
      assert.strictEqual(xss(html), html);
    });
  });

  [
    '<a href="JaVaScRiPt:alert(1)">x</a>',
    '<a href="VBSCRIPT:msgbox(1)">x</a>',
    '<a href="DATA:text/html,<script>alert(1)</script>">x</a>',
    '<img src="DATA:text/html,test">',
    '<a href="CUSTOM:destination">x</a>',
  ].forEach(function (html) {
    it("rejects unsafe scheme in " + html, function () {
      assert.strictEqual(xss(html).indexOf(":"), -1);
      assert.strictEqual(/href=|src=/.test(xss(html)), false);
    });
  });

  it("applies through the exported safeAttrValue", function () {
    assert.strictEqual(
      xss.safeAttrValue("a", "href", "HTTP://example.com"),
      "HTTP://example.com"
    );
    assert.strictEqual(
      xss.safeAttrValue("img", "src", "DATA:image/png;base64,AAA"),
      "DATA:image/png;base64,AAA"
    );
    assert.strictEqual(
      xss.safeAttrValue("a", "href", "JaVaScRiPt:alert(1)"),
      ""
    );
  });
});
