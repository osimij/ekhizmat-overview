// Shows the page edge to edge with a native status bar and a native glass address bar, for screen capture only.
import SwiftUI
import WebKit
struct Web: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView {
        let v = WKWebView(); v.scrollView.contentInsetAdjustmentBehavior = .never; v.scrollView.isScrollEnabled = false; v.isOpaque = false; v.backgroundColor = .clear
        v.load(URLRequest(url: URL(string: "http://127.0.0.1:8940/?live")!)); return v
    }
    func updateUIView(_ v: WKWebView, context: Context) {}
}
final class Mode: ObservableObject {  // dark page under the bar -> light clock, as Safari does
    @Published var dark = false
    init() { Timer.scheduledTimer(withTimeInterval: 0.03, repeats: true) { [weak self] _ in Task { @MainActor in self?.poll() } } }
    var busy = false
    @MainActor func poll() { if busy { return }; busy = true
        URLSession.shared.dataTask(with: URL(string: "http://127.0.0.1:8940/state?after=-1")!) { d, _, _ in DispatchQueue.main.async { self.busy = false
            if let d, let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any], let y = o["y"] as? Double { let s = Int((y + 30) / 874); let k = s == 1 || s == 3; if k != self.dark { self.dark = k } } } }.resume() }
}
@main struct NK: App {
    @StateObject var m = Mode()
    var body: some Scene { WindowGroup {
        ZStack(alignment: .bottom) {
            Web().ignoresSafeArea()
            HStack(spacing: 10) {
                Image(systemName: "chevron.backward").font(.system(size: 20, weight: .medium)).frame(width: 48, height: 48).glassEffect(.regular, in: .circle)
                HStack(spacing: 0) { Image(systemName: "text.page").font(.system(size: 17)).frame(width: 44); Spacer(); Text("navtech.tj").font(.system(size: 17)); Spacer(); Image(systemName: "arrow.clockwise").font(.system(size: 16, weight: .medium)).frame(width: 44) }.frame(height: 48).glassEffect(.regular, in: .capsule)
                Image(systemName: "ellipsis").font(.system(size: 20, weight: .medium)).frame(width: 48, height: 48).glassEffect(.regular, in: .circle)
            }.padding(.horizontal, 28).padding(.bottom, -6).foregroundStyle(.primary)
        }.preferredColorScheme(m.dark ? .dark : .light).persistentSystemOverlays(.visible)
    } }
}
