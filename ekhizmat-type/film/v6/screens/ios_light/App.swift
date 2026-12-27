// A finished picture of the page under the phone's own light status bar and light glass address bar. For screen capture only.
import SwiftUI
@MainActor final class M: ObservableObject {
    @Published var im = UIImage(); @Published var bar = true; var n = -1
    func poll() { URLSession.shared.dataTask(with: URL(string: "http://127.0.0.1:8942/state?after=\(n)")!) { d, _, _ in
        guard let d, let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any], let k = o["n"] as? Int, let b = o["bar"] as? Bool, let s = try? Data(contentsOf: URL(string: "http://127.0.0.1:8942/img?n=\(k)")!), let i = UIImage(data: s, scale: 3)?.preparingForDisplay() else { DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { self.poll() }; return }
        DispatchQueue.main.async { self.n = k; self.im = i; self.bar = b; DispatchQueue.main.asyncAfter(deadline: .now() + 0.22) { URLSession.shared.dataTask(with: URL(string: "http://127.0.0.1:8942/ack?n=\(k)")!).resume(); self.poll() } } }.resume() }
}
@main struct NT: App {
    @StateObject var m = M()
    var body: some Scene { WindowGroup {
        ZStack(alignment: .bottom) {
            Color(white: 0.93).overlay(alignment: .top) { Image(uiImage: m.im).resizable().frame(width: 402, height: 874) }.ignoresSafeArea()
            if m.bar { HStack(spacing: 10) {
                Image(systemName: "chevron.backward").font(.system(size: 20, weight: .medium)).frame(width: 48, height: 48).glassEffect(.regular, in: .circle)
                HStack(spacing: 0) { Image(systemName: "text.page").font(.system(size: 17)).frame(width: 44); Spacer(); Text("navtech.tj").font(.system(size: 17)); Spacer(); Image(systemName: "arrow.clockwise").font(.system(size: 16, weight: .medium)).frame(width: 44) }.frame(height: 48).glassEffect(.regular, in: .capsule)
                Image(systemName: "ellipsis").font(.system(size: 20, weight: .medium)).frame(width: 48, height: 48).glassEffect(.regular, in: .circle)
            }.padding(.horizontal, 28).padding(.bottom, -6).foregroundStyle(.primary).transaction { $0.animation = nil } }
        }.preferredColorScheme(.light).persistentSystemOverlays(.visible).onAppear { m.poll() }
    } }
}
