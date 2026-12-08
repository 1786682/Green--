import SwiftData
import SwiftUI

@main
struct PopCubeLedgerApp: App {
    @State private var pendingDraft: ParsedBillDraft? = nil
    @State private var silentToast: String? = nil

    var body: some Scene {
        WindowGroup {
            ContentView(pendingDraft: $pendingDraft, silentToast: $silentToast)
                .modelContainer(SharedStore.container)
                .onAppear {
                    SharedStore.seedIfNeeded(context: SharedStore.container.mainContext)
                }
                .onOpenURL { url in
                    handleIncomingURL(url)
                }
        }
    }

    @MainActor
    private func handleIncomingURL(_ url: URL) {
        let context = SharedStore.container.mainContext
        let rules = (try? context.fetch(FetchDescriptor<ClassificationRule>())) ?? []
        guard let result = BillOCRParser.parse(url: url, customRules: rules) else { return }

        if result.silentSave && result.draft.amount > 0 {
            let record = ExpenseRecord(
                merchant: result.draft.merchant,
                amount: result.draft.amount,
                platform: result.draft.platform,
                category: result.draft.category,
                createdAt: .now
            )
            context.insert(record)
            try? context.save()
            let formatted = String(format: "%.2f", result.draft.amount)
            silentToast = "⚡ 已自动入账：\(result.draft.category.emoji) \(result.draft.merchant) -¥\(formatted)"
            DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) {
                silentToast = nil
            }
        } else {
            pendingDraft = result.draft
        }
    }
}
