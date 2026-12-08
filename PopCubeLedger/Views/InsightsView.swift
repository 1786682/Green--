import SwiftData
import SwiftUI

struct InsightsView: View {
    @Query(sort: \ExpenseRecord.createdAt, order: .reverse) private var records: [ExpenseRecord]
    let isDark: Bool

    @State private var mode: HomeDimension = .platform

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 14) {
                HStack {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("POP_ANALYTICS")
                            .font(.system(size: 11, weight: .bold, design: .monospaced))
                            .opacity(0.65)
                        Text("撞色统计矩阵")
                            .font(.system(size: 18, weight: .bold))
                    }
                    Spacer()

                    HStack(spacing: 2) {
                        ForEach(HomeDimension.allCases, id: \.self) { dim in
                            let active = mode == dim
                            Button {
                                mode = dim
                            } label: {
                                Text(dim.rawValue)
                                    .font(.system(size: 12, weight: .bold))
                                    .foregroundStyle(active ? .white : (isDark ? .white.opacity(0.70) : .black.opacity(0.70)))
                                    .padding(.horizontal, 10)
                                    .padding(.vertical, 6)
                                    .background(active ? PopPalette.vermilion : Color.clear, in: RoundedRectangle(cornerRadius: 3))
                            }
                            .buttonStyle(.plain)
                        }
                    }
                    .padding(3)
                    .diagonalGlass(isDark: isDark, cornerRadius: 4)
                }

                breakdownCard
                sevenDayTrendCard
            }
            .padding(.horizontal, 16)
            .padding(.top, 10)
            .padding(.bottom, 96)
        }
    }

    private var breakdownCard: some View {
        let total = max(records.reduce(0) { $0 + $1.amount }, 0)

        return VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(mode == .platform ? "六大平台撞色占比" : "消费分类撞色占比")
                    .font(.system(size: 13, weight: .bold))
                Spacer()
                Text("¥\(total, specifier: "%.2f")")
                    .font(.system(size: 12, weight: .bold, design: .monospaced))
                    .foregroundStyle(.white)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 3)
                    .background(PopPalette.cobalt, in: RoundedRectangle(cornerRadius: 2))
            }

            if mode == .platform {
                platformBreakdownRows(total: total)
            } else {
                categoryBreakdownRows(total: total)
            }
        }
        .padding(14)
        .diagonalGlass(isDark: isDark, cornerRadius: 5)
    }

    @ViewBuilder
    private func platformBreakdownRows(total: Double) -> some View {
        let grouped = Dictionary(grouping: records, by: { $0.platform }).mapValues { $0.reduce(0) { $0 + $1.amount } }
        let sorted = PaymentPlatform.allCases.sorted { (grouped[$0] ?? 0) > (grouped[$1] ?? 0) }
        let maxVal = max(grouped.values.max() ?? 1, 1)

        ForEach(sorted) { plat in
            let val = grouped[plat] ?? 0
            let pct = total > 0 ? Int((val / total * 100).rounded()) : 0
            let ratio = val / maxVal
            barRow(
                label: plat.rawValue,
                emoji: plat.emoji,
                badgeBg: plat.badgeBackground,
                badgeFg: plat.badgeForeground,
                gradient: plat.gradientColors,
                amount: val,
                pct: pct,
                ratio: ratio
            )
        }
    }

    @ViewBuilder
    private func categoryBreakdownRows(total: Double) -> some View {
        let grouped = Dictionary(grouping: records, by: { $0.category }).mapValues { $0.reduce(0) { $0 + $1.amount } }
        let sorted = ExpenseCategory.allCases.sorted { (grouped[$0] ?? 0) > (grouped[$1] ?? 0) }
        let maxVal = max(grouped.values.max() ?? 1, 1)

        ForEach(sorted) { cat in
            let val = grouped[cat] ?? 0
            let pct = total > 0 ? Int((val / total * 100).rounded()) : 0
            let ratio = val / maxVal
            barRow(
                label: cat.rawValue,
                emoji: cat.emoji,
                badgeBg: cat.blockColor,
                badgeFg: .white,
                gradient: cat.gradientColors,
                amount: val,
                pct: pct,
                ratio: ratio
            )
        }
    }

    private func barRow(
        label: String,
        emoji: String,
        badgeBg: Color,
        badgeFg: Color,
        gradient: [Color],
        amount: Double,
        pct: Int,
        ratio: Double
    ) -> some View {
        VStack(spacing: 6) {
            HStack {
                Text("\(emoji) \(label)")
                    .font(.system(size: 11, weight: .bold))
                    .foregroundStyle(badgeFg)
                    .padding(.horizontal, 7)
                    .padding(.vertical, 2)
                    .background(badgeBg, in: RoundedRectangle(cornerRadius: 2))

                Spacer()

                Text("\(pct)% · ¥\(amount, specifier: "%.2f")")
                    .font(.system(size: 12, weight: .bold, design: .monospaced))
                    .monospacedDigit()
            }

            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    RoundedRectangle(cornerRadius: 2)
                        .fill(isDark ? Color.white.opacity(0.10) : Color.black.opacity(0.08))
                    RoundedRectangle(cornerRadius: 2)
                        .fill(LinearGradient(colors: gradient, startPoint: .leading, endPoint: .trailing))
                        .frame(width: max(4, geo.size.width * ratio))
                }
            }
            .frame(height: 9)
        }
    }

    private var sevenDayTrendCard: some View {
        let days = lastSevenDaysData()
        let maxVal = max(days.map(\.total).max() ?? 1, 1)
        let barColors: [Color] = [
            PopPalette.cobalt, PopPalette.purple, Color(hex: "#EC4899"),
            PopPalette.vermilion, PopPalette.yellow, PopPalette.emerald, PopPalette.lime
        ]

        return VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("近 7 天撞色柱状图")
                    .font(.system(size: 13, weight: .bold))
                Spacer()
                Text("7D")
                    .font(.system(size: 11, weight: .bold, design: .monospaced))
                    .foregroundStyle(.black)
                    .padding(.horizontal, 6)
                    .padding(.vertical, 2)
                    .background(PopPalette.lime, in: RoundedRectangle(cornerRadius: 2))
            }

            HStack(alignment: .bottom, spacing: 8) {
                ForEach(Array(days.enumerated()), id: \.offset) { idx, item in
                    let heightRatio = item.total > 0 ? max(0.12, item.total / maxVal) : 0.06
                    VStack(spacing: 6) {
                        Spacer(minLength: 0)
                        RoundedRectangle(cornerRadius: 2)
                            .fill(barColors[idx % barColors.count])
                            .frame(height: 92 * heightRatio)
                            .overlay(
                                RoundedRectangle(cornerRadius: 2)
                                    .stroke(Color.white.opacity(0.45), lineWidth: 1)
                            )
                        Text(item.label)
                            .font(.system(size: 11, weight: .medium, design: .monospaced))
                            .opacity(0.75)
                    }
                    .frame(maxWidth: .infinity)
                }
            }
            .frame(height: 118)
        }
        .padding(14)
        .diagonalGlass(isDark: isDark, cornerRadius: 5)
    }

    private func lastSevenDaysData() -> [(label: String, total: Double)] {
        let cal = Calendar.current
        let fmt = DateFormatter()
        fmt.dateFormat = "E"
        fmt.locale = Locale(identifier: "zh_CN")

        return (-6...0).map { offset in
            let day = cal.date(byAdding: .day, value: offset, to: .now) ?? .now
            let sum = records
                .filter { cal.isDate($0.createdAt, inSameDayAs: day) }
                .reduce(0) { $0 + $1.amount }
            let label = offset == 0 ? "今" : (offset == -1 ? "昨" : fmt.string(from: day).replacingOccurrences(of: "周", with: ""))
            return (label, sum)
        }
    }
}
