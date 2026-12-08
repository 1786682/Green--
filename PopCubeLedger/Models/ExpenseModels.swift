import Foundation
import SwiftData
import SwiftUI

enum PaymentPlatform: String, CaseIterable, Codable, Identifiable {
    case wechat = "微信"
    case alipay = "支付宝"
    case meituan = "美团"
    case douyin = "抖音"
    case taobao = "淘宝"
    case jd = "京东"

    var id: String { rawValue }

    var emoji: String {
        switch self {
        case .wechat: return "💬"
        case .alipay: return "💳"
        case .meituan: return "🛵"
        case .douyin: return "🎵"
        case .taobao: return "🧡"
        case .jd: return "🐶"
        }
    }

    var badgeBackground: Color {
        switch self {
        case .wechat: return Color(hex: "#A3E635")
        case .alipay: return Color(hex: "#2563EB")
        case .meituan: return Color(hex: "#FACC15")
        case .douyin: return Color(hex: "#EC4899")
        case .taobao: return Color(hex: "#FF4D2D")
        case .jd: return Color(hex: "#DC2626")
        }
    }

    var badgeForeground: Color {
        switch self {
        case .wechat, .meituan: return Color(hex: "#090D06")
        case .alipay, .douyin, .taobao, .jd: return .white
        }
    }

    var gradientColors: [Color] {
        switch self {
        case .wechat: return [Color(hex: "#10B981"), Color(hex: "#A3E635")]
        case .alipay: return [Color(hex: "#2563EB"), Color(hex: "#38BDF8")]
        case .meituan: return [Color(hex: "#F59E0B"), Color(hex: "#FACC15")]
        case .douyin: return [Color(hex: "#7C3AED"), Color(hex: "#EC4899")]
        case .taobao: return [Color(hex: "#FF4D2D"), Color(hex: "#FB923C")]
        case .jd: return [Color(hex: "#DC2626"), Color(hex: "#F43F5E")]
        }
    }
}

enum ExpenseCategory: String, CaseIterable, Codable, Identifiable {
    case food = "餐饮"
    case transport = "交通"
    case shopping = "购物"
    case home = "居家"
    case entertainment = "娱乐"

    var id: String { rawValue }

    var emoji: String {
        switch self {
        case .food: return "🍜"
        case .transport: return "🚕"
        case .shopping: return "🛍️"
        case .home: return "🏠"
        case .entertainment: return "🎬"
        }
    }

    var blockColor: Color {
        switch self {
        case .food: return Color(hex: "#10B981")
        case .transport: return Color(hex: "#2563EB")
        case .shopping: return Color(hex: "#FF4D2D")
        case .home: return Color(hex: "#7C3AED")
        case .entertainment: return Color(hex: "#EC4899")
        }
    }

    var gradientColors: [Color] {
        switch self {
        case .food: return [Color(hex: "#10B981"), Color(hex: "#A3E635")]
        case .transport: return [Color(hex: "#2563EB"), Color(hex: "#38BDF8")]
        case .shopping: return [Color(hex: "#FF4D2D"), Color(hex: "#FACC15")]
        case .home: return [Color(hex: "#7C3AED"), Color(hex: "#C084FC")]
        case .entertainment: return [Color(hex: "#EC4899"), Color(hex: "#FB7185")]
        }
    }
}

@Model
final class ExpenseRecord {
    var id: UUID
    var merchant: String
    var amount: Double
    var platformRaw: String
    var categoryRaw: String
    var createdAt: Date
    var note: String

    init(
        id: UUID = UUID(),
        merchant: String,
        amount: Double,
        platform: PaymentPlatform,
        category: ExpenseCategory,
        createdAt: Date = .now,
        note: String = ""
    ) {
        self.id = id
        self.merchant = merchant
        self.amount = amount
        self.platformRaw = platform.rawValue
        self.categoryRaw = category.rawValue
        self.createdAt = createdAt
        self.note = note
    }

    var platform: PaymentPlatform {
        get { PaymentPlatform(rawValue: platformRaw) ?? .wechat }
        set { platformRaw = newValue.rawValue }
    }

    var category: ExpenseCategory {
        get { ExpenseCategory(rawValue: categoryRaw) ?? .food }
        set { categoryRaw = newValue.rawValue }
    }
}

@Model
final class ClassificationRule {
    var id: UUID
    var keyword: String
    var categoryRaw: String
    var createdAt: Date

    init(id: UUID = UUID(), keyword: String, category: ExpenseCategory, createdAt: Date = .now) {
        self.id = id
        self.keyword = keyword
        self.categoryRaw = category.rawValue
        self.createdAt = createdAt
    }

    var category: ExpenseCategory {
        get { ExpenseCategory(rawValue: categoryRaw) ?? .food }
        set { categoryRaw = newValue.rawValue }
    }
}

struct ParsedBillDraft: Identifiable, Equatable {
    let id = UUID()
    var merchant: String
    var amount: Double
    var platform: PaymentPlatform
    var category: ExpenseCategory
    var sourceLabel: String
    var rawText: String = ""
}
