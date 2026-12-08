import Foundation

enum BillOCRParser {
    private static let defaultKeywordRules: [(String, ExpenseCategory)] = [
        ("外卖", .food), ("茶姬", .food), ("瑞幸", .food), ("星巴克", .food),
        ("麦当劳", .food), ("肯德基", .food), ("奶茶", .food), ("咖啡", .food),
        ("餐饮", .food), ("美食", .food), ("沙拉", .food), ("零食", .food),
        ("打车", .transport), ("高德", .transport), ("滴滴", .transport),
        ("地铁", .transport), ("公交", .transport), ("加油", .transport), ("停车", .transport),
        ("电影", .entertainment), ("影城", .entertainment), ("演出", .entertainment),
        ("游戏", .entertainment), ("视频", .entertainment), ("会员", .entertainment),
        ("纸巾", .home), ("水电", .home), ("燃气", .home), ("物业", .home), ("超市", .home),
        ("保护壳", .shopping), ("充电器", .shopping), ("服饰", .shopping), ("旗舰店", .shopping)
    ]

    /// Parses raw OCR text extracted by iOS Shortcuts (or pasted manually).
    static func parse(rawText: String, customRules: [ClassificationRule] = [], sourceLabel: String = "快捷指令传参") -> ParsedBillDraft {
        let text = rawText.trimmingCharacters(in: .whitespacesAndNewlines)

        // 1. Detect payment platform by priority
        let platform = detectPlatform(in: text)

        // 2. Extract primary payment amount (prefer currency symbol or "实付/应付" lines)
        let amount = extractPrimaryAmount(from: text) ?? 0.0

        // 3. Extract merchant or summary
        let merchant = extractMerchant(from: text, fallbackPlatform: platform)

        // 4. Match category against user custom rules first, then built-in rules
        let category = matchCategory(text: text, merchant: merchant, platform: platform, customRules: customRules)

        return ParsedBillDraft(
            merchant: merchant,
            amount: amount,
            platform: platform,
            category: category,
            sourceLabel: sourceLabel,
            rawText: text
        )
    }

    /// Parses URL scheme links like:
    /// popcube://quick-add?platform=美团&amount=36.50&merchant=霸王茶姬&category=餐饮
    /// or popcube://quick-add?raw=<OCR_TEXT>&silent=0
    static func parse(url: URL, customRules: [ClassificationRule] = []) -> (draft: ParsedBillDraft, silentSave: Bool)? {
        guard url.scheme?.lowercased() == "popcube" else { return nil }
        guard let components = URLComponents(url: url, resolvingAgainstBaseURL: false) else { return nil }

        let items = Dictionary(uniqueKeysWithValues: (components.queryItems ?? []).compactMap { item -> (String, String)? in
            guard let val = item.value else { return nil }
            return (item.name.lowercased(), val)
        })

        let silentSave = items["silent"] == "1" || items["silent"]?.lowercased() == "true"

        if let raw = items["raw"], !raw.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            var draft = parse(rawText: raw, customRules: customRules, sourceLabel: "操作按钮截屏")
            if let platStr = items["platform"], let p = PaymentPlatform(rawValue: platStr) {
                draft.platform = p
            }
            if let amtStr = items["amount"], let a = Double(amtStr), a > 0 {
                draft.amount = a
            }
            if let merch = items["merchant"], !merch.isEmpty {
                draft.merchant = merch
            }
            if let catStr = items["category"] ?? items["cat"], let c = ExpenseCategory(rawValue: catStr) {
                draft.category = c
            }
            return (draft, silentSave)
        }

        let platform = items["platform"].flatMap(PaymentPlatform.init(rawValue:)) ?? .wechat
        let amount = items["amount"].flatMap(Double.init) ?? 0.0
        let merchant = (items["merchant"]?.isEmpty == false ? items["merchant"]! : "\(platform.rawValue)消费")
        let explicitCat = (items["category"] ?? items["cat"]).flatMap(ExpenseCategory.init(rawValue:))
        let category = explicitCat ?? matchCategory(text: merchant, merchant: merchant, platform: platform, customRules: customRules)

