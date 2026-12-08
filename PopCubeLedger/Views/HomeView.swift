import SwiftData
import SwiftUI
import UIKit

enum HomeDimension: String, CaseIterable {
    case platform = "按平台"
    case category = "按消费"
}

struct HomeView: View {
    @Environment(\.modelContext) private var modelContext
    @Query(sort: \ExpenseRecord.createdAt, order: .reverse) private var records: [ExpenseRecord]
    @Query private var rules: [ClassificationRule]

    @Binding var isDarkGlass: Bool
    @Binding var monthlyBudget: Double
    let onOpenQuickAdd: (ParsedBillDraft) -> Void

    @State private var dimension: HomeDimension = .platform
    @State private var selectedPlatformFilter: PaymentPlatform? = nil
    @State private var selectedCategoryFilter: ExpenseCategory? = nil
    @State private var toastMessage: String? = nil

    private var monthRecords: [ExpenseRecord] {
        let cal = Calendar.current
        return records.filter { cal.isDate($0.createdAt, equalTo: .now, toGranularity: .month) }
    }

    private var monthTotal: Double {
        monthRecords.reduce(0) { $0 + $1.amount }
    }

    private var todayTotal: Double {
        let cal = Calendar.current
        return records
            .filter { cal.isDateInToday($0.createdAt) }
            .reduce(0) { $0 + $1.amount }
    }

