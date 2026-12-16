/**
 * Shared sandboxed srcDoc builder for isolated Banner / Ad script snippets.
 * Runs inside an opaque origin (sandbox without allow-same-origin) so external
 * ad tags cannot inspect parent page DOM, storage, or credentials.
 */
export function buildSandboxedAdSrcDoc(snippet: string, minHeightPx = 96): string {
  const safeHeight = Math.max(56, Math.min(240, Math.round(minHeightPx)));
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    min-height: ${safeHeight}px;
    background: transparent;
    color: #cbd5e1;
    font-family: system-ui, -apple-system, sans-serif;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }
  #xchami-ad-root {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 6px;
  }
  img, iframe, ins, video, canvas {
    max-width: 100%;
    border: 0;
  }
</style>
</head>
<body>
  <div id="xchami-ad-root">${snippet}</div>
  <script>
    (function () {
      var reported = false;
      function reportFallback(reason) {
        if (reported) return;
        reported = true;
        try {
          window.parent.postMessage({ type: 'xchami-ad-fallback', reason: reason }, '*');
        } catch (e) {}
      }
      window.addEventListener('error', function (ev) {
        var t = ev && ev.target;
        if (t && (t.tagName === 'SCRIPT' || t.tagName === 'IMG' || t.tagName === 'IFRAME')) {
          reportFallback('resource-blocked');
        }
      }, true);
      window.setTimeout(function () {
        var root = document.getElementById('xchami-ad-root');
        if (!root) {
          reportFallback('empty');
          return;
        }
        var media = root.querySelector('img, iframe, ins, video, canvas, svg, a');
        var rect = root.getBoundingClientRect();
        var hasContent =
          Boolean(media && rect.height >= 12) ||
          (root.innerText && root.innerText.trim().length > 0 && rect.height >= 12);
        if (!hasContent) {
          reportFallback('empty-or-blocked');
        }
      }, 2600);
    })();
  </script>
</body>
</html>`;
}
