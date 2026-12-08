import SwiftUI

extension Color {
    init(hex: String) {
        let cleaned = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var int: UInt64 = 0
        Scanner(string: cleaned).scanHexInt64(&int)
        let r, g, b, a: UInt64
        switch cleaned.count {
        case 6:
            (r, g, b, a) = ((int >> 16) & 0xFF, (int >> 8) & 0xFF, int & 0xFF, 255)
        case 8:
            (r, g, b, a) = ((int >> 24) & 0xFF, (int >> 16) & 0xFF, (int >> 8) & 0xFF, int & 0xFF)
        default:
            (r, g, b, a) = (255, 255, 255, 255)
        }
        self.init(
            .sRGB,
            red: Double(r) / 255.0,
            green: Double(g) / 255.0,
            blue: Double(b) / 255.0,
            opacity: Double(a) / 255.0
        )
    }
}

enum PopPalette {
    static let lime = Color(hex: "#A3E635")
    static let vermilion = Color(hex: "#FF4D2D")
    static let cobalt = Color(hex: "#2563EB")
    static let emerald = Color(hex: "#10B981")
    static let purple = Color(hex: "#7C3AED")
    static let yellow = Color(hex: "#FACC15")
}

struct AmbientClashBackground: View {
    let isDark: Bool

    var body: some View {
        ZStack {
            (isDark ? Color(hex: "#07080D") : Color(hex: "#EDF1F7"))
                .ignoresSafeArea()

            // Soft multi-color ambient light pools
            GeometryReader { proxy in
                let w = proxy.size.width
                let h = proxy.size.height

                ZStack {
                    Circle()
                        .fill(PopPalette.emerald.opacity(isDark ? 0.45 : 0.42))
                        .frame(width: w * 0.72, height: w * 0.72)
                        .blur(radius: 64)
                        .position(x: w * 0.16, y: h * 0.14)

                    Circle()
                        .fill(PopPalette.cobalt.opacity(isDark ? 0.48 : 0.36))
                        .frame(width: w * 0.70, height: w * 0.70)
                        .blur(radius: 68)
                        .position(x: w * 0.88, y: h * 0.22)

                    Circle()
                        .fill(PopPalette.vermilion.opacity(isDark ? 0.36 : 0.30))
                        .frame(width: w * 0.62, height: w * 0.62)
                        .blur(radius: 62)
                        .position(x: w * 0.84, y: h * 0.58)

                    Circle()
                        .fill(PopPalette.purple.opacity(isDark ? 0.38 : 0.28))
                        .frame(width: w * 0.68, height: w * 0.68)
                        .blur(radius: 68)
                        .position(x: w * 0.18, y: h * 0.78)

                    Circle()
                        .fill(PopPalette.lime.opacity(isDark ? 0.26 : 0.38))
                        .frame(width: w * 0.56, height: w * 0.56)
                        .blur(radius: 58)
                        .position(x: w * 0.65, y: h * 0.90)

                    // Crisp geometric color-block squares refracting beneath diagonal glass
                    RoundedRectangle(cornerRadius: 4)
                        .fill(PopPalette.vermilion.opacity(isDark ? 0.38 : 0.34))
                        .frame(width: 82, height: 82)
                        .position(x: w - 58, y: 156)

                    RoundedRectangle(cornerRadius: 4)
                        .fill(PopPalette.cobalt.opacity(isDark ? 0.42 : 0.34))
                        .frame(width: 96, height: 64)
                        .position(x: 64, y: h * 0.48)

                    RoundedRectangle(cornerRadius: 4)
                        .fill(PopPalette.lime.opacity(isDark ? 0.28 : 0.38))
                        .frame(width: 92, height: 92)
                        .position(x: w - 68, y: h * 0.78)
                }
            }
            .ignoresSafeArea()

            // Crisp 14pt Square Pixel Grid Overlay
            Canvas { context, size in
                let step: CGFloat = 14
                var path = Path()
                var x: CGFloat = 0
                while x <= size.width {
                    path.move(to: CGPoint(x: x, y: 0))
                    path.addLine(to: CGPoint(x: x, y: size.height))
                    x += step
                }
                var y: CGFloat = 0
                while y <= size.height {
                    path.move(to: CGPoint(x: 0, y: y))
                    path.addLine(to: CGPoint(x: size.width, y: y))
                    y += step
                }
                let lineColor = isDark ? Color.white.opacity(0.055) : Color(hex: "#0F172A").opacity(0.055)
                context.stroke(path, with: .color(lineColor), lineWidth: 0.75)
            }
            .ignoresSafeArea()
        }
    }
}