    private var filteredRecords: [ExpenseRecord] {
        switch dimension {
        case .platform:
            guard let f = selectedPlatformFilter else { return records }
            return records.filter { $0.platform == f }
        case .category:
            guard let f = selectedCategoryFilter else { return records }
            return records.filter { $0.category == f }
        }
    }

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 14) {
                headerRow
                heroSummaryCard
                quickActionRow
                dualClassificationPanel
                recordsSection
            }
            .padding(.horizontal, 16)
            .padding(.top, 10)
            .padding(.bottom, 96)
        }
        .overlay(alignment: .top) {
            if let toastMessage {
                Text(toastMessage)
                    .font(.system(size: 12, weight: .bold, design: .monospaced))
                    .foregroundStyle(.black)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 7)
                    .background(PopPalette.lime, in: RoundedRectangle(cornerRadius: 4))
                    .shadow(radius: 8)
                    .padding(.top, 8)
                    .transition(.move(edge: .top).combined(with: .opacity))
            }
        }
    }

    private var headerRow: some View {
        HStack {
            HStack(spacing: 10) {
                PopCubeLogo()
                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 6) {
                        Text("POP_CUBE")
                            .font(.system(size: 15, weight: .bold, design: .monospaced))
                        Text(currentMonthBadge)
                            .font(.system(size: 11, weight: .bold, design: .monospaced))
                            .foregroundStyle(.black)
                            .padding(.horizontal, 6)
                            .padding(.vertical, 2)
                            .background(PopPalette.lime, in: RoundedRectangle(cornerRadius: 2))
                    }
                    Text("撞色像素 · 极速账本")
                        .font(.system(size: 12))
                        .opacity(0.68)
                }
            }

            Spacer()

            Button {
                isDarkGlass.toggle()
            } label: {
                Image(systemName: isDarkGlass ? "sun.max.fill" : "moon.fill")
                    .font(.system(size: 13, weight: .bold))
                    .frame(width: 32, height: 32)
                    .diagonalGlass(isDark: isDarkGlass, cornerRadius: 4)
            }
            .buttonStyle(.plain)

            Button {
                onOpenQuickAdd(
                    ParsedBillDraft(
                        merchant: "日常消费",
                        amount: 0,
                        platform: .wechat,
                        category: .food,
                        sourceLabel: "手动记一笔"
                    )
                )
            } label: {
                Text("+ 记一笔")
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(.white)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 8)
                    .background(PopPalette.vermilion, in: RoundedRectangle(cornerRadius: 4))
            }
            .buttonStyle(.plain)
        }
    }

    private var heroSummaryCard: some View {
        let ratio = monthlyBudget > 0 ? min(1.0, monthTotal / monthlyBudget) : 0
        let usedPct = Int((ratio * 100).rounded())
        let remaining = max(0, monthlyBudget - monthTotal)
        let blockCount = 14
        let filledCount = min(blockCount, Int((ratio * Double(blockCount)).rounded()))
        let clashColors: [Color] = [
            PopPalette.lime, PopPalette.lime, PopPalette.emerald, PopPalette.emerald,
            PopPalette.cobalt, PopPalette.cobalt, PopPalette.purple, PopPalette.purple,
            PopPalette.yellow, PopPalette.vermilion
        ]

        return VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 4) {
                    HStack(spacing: 6) {
                        Text("本月总支出")
                            .font(.system(size: 12, weight: .medium, design: .monospaced))
                            .foregroundStyle(.white.opacity(0.88))
                        Text("6 平台")
                            .font(.system(size: 11, weight: .bold, design: .monospaced))
                            .foregroundStyle(.white)
                            .padding(.horizontal, 6)
                            .padding(.vertical, 2)
                            .background(PopPalette.cobalt, in: RoundedRectangle(cornerRadius: 2))
                    }

                    Text("¥\(monthTotal, specifier: "%.2f")")
                        .font(.system(size: 32, weight: .bold, design: .monospaced))
                        .foregroundStyle(.white)
                        .monospacedDigit()
                }

                Spacer()

                VStack(alignment: .trailing, spacing: 4) {
                    Text("今日")
                        .font(.system(size: 11, weight: .bold, design: .monospaced))
                        .foregroundStyle(.white)
                        .padding(.horizontal, 6)
                        .padding(.vertical, 2)
                        .background(PopPalette.vermilion, in: RoundedRectangle(cornerRadius: 2))

                    Text("¥\(todayTotal, specifier: "%.2f")")
                        .font(.system(size: 15, weight: .bold, design: .monospaced))
                        .foregroundStyle(Color(hex: "#D9F99D"))
                        .monospacedDigit()
                }
            }

            VStack(spacing: 6) {
                HStack(spacing: 4) {
                    ForEach(0..<blockCount, id: \.self) { index in
                        let active = index < filledCount
                        let colorIndex = min(clashColors.count - 1, Int(Double(index) / Double(blockCount) * Double(clashColors.count)))
                        RoundedRectangle(cornerRadius: 2)
                            .fill(active ? clashColors[colorIndex] : Color.white.opacity(0.15))
                            .frame(height: 11)
                            .overlay(
                                RoundedRectangle(cornerRadius: 2)
                                    .stroke(Color.white.opacity(0.25), lineWidth: 0.7)
                            )
                    }
                }

                HStack {
                    Text("USED \(usedPct)%")
                    Spacer()
                    Text("余 ¥\(Int(remaining)) / \(Int(monthlyBudget))")
                }
                .font(.system(size: 11, weight: .medium, design: .monospaced))
                .foregroundStyle(.white.opacity(0.86))
            }
        }
        .padding(16)
        .heroClashGlass(isDark: isDarkGlass)
    }

    private var quickActionRow: some View {
        HStack(spacing: 8) {
            Button {
                let clipboard = UIPasteboard.general.string ?? ""
                if !clipboard.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                    let draft = BillOCRParser.parse(rawText: clipboard, customRules: rules, sourceLabel: "剪贴板截屏识别")
                    onOpenQuickAdd(draft)
                } else {
                    let sample = BillOCRParser.parse(
                        rawText: "美团外卖 支付成功 实付 ¥36.50 商户：霸王茶姬",
                        customRules: rules,
                        sourceLabel: "快捷识别演示"
                    )
                    onOpenQuickAdd(sample)
                }
            } label: {
                HStack(spacing: 10) {
                    ZStack {
                        RoundedRectangle(cornerRadius: 3)
                            .fill(PopPalette.lime)
                            .frame(width: 32, height: 32)
                        Image(systemName: "viewfinder")
                            .font(.system(size: 15, weight: .bold))
                            .foregroundStyle(.black)
                    }
                    VStack(alignment: .leading, spacing: 2) {
                        Text("操作按钮 · 剪贴板识单")
                            .font(.system(size: 12, weight: .bold))
                            .lineLimit(1)
                        Text("URL 捷径传参")
                            .font(.system(size: 11, design: .monospaced))
                            .opacity(0.70)
                    }
                    Spacer(minLength: 0)
                }
                .padding(10)
                .diagonalGlass(isDark: isDarkGlass, cornerRadius: 4)
                .overlay(alignment: .topLeading) {
                    PixelCornerBracket(color: PopPalette.lime, isTopLeading: true)
                }
            }
            .buttonStyle(.plain)
            .frame(maxWidth: .infinity)

            Button {
                let coffee = ExpenseRecord(
                    merchant: "瑞幸咖啡",
                    amount: 16.00,
                    platform: .wechat,
                    category: .food
                )
                modelContext.insert(coffee)
                try? modelContext.save()
                showToast("☕ 已速记 瑞幸咖啡 -¥16")
            } label: {
                HStack(spacing: 8) {
                    Text("☕")
                        .font(.system(size: 15))
                        .frame(width: 28, height: 28)
                        .background(PopPalette.yellow, in: RoundedRectangle(cornerRadius: 3))
                    VStack(alignment: .leading, spacing: 1) {
                        Text("咖啡")
                            .font(.system(size: 12, weight: .bold))
                        Text("-¥16")
                            .font(.system(size: 11, weight: .bold, design: .monospaced))
                            .opacity(0.75)
                    }
                }
                .padding(10)
                .diagonalGlass(isDark: isDarkGlass, cornerRadius: 4)
            }
            .buttonStyle(.plain)
        }
    }

    private var dualClassificationPanel: some View {
        VStack(spacing: 10) {
            HStack {
                HStack(spacing: 6) {
                    Text("首页分类")
                        .font(.system(size: 12, weight: .bold, design: .monospaced))
                    if let activeName = activeFilterName {
                        Text(activeName)
                            .font(.system(size: 11, weight: .bold))
                            .foregroundStyle(.white)
                            .padding(.horizontal, 6)
                            .padding(.vertical, 2)
                            .background(PopPalette.vermilion, in: RoundedRectangle(cornerRadius: 2))
                    }
                }

                Spacer()

                HStack(spacing: 2) {
                    ForEach(HomeDimension.allCases, id: \.self) { dim in
                        let selected = dimension == dim
                        Button {
                            withAnimation(.snappy(duration: 0.22)) {
                                dimension = dim
                                selectedPlatformFilter = nil
                                selectedCategoryFilter = nil
                            }
                        } label: {
                            Text(dim.rawValue)
                                .font(.system(size: 12, weight: selected ? .bold : .medium))
                                .foregroundStyle(selected ? .black : (isDarkGlass ? .white.opacity(0.75) : .black.opacity(0.65)))
                                .padding(.horizontal, 10)
                                .padding(.vertical, 5)
                                .background(selected ? PopPalette.lime : Color.clear, in: RoundedRectangle(cornerRadius: 3))
                        }
                        .buttonStyle(.plain)
                    }
                }
                .padding(2)
                .background(
                    (isDarkGlass ? Color.black.opacity(0.32) : Color.black.opacity(0.08)),
                    in: RoundedRectangle(cornerRadius: 4)
                )
            }

            if dimension == .platform {
                platformGrid
            } else {
                categoryGrid
            }
        }
        .padding(12)
        .diagonalGlass(isDark: isDarkGlass, cornerRadius: 5)
    }

    private var platformGrid: some View {
        let totals = Dictionary(grouping: records, by: { $0.platform }).mapValues { $0.reduce(0) { $0 + $1.amount } }
        let maxVal = max(totals.values.max() ?? 1, 1)
        let columns = [GridItem(.flexible(), spacing: 8), GridItem(.flexible(), spacing: 8), GridItem(.flexible(), spacing: 8)]

        return LazyVGrid(columns: columns, spacing: 8) {
            ForEach(PaymentPlatform.allCases) { plat in
                let val = totals[plat] ?? 0
                let pct = max(0.12, val / maxVal)
                let active = selectedPlatformFilter == plat
                classificationTile(
                    emoji: plat.emoji,
                    title: plat.rawValue,
                    amount: val,
                    progress: pct,
                    badgeBg: plat.badgeBackground,
                    badgeFg: plat.badgeForeground,
                    gradient: plat.gradientColors,
                    isActive: active
                ) {
                    selectedPlatformFilter = active ? nil : plat
                }
            }
        }
    }

    private var categoryGrid: some View {
        let totals = Dictionary(grouping: records, by: { $0.category }).mapValues { $0.reduce(0) { $0 + $1.amount } }
        let maxVal = max(totals.values.max() ?? 1, 1)
        let columns = [GridItem(.flexible(), spacing: 8), GridItem(.flexible(), spacing: 8), GridItem(.flexible(), spacing: 8)]

        return LazyVGrid(columns: columns, spacing: 8) {
            ForEach(ExpenseCategory.allCases) { cat in
                let val = totals[cat] ?? 0
                let pct = max(0.12, val / maxVal)
                let active = selectedCategoryFilter == cat
                classificationTile(
                    emoji: cat.emoji,
                    title: cat.rawValue,
                    amount: val,
                    progress: pct,
                    badgeBg: cat.blockColor,
                    badgeFg: .white,
                    gradient: cat.gradientColors,
                    isActive: active
                ) {
                    selectedCategoryFilter = active ? nil : cat
                }
            }
        }
    }

    private func classificationTile(
        emoji: String,
        title: String,
        amount: Double,
        progress: Double,
        badgeBg: Color,
        badgeFg: Color,
        gradient: [Color],
        isActive: Bool,
        action: @escaping () -> Void
    ) -> some View {
        Button(action: action) {
            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Text(emoji)
                        .font(.system(size: 12))
                        .frame(width: 22, height: 22)
                        .background(badgeBg, in: RoundedRectangle(cornerRadius: 2))
                        .foregroundStyle(badgeFg)
                    Spacer()
                    Text(title)
                        .font(.system(size: 12, weight: .bold))
                        .lineLimit(1)
                }

                Text("¥\(Int(amount.rounded()))")
                    .font(.system(size: 13, weight: .bold, design: .monospaced))
                    .monospacedDigit()

                GeometryReader { geo in
                    ZStack(alignment: .leading) {
                        RoundedRectangle(cornerRadius: 1)
                            .fill(isDarkGlass ? Color.white.opacity(0.12) : Color.black.opacity(0.08))
                        RoundedRectangle(cornerRadius: 1)
                            .fill(LinearGradient(colors: gradient, startPoint: .leading, endPoint: .trailing))
                            .frame(width: geo.size.width * progress)
                    }
                }
                .frame(height: 5)
            }
            .padding(9)
            .diagonalGlass(isDark: isDarkGlass, cornerRadius: 4, highlightBorder: isActive ? badgeBg : nil)
        }
        .buttonStyle(.plain)
    }

    private var recordsSection: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text(activeFilterName.map { "\($0) · 明细流水" } ?? "明细流水 · 斜向渐变玻璃")
                    .font(.system(size: 12, weight: .bold, design: .monospaced))
                    .opacity(0.80)
                Spacer()
                if activeFilterName != nil {
                    Button("全部 ✕") {
                        selectedPlatformFilter = nil
                        selectedCategoryFilter = nil
                    }
                    .font(.system(size: 12, weight: .bold))
                    .padding(.horizontal, 8)
                    .padding(.vertical, 3)
                    .background(Color.white.opacity(0.18), in: RoundedRectangle(cornerRadius: 2))
                    .buttonStyle(.plain)
                }
            }

            if filteredRecords.isEmpty {
                Text("暂无该分类消费记录，点击右上角「+ 记一笔」或长按操作按钮入账")
                    .font(.system(size: 12))
                    .opacity(0.70)
                    .frame(maxWidth: .infinity)
                    .padding(20)
                    .diagonalGlass(isDark: isDarkGlass, cornerRadius: 4)
            } else {
                LazyVStack(spacing: 8) {
                    ForEach(filteredRecords) { record in
                        ExpenseRowCard(record: record, isDark: isDarkGlass)
                            .contextMenu {
                                Button(role: .destructive) {
                                    modelContext.delete(record)
                                    try? modelContext.save()
                                } label: {
                                    Label("删除这条记录", systemImage: "trash")
                                }
                            }
                    }
                }
            }
        }
    }

    private var activeFilterName: String? {
        dimension == .platform ? selectedPlatformFilter?.rawValue : selectedCategoryFilter?.rawValue
    }

    private var currentMonthBadge: String {
        let month = Calendar.current.component(.month, from: .now)
        return "\(month)月"
    }

    private func showToast(_ text: String) {
        withAnimation(.spring(duration: 0.3)) {
            toastMessage = text
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 2.0) {
            withAnimation {
                toastMessage = nil
            }
        }
    }
}

