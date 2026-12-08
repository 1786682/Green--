import SwiftData
import SwiftUI
import UIKit

struct ShortcutsView: View {
    @Environment(\.modelContext) private var modelContext
    @Query(sort: \ClassificationRule.createdAt, order: .reverse) private var rules: [ClassificationRule]
    @Query(sort: \ExpenseRecord.createdAt, order: .reverse) private var records: [ExpenseRecord]

    let isDark: Bool
    @Binding var monthlyBudget: Double
    let onTestParsedDraft: (ParsedBillDraft) -> Void

    @State private var newKeyword = ""
    @State private var newCategory: ExpenseCategory = .food
    @State private var testOcrText = "美团外卖 支付成功 实付 ¥36.50 商户：霸王茶姬(科技园店)"
    @State private var copiedBanner = false
    @State private var budgetInput = ""

    private let urlTemplate = "popcube://quick-add?raw="

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 14) {
                header
                actionButtonSetupCard
                liveParserTestCard
                rulesCard
                budgetAndBackupCard
            }
            .padding(.horizontal, 16)
            .padding(.top, 10)
            .padding(.bottom, 96)
        }
        .onAppear {
            budgetInput = String(Int(monthlyBudget))
        }
    }

    private var header: some View {
        HStack {
            VStack(alignment: .leading, spacing: 2) {
                Text("ACTION_BUTTON_IO")
                    .font(.system(size: 11, weight: .bold, design: .monospaced))
                    .opacity(0.65)
                Text("快捷指令与分类规则")
                    .font(.system(size: 18, weight: .bold))
            }
            Spacer()
        }
    }

    private var actionButtonSetupCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("⚡ 侧边操作按钮绑定流程")
                    .font(.system(size: 13, weight: .bold))
                Spacer()
                Text("URL + Intent")
                    .font(.system(size: 11, weight: .bold, design: .monospaced))
                    .foregroundStyle(.white)
                    .padding(.horizontal, 6)
                    .padding(.vertical, 2)
                    .background(PopPalette.cobalt, in: RoundedRectangle(cornerRadius: 2))
            }

            stepBox(
                step: "1",
                title: "在「快捷指令」新建指令",
                detail: "添加动作：① 截取屏幕 → ② 从图像提取文本 → ③ URL 编码"
            )
            stepBox(
                step: "2",
                title: "打开 URL 传参（或调用本 App 动作）",
                detail: "popcube://quick-add?raw=[URL编码后的文本]（加 &silent=1 可静默直接入账）"
            )
            stepBox(
                step: "3",
                title: "绑定到机身左侧操作按钮",
                detail: "系统「设置 → 操作按钮 → 快捷指令」选中新建的记账指令"
            )

            Button {
                UIPasteboard.general.string = urlTemplate
                copiedBanner = true
                DispatchQueue.main.asyncAfter(deadline: .now() + 2) { copiedBanner = false }
            } label: {
                Text(copiedBanner ? "✓ 已复制 URL 前缀" : "复制 URL Scheme 前缀 (popcube://quick-add?raw=)")
                    .font(.system(size: 12, weight: .bold, design: .monospaced))
                    .foregroundStyle(.black)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 10)
                    .background(PopPalette.lime, in: RoundedRectangle(cornerRadius: 4))
            }
            .buttonStyle(.plain)
        }
        .padding(14)
        .diagonalGlass(isDark: isDark, cornerRadius: 5)
    }

    private func stepBox(step: String, title: String, detail: String) -> some View {
        HStack(alignment: .top, spacing: 10) {
            Text(step)
                .font(.system(size: 11, weight: .bold, design: .monospaced))
                .foregroundStyle(.white)
                .frame(width: 20, height: 20)
                .background(PopPalette.vermilion, in: RoundedRectangle(cornerRadius: 2))

            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                    .font(.system(size: 12, weight: .bold))
                Text(detail)
                    .font(.system(size: 11))
                    .opacity(0.72)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(10)
        .diagonalGlass(isDark: isDark, cornerRadius: 4)
    }

    private var liveParserTestCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("🧪 截屏识别传参调试台")
                .font(.system(size: 13, weight: .bold))

            TextEditor(text: $testOcrText)
                .font(.system(size: 12, design: .monospaced))
                .scrollContentBackground(.hidden)
                .frame(height: 68)
                .padding(8)
                .background(isDark ? Color.black.opacity(0.28) : Color.white.opacity(0.55), in: RoundedRectangle(cornerRadius: 4))

            Button {
                let draft = BillOCRParser.parse(rawText: testOcrText, customRules: rules, sourceLabel: "本地解析测试")
                onTestParsedDraft(draft)
            } label: {
                Text("解析并弹出确认窗")
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(.white)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 10)
                    .background(PopPalette.cobalt, in: RoundedRectangle(cornerRadius: 4))
            }
            .buttonStyle(.plain)
        }
        .padding(14)
        .diagonalGlass(isDark: isDark, cornerRadius: 5)
    }

    private var rulesCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("🏷️ 关键词自动归类规则")
                .font(.system(size: 13, weight: .bold))

            HStack(spacing: 8) {
                TextField("如：霸王茶姬", text: $newKeyword)
                    .font(.system(size: 12))
                    .padding(.horizontal, 10)
                    .padding(.vertical, 8)
                    .background(isDark ? Color.black.opacity(0.28) : Color.white.opacity(0.65), in: RoundedRectangle(cornerRadius: 4))

                Picker("分类", selection: $newCategory) {
                    ForEach(ExpenseCategory.allCases) { cat in
                        Text("\(cat.emoji) \(cat.rawValue)").tag(cat)
                    }
                }
                .labelsHidden()
                .tint(isDark ? .white : .black)

                Button("添加") {
                    let trimmed = newKeyword.trimmingCharacters(in: .whitespacesAndNewlines)
                    guard !trimmed.isEmpty else { return }
                    modelContext.insert(ClassificationRule(keyword: trimmed, category: newCategory))
                    try? modelContext.save()
                    newKeyword = ""
                }
                .font(.system(size: 12, weight: .bold))
                .foregroundStyle(.black)
                .padding(.horizontal, 12)
                .padding(.vertical, 8)
                .background(PopPalette.lime, in: RoundedRectangle(cornerRadius: 4))
                .buttonStyle(.plain)
            }

            LazyVGrid(columns: [GridItem(.adaptive(minimum: 115), spacing: 6)], spacing: 6) {
                ForEach(rules) { rule in
                    HStack(spacing: 4) {
                        Text("\(rule.keyword) → \(rule.category.emoji)\(rule.category.rawValue)")
                            .font(.system(size: 11, weight: .medium))
                            .lineLimit(1)
                        Spacer(minLength: 2)
                        Button {
                            modelContext.delete(rule)
                            try? modelContext.save()
                        } label: {
                            Image(systemName: "xmark")
                                .font(.system(size: 10, weight: .bold))
                                .opacity(0.65)
                        }
                        .buttonStyle(.plain)
                    }
                    .padding(.horizontal, 8)
                    .padding(.vertical, 6)
                    .background(isDark ? Color.white.opacity(0.10) : Color.white.opacity(0.55), in: RoundedRectangle(cornerRadius: 3))
                }
            }
        }
        .padding(14)
        .diagonalGlass(isDark: isDark, cornerRadius: 5)
    }

    private var budgetAndBackupCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("💾 月度预算与本地账单备份")
                .font(.system(size: 13, weight: .bold))

            HStack(spacing: 8) {
                Text("月预算 ¥")
                    .font(.system(size: 12))
                    .opacity(0.75)
                TextField("5000", text: $budgetInput)
                    .keyboardType(.numberPad)
                    .font(.system(size: 13, weight: .bold, design: .monospaced))
                    .padding(.horizontal, 10)
                    .padding(.vertical, 6)
                    .background(isDark ? Color.black.opacity(0.28) : Color.white.opacity(0.65), in: RoundedRectangle(cornerRadius: 4))

                Button("保存") {
                    if let val = Double(budgetInput), val > 0 {
                        monthlyBudget = val
                    }
                }
                .font(.system(size: 12, weight: .bold))
                .foregroundStyle(.white)
                .padding(.horizontal, 12)
                .padding(.vertical, 7)
                .background(PopPalette.vermilion, in: RoundedRectangle(cornerRadius: 4))
                .buttonStyle(.plain)
            }

            ShareLink(item: exportCSV()) {
                Label("导出 CSV 账单备份（共 \(records.count) 笔）", systemImage: "square.and.arrow.up")
                    .font(.system(size: 12, weight: .bold))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 10)
                    .diagonalGlass(isDark: isDark, cornerRadius: 4)
            }
            .buttonStyle(.plain)
        }
        .padding(14)
        .diagonalGlass(isDark: isDark, cornerRadius: 5)
    }

    private func exportCSV() -> String {
        let fmt = DateFormatter()
        fmt.dateFormat = "yyyy-MM-dd HH:mm:ss"
        var lines = ["时间,商户,平台,分类,金额"]
        for r in records {
            let safeMerchant = r.merchant.replacingOccurrences(of: ",", with: " ")
            lines.append("\(fmt.string(from: r.createdAt)),\(safeMerchant),\(r.platform.rawValue),\(r.category.rawValue),\(String(format: "%.2f", r.amount))")
        }
        return lines.joined(separator: "\n")
    }
}