/// 135° Diagonal Heavy-to-Light Glassmorphism Card (Top-Left frosted dense -> Bottom-Right light sheer)
struct DiagonalGlassModifier: ViewModifier {
    let isDark: Bool
    var cornerRadius: CGFloat = 4
    var highlightBorder: Color? = nil

    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
        content
            .background {
                ZStack {
                    shape.fill(.ultraThinMaterial)
                    shape.fill(
                        LinearGradient(
                            colors: isDark
                                ? [Color.white.opacity(0.26), Color.white.opacity(0.11), Color.white.opacity(0.02)]
                                : [Color.white.opacity(0.92), Color.white.opacity(0.54), Color.white.opacity(0.10)],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )
                }
            }
            .overlay {
                if let borderAccent = highlightBorder {
                    shape.stroke(borderAccent, lineWidth: 1.5)
                } else {
                    shape.stroke(
                        LinearGradient(
                            colors: isDark
                                ? [Color.white.opacity(0.50), Color.white.opacity(0.18), Color.white.opacity(0.04)]
                                : [Color.white.opacity(1.0), Color.white.opacity(0.55), Color.white.opacity(0.14)],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        ),
                        lineWidth: 1.2
                    )
                }
            }
            .shadow(color: Color.black.opacity(isDark ? 0.35 : 0.10), radius: 14, x: 0, y: 8)
    }
}

struct HeroClashGlassModifier: ViewModifier {
    let isDark: Bool

    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: 6, style: .continuous)
        content
            .background {
                ZStack {
                    shape.fill(.ultraThinMaterial)
                    shape.fill(
                        LinearGradient(
                            stops: [
                                .init(color: PopPalette.emerald.opacity(isDark ? 0.50 : 0.86), location: 0.0),
                                .init(color: PopPalette.cobalt.opacity(isDark ? 0.36 : 0.76), location: 0.48),
                                .init(color: PopPalette.purple.opacity(isDark ? 0.20 : 0.48), location: 0.80),
                                .init(color: Color.white.opacity(isDark ? 0.04 : 0.24), location: 1.0)
                            ],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )
                }
            }
            .overlay {
                shape.stroke(
                    LinearGradient(
                        colors: [Color.white.opacity(isDark ? 0.55 : 0.92), Color.white.opacity(0.10)],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    ),
                    lineWidth: 1.4
                )
            }
            .overlay(alignment: .topLeading) {
                PixelCornerBracket(color: PopPalette.lime, isTopLeading: true)
            }
            .overlay(alignment: .bottomTrailing) {
                PixelCornerBracket(color: PopPalette.vermilion, isTopLeading: false)
            }
            .shadow(color: (isDark ? Color.black : PopPalette.cobalt).opacity(0.32), radius: 18, x: 0, y: 10)
    }
}

struct PixelCornerBracket: View {
    let color: Color
    let isTopLeading: Bool

    var body: some View {
        Path { path in
            if isTopLeading {
                path.move(to: CGPoint(x: 0, y: 8))
                path.addLine(to: CGPoint(x: 0, y: 0))
                path.addLine(to: CGPoint(x: 8, y: 0))
            } else {
                path.move(to: CGPoint(x: 8, y: 0))
                path.addLine(to: CGPoint(x: 8, y: 8))
                path.addLine(to: CGPoint(x: 0, y: 8))
            }
        }
        .stroke(color, style: StrokeStyle(lineWidth: 2.2, lineCap: .square))
        .frame(width: 8, height: 8)
    }
}

struct PopCubeLogo: View {
    var body: some View {
        ZStack {
            RoundedRectangle(cornerRadius: 4)
                .fill(Color(hex: "#0B0D14"))
                .frame(width: 36, height: 36)
                .overlay(
                    RoundedRectangle(cornerRadius: 4)
                        .stroke(Color.white.opacity(0.28), lineWidth: 1)
                )

            VStack(spacing: 2) {
                HStack(spacing: 2) {
                    Rectangle().fill(PopPalette.lime).frame(width: 9, height: 9)
                    Rectangle().fill(PopPalette.cobalt).frame(width: 9, height: 9)
                }
                HStack(spacing: 2) {
                    Rectangle().fill(PopPalette.vermilion).frame(width: 9, height: 9)
                    Rectangle().fill(PopPalette.yellow).frame(width: 9, height: 9)
                }
            }
        }
    }
}

extension View {
    func diagonalGlass(isDark: Bool, cornerRadius: CGFloat = 4, highlightBorder: Color? = nil) -> some View {
        modifier(DiagonalGlassModifier(isDark: isDark, cornerRadius: cornerRadius, highlightBorder: highlightBorder))
    }

    func heroClashGlass(isDark: Bool) -> some View {
        modifier(HeroClashGlassModifier(isDark: isDark))
    }
}