struct ExpenseRowCard: View {
    let record: ExpenseRecord
    let isDark: Bool

    var body: some View {
        HStack(spacing: 12) {
            Text(record.category.emoji)
                .font(.system(size: 17))
                .frame(width: 36, height: 36)
                .background(record.category.blockColor, in: RoundedRectangle(cornerRadius: 3))

            VStack(alignment: .leading, spacing: 4) {
                Text(record.merchant)
                    .font(.system(size: 13, weight: .bold))
                    .lineLimit(1)

                HStack(spacing: 6) {
                    Text(record.platform.rawValue)
                        .font(.system(size: 11, weight: .bold))
                        .foregroundStyle(record.platform.badgeForeground)
                        .padding(.horizontal, 6)
                        .padding(.vertical, 2)
                        .background(record.platform.badgeBackground, in: RoundedRectangle(cornerRadius: 2))

                    Text(record.category.rawValue)
                        .font(.system(size: 12))
                        .opacity(0.72)

                    Text(shortTime(record.createdAt))
                        .font(.system(size: 11, design: .monospaced))
                        .opacity(0.55)
                }
            }

            Spacer(minLength: 8)

            Text("-¥\(record.amount, specifier: "%.2f")")
                .font(.system(size: 14, weight: .bold, design: .monospaced))
                .monospacedDigit()
        }
        .padding(12)
        // 135° Diagonal Heavy-to-Light Glassmorphism on every detail card
        .diagonalGlass(isDark: isDark, cornerRadius: 4)
    }

    private func shortTime(_ date: Date) -> String {
        let cal = Calendar.current
        let fmt = DateFormatter()
        if cal.isDateInToday(date) {
            fmt.dateFormat = "HH:mm"
        } else if cal.isDateInYesterday(date) {
            return "昨天"
        } else {
            fmt.dateFormat = "MM-dd"
        }
        return fmt.string(from: date)
    }
}