        let draft = ParsedBillDraft(
            merchant: merchant,
            amount: amount,
            platform: platform,
            category: category,
            sourceLabel: "快捷指令传参",
            rawText: url.absoluteString
        )
        return (draft, silentSave)
    }

    private static func detectPlatform(in text: String) -> PaymentPlatform {
        let ordered: [PaymentPlatform] = [.meituan, .douyin, .taobao, .jd, .alipay, .wechat]
        for p in ordered where text.contains(p.rawValue) {
            return p
        }
        return .wechat
    }

    private static func extractPrimaryAmount(from text: String) -> Double? {
        let patterns = [
            #"(?:实付|实付款|应付|支付金额|交易金额|合计)[^\d¥￥\-－]{0,8}[¥￥\-－]?\s*(\d+(?:\.\d{1,2})?)"#,
            #"[¥￥]\s*(\d+(?:\.\d{1,2})?)"#,
            #"[-－]\s*(\d+\.\d{1,2})"#,
            #"(\d+\.\d{1,2})\s*元"#
        ]
        for pattern in patterns {
            if let regex = try? NSRegularExpression(pattern: pattern),
               let match = regex.firstMatch(in: text, range: NSRange(text.startIndex..., in: text)),
               match.numberOfRanges > 1,
               let range = Range(match.range(at: 1), in: text),
               let val = Double(text[range]), val > 0 {
                return val
            }
        }
        return nil
    }

    private static func extractMerchant(from text: String, fallbackPlatform: PaymentPlatform) -> String {
        let labeledPattern = #"(?:商户|收款方|店铺|卖家|商品|商家)[：:]\s*([^\s\n]+)"#
        if let regex = try? NSRegularExpression(pattern: labeledPattern),
           let match = regex.firstMatch(in: text, range: NSRange(text.startIndex..., in: text)),
           match.numberOfRanges > 1,
           let range = Range(match.range(at: 1), in: text) {
            return String(text[range].prefix(20))
        }

        let noiseWords = [
            "美团外卖", "美团", "微信支付凭证", "微信支付", "支付宝", "抖音商城",
            "淘宝", "京东支付", "支付成功", "交易成功", "订单已完成", "付款成功",
            "实付金额", "实付款", "应付金额", "账单详情", "实付"
        ]
        var cleaned = text
        for word in noiseWords {
            cleaned = cleaned.replacingOccurrences(of: word, with: " ")
        }
        cleaned = cleaned.replacingOccurrences(of: #"[¥￥\-－]?\d+(?:\.\d{1,2})?元?"#, with: " ", options: .regularExpression)
        let tokens = cleaned.split(whereSeparator: { $0.isWhitespace || $0.isNewline })
        if let first = tokens.first(where: { $0.count >= 2 }) {
            return String(first.prefix(16))
        }
        return "\(fallbackPlatform.rawValue)消费"
    }

    private static func matchCategory(
        text: String,
        merchant: String,
        platform: PaymentPlatform,
        customRules: [ClassificationRule]
    ) -> ExpenseCategory {
        for rule in customRules {
            let kw = rule.keyword.trimmingCharacters(in: .whitespacesAndNewlines)
            if !kw.isEmpty && (text.localizedCaseInsensitiveContains(kw) || merchant.localizedCaseInsensitiveContains(kw)) {
                return rule.category
            }
        }
        for (kw, cat) in defaultKeywordRules {
            if text.localizedCaseInsensitiveContains(kw) || merchant.localizedCaseInsensitiveContains(kw) {
                return cat
            }
        }
        switch platform {
        case .meituan: return .food
        case .taobao, .jd, .douyin: return .shopping
        case .wechat, .alipay: return .food
        }
    }
}
