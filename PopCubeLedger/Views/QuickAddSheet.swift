import SwiftData
import SwiftUI

struct QuickAddSheet: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.modelContext) private var modelContext

    let isDark: Bool
    @State private var amountText: String
    @State private var merchant: String
    @State private var platform: PaymentPlatform
    @State private var category: ExpenseCategory
    private let sourceLabel: String

    init(draft: ParsedBillDraft, isDark: Bool) {
        self.isDark = isDark
        self._amountText = State(initialValue: draft.amount > 0 ? String(format: "%.2f", draft.amount) : "")
        self._merchant = State(initialValue: draft.merchant)
        self._platform = State(initialValue: draft.platform)
        self._category = State(initialValue: draft.category)
        self.sourceLabel = draft.sourceLabel
    }

    var body: some View {
        ZStack {
            AmbientClashBackground(isDark: isDark)

            VStack(alignment: .leading, spacing: 18) {
                HStack {
                    HStack(spacing: 8) {
                        Text("\(platform.emoji) \(platform.rawValue)")
                            .font(.system(size: 12, weight: .bold))
                            .foregroundStyle(platform.badgeForeground)
                            .padding(.horizontal, 10)
                            .padding(.vertical, 4)
                            .background(platform.badgeBackground, in: RoundedRectangle(cornerRadius: 3))

                        Text(sourceLabel)
                            .font(.system(size: 12, design: .monospaced))
                            .opacity(0.70)
                    }

                    Spacer()

                    Button("取消") {
                        dismiss()
                    }
                    .font(.system(size: 13, weight: .medium))
                    .opacity(0.75)
                    .buttonStyle(.plain)
                }

                // Large Monospace Amount Input
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    Text("¥")
                        .font(.system(size: 26, weight: .bold, design: .monospaced))
                        .opacity(0.70)
                    TextField("0.00", text: $amountText)
                        .keyboardType(.decimalPad)
                        .font(.system(size: 38, weight: .bold, design: .monospaced))
                        .monospacedDigit()
                }
                .padding(.bottom, 8)
                .overlay(alignment: .bottom) {
                    Rectangle().fill(Color.white.opacity(0.18)).frame(height: 1)
                }

                // Merchant & Platform Fields
                HStack(spacing: 10) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text("商户 / 摘要")
                            .font(.system(size: 11))
                            .opacity(0.65)
                        TextField("输入商户名", text: $merchant)
                            .font(.system(size: 13, weight: .semibold))
                    }
                    .padding(10)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .diagonalGlass(isDark: isDark, cornerRadius: 4)

                    VStack(alignment: .leading, spacing: 4) {
                        Text("支付平台")
                            .font(.system(size: 11))
                            .opacity(0.65)
                        Picker("平台", selection: $platform) {
                            ForEach(PaymentPlatform.allCases) { p in
                                Text("\(p.emoji) \(p.rawValue)").tag(p)
                            }
                        }
                        .labelsHidden()
                        .tint(isDark ? .white : .black)
                    }
                    .padding(10)
                    .diagonalGlass(isDark: isDark, cornerRadius: 4)
                }

                // Category Color-Block Chips
                VStack(alignment: .leading, spacing: 8) {
                    Text("消费分类")
                        .font(.system(size: 12))
                        .opacity(0.70)

                    LazyVGrid(columns: [GridItem(.adaptive(minimum: 84), spacing: 8)], spacing: 8) {
                        ForEach(ExpenseCategory.allCases) { cat in
                            let active = category == cat
                            Button {
                                category = cat
                            } label: {
                                Text("\(cat.emoji) \(cat.rawValue)")
                                    .font(.system(size: 12, weight: .bold))
                                    .foregroundStyle(active ? .white : (isDark ? .white.opacity(0.85) : .black.opacity(0.85)))
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 9)
                                    .background(
                                        active ? cat.blockColor : (isDark ? Color.white.opacity(0.10) : Color.white.opacity(0.60)),
                                        in: RoundedRectangle(cornerRadius: 4)
                                    )
                            }
                            .buttonStyle(.plain)
                        }
                    }
                }

                Spacer()

                Button {
                    saveRecord()
                } label: {
                    Text("确认入账")
                        .font(.system(size: 14, weight: .bold))
                        .foregroundStyle(.black)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 14)
                        .background(PopPalette.lime, in: RoundedRectangle(cornerRadius: 4))
                }
                .buttonStyle(.plain)
            }
            .padding(20)
            .foregroundStyle(isDark ? .white : Color(hex: "#0F172A"))
        }
        .presentationDetents([.medium])
        .presentationDragIndicator(.visible)
    }

    private func saveRecord() {
        let parsedAmount = Double(amountText.replacingOccurrences(of: ",", with: ".")) ?? 0
        guard parsedAmount > 0 else { return }
        let finalMerchant = merchant.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            ? "\(platform.rawValue)消费"
            : merchant.trimmingCharacters(in: .whitespacesAndNewlines)

        let record = ExpenseRecord(
            merchant: finalMerchant,
            amount: parsedAmount,
            platform: platform,
            category: category,
            createdAt: .now
        )
        modelContext.insert(record)
        try? modelContext.save()
        dismiss()
    }
}
