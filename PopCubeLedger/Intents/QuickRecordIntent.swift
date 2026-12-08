import AppIntents
import Foundation
import SwiftData

struct QuickRecordBillIntent: AppIntent {
    static var title: LocalizedStringResource = "快速识别并记账"
    static var description = IntentDescription("传入支付截屏提取的文字，自动识别平台、金额、商户并按规则分类入账。")
    static var openAppWhenRun: Bool = false

    @Parameter(title: "账单识别文本", description: "来自快捷指令“从图像提取文本”的文字内容")
    var rawText: String

    init() {
        self.rawText = ""
    }

    init(rawText: String) {
        self.rawText = rawText
    }

    @MainActor
    func perform() async throws -> some IntentResult & ProvidesDialog {
        let context = SharedStore.container.mainContext
        let rules = (try? context.fetch(FetchDescriptor<ClassificationRule>())) ?? []
        let draft = BillOCRParser.parse(rawText: rawText, customRules: rules, sourceLabel: "操作按钮捷径")

        guard draft.amount > 0 else {
            return .result(dialog: "未能从截屏文字中识别出金额，请改用 URL 传参或手动记一笔。")
        }

        let record = ExpenseRecord(
            merchant: draft.merchant,
            amount: draft.amount,
            platform: draft.platform,
            category: draft.category,
            createdAt: .now
        )
        context.insert(record)
        try? context.save()

        let formatted = String(format: "%.2f", draft.amount)
        return .result(dialog: "已入账：\(draft.category.emoji) \(draft.category.rawValue) · \(draft.merchant) -¥\(formatted)（\(draft.platform.rawValue)）")
    }
}

struct PopCubeShortcutsProvider: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: QuickRecordBillIntent(),
            phrases: [
                "用 \(.applicationName) 记一笔",
                "在 \(.applicationName) 快速记账"
            ],
            shortTitle: "截屏识别记账",
            systemImageName: "bolt.square.fill"
        )
    }
}
