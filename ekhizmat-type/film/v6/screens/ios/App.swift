// eKhizmat's own website at phone width, under a native status bar and a native glass address bar. For screen capture only.
import SwiftUI
import WebKit
final class Page: NSObject, WKNavigationDelegate {
    let v = WKWebView(); var n = -1
    override init() { super.init(); let s = v.scrollView; s.contentInsetAdjustmentBehavior = .always; s.showsVerticalScrollIndicator = false; v.navigationDelegate = self; v.isOpaque = false; v.backgroundColor = .black; v.overrideUserInterfaceStyle = .dark
        v.load(URLRequest(url: URL(string: "http://localhost:5175/citizen/?theme=dark&lang=tg" + (ProcessInfo.processInfo.environment["PAGE"] ?? ""))!)) }
    func webView(_ w: WKWebView, didFinish _: WKNavigation!) { 
        // Safari does not apply a sprite's own stylesheet through <use>, so for the capture the sprite is put in the page itself
        let fix = "const t = await (await fetch('/design-system/assets/icons.svg')).text(); const d = document.createElement('div'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; d.innerHTML = t.slice(t.indexOf('<svg')); document.body.append(d); const go = () => document.querySelectorAll('use').forEach(u => { const h = u.getAttribute('href') || ''; const i = h.indexOf('icons.svg#'); if (i >= 0) u.setAttribute('href', h.slice(i + 9)); }); go(); return 1"
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { self.v.callAsyncJavaScript(fix, in: nil, in: .page) { _ in DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) { self.poll() } } } }
    func poll() { URLSession.shared.dataTask(with: URL(string: "http://127.0.0.1:8941/state?after=\(n)")!) { d, _, _ in DispatchQueue.main.async {
        guard let d, let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any], let y = o["y"] as? Double, let k = o["n"] as? Int else { DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { self.poll() }; return }
        self.n = k; let s = self.v.scrollView; s.setContentOffset(CGPoint(x: 0, y: y - s.adjustedContentInset.top), animated: false)
        self.v.callAsyncJavaScript("await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))); return 1", in: nil, in: .page) { _ in URLSession.shared.dataTask(with: URL(string: "http://127.0.0.1:8941/ack?n=\(k)")!).resume(); self.poll() } } }.resume() }
}
struct Web: UIViewRepresentable { let p: Page; func makeUIView(context: Context) -> WKWebView { p.v }; func updateUIView(_ v: WKWebView, context: Context) {} }
@main struct EK: App {
    @State var p = Page()
    var body: some Scene { WindowGroup {
        ZStack(alignment: .bottom) {
            Color.black.ignoresSafeArea(); Web(p: p).ignoresSafeArea()
            HStack(spacing: 10) {
                Image(systemName: "chevron.backward").font(.system(size: 20, weight: .medium)).frame(width: 48, height: 48).glassEffect(.regular, in: .circle)
                HStack(spacing: 0) { Image(systemName: "text.page").font(.system(size: 17)).frame(width: 44); Spacer(); Text("ekhizmat.tj").font(.system(size: 17)); Spacer(); Image(systemName: "arrow.clockwise").font(.system(size: 16, weight: .medium)).frame(width: 44) }.frame(height: 48).glassEffect(.regular, in: .capsule)
                Image(systemName: "ellipsis").font(.system(size: 20, weight: .medium)).frame(width: 48, height: 48).glassEffect(.regular, in: .circle)
            }.padding(.horizontal, 28).padding(.bottom, -6).foregroundStyle(.primary)
        }.preferredColorScheme(.dark).persistentSystemOverlays(.visible)
    } }
}
