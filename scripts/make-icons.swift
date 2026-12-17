import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

let space = CGColorSpace(name: CGColorSpace.sRGB)!

func color(_ hex: UInt32, _ alpha: CGFloat = 1) -> CGColor {
    CGColor(
        srgbRed: CGFloat((hex >> 16) & 0xff) / 255,
        green: CGFloat((hex >> 8) & 0xff) / 255,
        blue: CGFloat(hex & 0xff) / 255,
        alpha: alpha
    )
}

func roundedBar(_ context: CGContext, _ rect: CGRect, _ fill: CGColor) {
    let radius = rect.height / 2
    context.addPath(CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil))
    context.setFillColor(fill)
    context.fillPath()
}

func icon(size: Int, padded: Bool) -> CGImage {
    let side = CGFloat(size)
    let context = CGContext(
        data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: 0,
        space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    )!
    context.setShouldAntialias(true)

    let inset = padded ? side * 100 / 1024 : 0
    let tile = CGRect(x: inset, y: inset, width: side - inset * 2, height: side - inset * 2)
    let unit = tile.width / 1024
    func box(_ x: CGFloat, _ y: CGFloat, _ width: CGFloat, _ height: CGFloat) -> CGRect {
        CGRect(x: tile.minX + x * unit, y: tile.minY + y * unit, width: width * unit, height: height * unit)
    }

    let corner = tile.width * 0.225
    let tilePath = CGPath(roundedRect: tile, cornerWidth: corner, cornerHeight: corner, transform: nil)
    if padded {
        context.saveGState()
        context.setShadow(offset: CGSize(width: 0, height: -12 * unit), blur: 28 * unit, color: color(0x000000, 0.22))
        context.addPath(tilePath)
        context.setFillColor(color(0xF6C2D8))
        context.fillPath()
        context.restoreGState()
    }
    context.saveGState()
    context.addPath(tilePath)
    context.clip()
    let gradient = CGGradient(colorsSpace: space, colors: [color(0xFBC3D7), color(0xD8C8FF)] as CFArray, locations: [0, 1])!
    context.drawLinearGradient(
        gradient,
        start: CGPoint(x: tile.minX, y: tile.maxY),
        end: CGPoint(x: tile.maxX, y: tile.minY),
        options: []
    )
    context.restoreGState()

    let small = side <= 32
    let sheet = small ? box(232, 150, 560, 720) : box(262, 170, 500, 660)
    let sheetRadius = 60 * unit
    context.saveGState()
    context.setShadow(offset: CGSize(width: 0, height: -14 * unit), blur: 34 * unit, color: color(0x7A4E93, 0.28))
    context.addPath(CGPath(roundedRect: sheet, cornerWidth: sheetRadius, cornerHeight: sheetRadius, transform: nil))
    context.setFillColor(color(0xFFFFFF))
    context.fillPath()
    context.restoreGState()

    if small {
        roundedBar(context, box(320, 690, 300, 90), color(0xE4739C))
        roundedBar(context, box(320, 530, 400, 80), color(0xD9CCEE))
    } else {
        roundedBar(context, box(330, 690, 240, 50), color(0xE4739C))
        roundedBar(context, box(330, 600, 360, 34), color(0xE3D8F2))
        roundedBar(context, box(330, 530, 300, 34), color(0xE3D8F2))
        roundedBar(context, box(330, 460, 340, 34), color(0xE3D8F2))
        roundedBar(context, box(330, 390, 200, 34), color(0xE3D8F2))
    }

    let center = CGPoint(x: tile.minX + 712 * unit, y: tile.minY + 262 * unit)
    let radius = (small ? 190 : 158) * unit
    let ring = CGRect(x: center.x - radius, y: center.y - radius, width: radius * 2, height: radius * 2)
    context.setFillColor(color(0xFFFFFF))
    context.fillEllipse(in: ring.insetBy(dx: -26 * unit, dy: -26 * unit))
    context.setFillColor(color(0x3E8E63))
    context.fillEllipse(in: ring)

    let check = CGMutablePath()
    let scale: CGFloat = small ? 190.0 / 158.0 : 1
    check.move(to: CGPoint(x: center.x - 72 * unit * scale, y: center.y + 2 * unit * scale))
    check.addLine(to: CGPoint(x: center.x - 20 * unit * scale, y: center.y - 52 * unit * scale))
    check.addLine(to: CGPoint(x: center.x + 78 * unit * scale, y: center.y + 58 * unit * scale))
    context.addPath(check)
    context.setStrokeColor(color(0xFFFFFF))
    context.setLineWidth(42 * unit * scale)
    context.setLineCap(.round)
    context.setLineJoin(.round)
    context.strokePath()

    return context.makeImage()!
}

func write(_ image: CGImage, to path: String) {
    let url = URL(fileURLWithPath: path)
    try? FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
    let destination = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil)!
    CGImageDestinationAddImage(destination, image, nil)
    CGImageDestinationFinalize(destination)
}

let root = URL(fileURLWithPath: CommandLine.arguments[0]).deletingLastPathComponent().deletingLastPathComponent().path
let appIcons = "\(root)/safari/Resume Autofill/Resume Autofill/Assets.xcassets/AppIcon.appiconset"

for size in [16, 19, 32, 38, 48, 64, 96, 128, 256, 512] {
    write(icon(size: size, padded: false), to: "\(root)/extension/icons/icon-\(size).png")
}

var entries: [[String: String]] = []
for point in [16, 32, 128, 256, 512] {
    for scale in [1, 2] {
        let name = "icon_\(point)x\(point)\(scale == 2 ? "@2x" : "").png"
        write(icon(size: point * scale, padded: true), to: "\(appIcons)/\(name)")
        entries.append(["idiom": "mac", "scale": "\(scale)x", "size": "\(point)x\(point)", "filename": name])
    }
}
let manifest: [String: Any] = ["images": entries, "info": ["author": "xcode", "version": 1]]
let json = try! JSONSerialization.data(withJSONObject: manifest, options: [.prettyPrinted, .sortedKeys])
try! json.write(to: URL(fileURLWithPath: "\(appIcons)/Contents.json"))

write(icon(size: 384, padded: true), to: "\(root)/safari/Resume Autofill/Resume Autofill/Resources/Icon.png")
print("Icons written")
