import SwiftData
import SwiftUI

enum AppTab: String, CaseIterable {
    case home = "首页"
    case insights = "统计"
    case shortcuts = "捷径"

    var emoji: String {
        switch self {
        case .home: return "🏠"
        case .insights: return "📊"
        case .shortcuts: return "⚡"
        }
    }
}

struct ContentView: View {
    @AppStorage("isDarkGlass") private var isDarkGlass: Bool = true
    @AppStorage("monthlyBudget") private var monthlyBudget: Double = 5000.0

    @Binding var pendingDraft: ParsedBillDraft?
    @Binding var silentToast: String?

    @State private var selectedTab: AppTab = .home

    var body: some View {
        ZStack(alignment: .bottom) {
            AmbientClashBackground(isDark: isDarkGlass)

            Group {
                switch selectedTab {
                case .home:
                    HomeView(
                        isDarkGlass: $isDarkGlass,
                        monthlyBudget: $monthlyBudget,
                        onOpenQuickAdd: { draft in
                            pendingDraft = draft
                        }
                    )
                case .insights:
                    InsightsView(isDark: isDarkGlass)
                case .shortcuts:
                    ShortcutsView(
                        isDark: isDarkGlass,
                        monthlyBudget: $monthlyBudget,
                        onTestParsedDraft: { draft in
                            pendingDraft = draft
                        }
                    )
                }
            }
            .foregroundStyle(isDarkGlass ? .white : Color(hex: "#0F172A"))

            // Blocky Glass Dock
            HStack(spacing: 6) {
                ForEach(AppTab.allCases, id: \.self) { tab in
                    let active = selectedTab == tab
                    Button {
                        selectedTab = tab
                    } label: {
                        HStack(spacing: 5) {
                            Text(tab.emoji)
                            Text(tab.rawValue)
                                .font(.system(size: 12, weight: active ? .bold : .medium))
                        }
                        .foregroundStyle(active ? .black : (isDarkGlass ? .white.opacity(0.75) : Color(hex: "#0F172A").opacity(0.70)))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 10)
                        .background(active ? PopPalette.lime : Color.clear, in: RoundedRectangle(cornerRadius: 4))
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(6)
            .diagonalGlass(isDark: isDarkGlass, cornerRadius: 5)
            .padding(.horizontal, 16)
            .padding(.bottom, 8)
        }
        .overlay(alignment: .top) {
            if let silentToast {
                Text(silentToast)
                    .font(.system(size: 12, weight: .bold, design: .monospaced))
                    .foregroundStyle(.black)
                    .padding(.horizontal, 14)
                    .padding(.vertical, 8)
                    .background(PopPalette.lime, in: RoundedRectangle(cornerRadius: 4))
                    .shadow(radius: 10)
                    .padding(.top, 12)
            }
        }
        .sheet(item: $pendingDraft) { draft in
            QuickAddSheet(draft: draft, isDark: isDarkGlass)
        }
        .preferredColorScheme(isDarkGlass ? .dark : .light)
    }
}
