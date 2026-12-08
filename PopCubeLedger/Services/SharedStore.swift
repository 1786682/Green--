import Foundation
import SwiftData

enum SharedStore {
    static let container: ModelContainer = {
        let schema = Schema([
            ExpenseRecord.self,
            ClassificationRule.self
        ])
        // Pure local storage (cloudKitDatabase: .none) ensures 100% compatibility
        // with free Apple ID sideloading (Sideloadly / AltStore / SideStore).
        let config = ModelConfiguration(schema: schema, isStoredInMemoryOnly: false, cloudKitDatabase: .none)
        do {
            return try ModelContainer(for: schema, configurations: [config])
        } catch {
            fatalError("Failed to initialize SwiftData ModelContainer: \(error)")
        }
    }()

    @MainActor
    static func seedIfNeeded(context: ModelContext) {
        let ruleDescriptor = FetchDescriptor<ClassificationRule>()
        let existingRules = (try? context.fetch(ruleDescriptor)) ?? []
        if existingRules.isEmpty {
            let defaults: [(String, ExpenseCategory)] = [
                ("霸王茶姬", .food),
                ("瑞幸", .food),
                ("外卖", .food),
                ("高德", .transport),
                ("保护壳", .shopping),
                ("充电器", .shopping)
            ]
            for (kw, cat) in defaults {
                context.insert(ClassificationRule(keyword: kw, category: cat))
            }
        }

        let recordDescriptor = FetchDescriptor<ExpenseRecord>()
        let existingRecords = (try? context.fetch(recordDescriptor)) ?? []
        if existingRecords.isEmpty {
            let now = Date()
            let cal = Calendar.current
            let samples: [(String, Double, PaymentPlatform, ExpenseCategory, Int)] = [
                ("轻食沙拉外卖", 34.50, .meituan, .food, 0),
                ("高德快车通勤", 26.00, .alipay, .transport, 0),
                ("瑞幸生椰拿铁", 16.00, .wechat, .food, 0),
                ("原木纸巾整箱", 52.00, .douyin, .home, 0),
                ("磁吸桌面充", 199.00, .jd, .shopping, -1),
                ("纯棉连帽卫衣", 238.00, .taobao, .shopping, -1),
                ("晚场科幻电影", 88.00, .meituan, .entertainment, -2)
            ]
            for (merchant, amount, platform, category, dayOffset) in samples {
                let date = cal.date(byAdding: .day, value: dayOffset, to: now) ?? now
                context.insert(ExpenseRecord(
                    merchant: merchant,
                    amount: amount,
                    platform: platform,
                    category: category,
                    createdAt: date
                ))
            }
        }

        try? context.save()
    }
}
