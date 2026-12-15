import AppKit
import CoreGraphics
import Foundation

// Genera un icono macOS 1024x1024 de alta precisión para "Oficina de Investigación"
// Paleta oficial: Azul marino profundo (#16213A -> #0D1526) + Naranja cálido (#FF7A1A -> #FFB347) + Blanco óptico.

let outDir = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "."
let png1024Path = (outDir as NSString).appendingPathComponent("icon_master_1024.png")
let iconsetDir = (outDir as NSString).appendingPathComponent("AppIcon.iconset")
let icnsPath = (outDir as NSString).appendingPathComponent("AppIcon.icns")

let size = 1024
let rep = NSBitmapImageRep(
    bitmapDataPlanes: nil,
    pixelsWide: size,
    pixelsHigh: size,
    bitsPerSample: 8,
    samplesPerPixel: 4,
    hasAlpha: true,
    isPlanar: false,
    colorSpaceName: .deviceRGB,
    bytesPerRow: 0,
    bitsPerPixel: 0
)!

NSGraphicsContext.saveGraphicsState()
let nsCtx = NSGraphicsContext(bitmapImageRep: rep)!
NSGraphicsContext.current = nsCtx
let ctx = nsCtx.cgContext

let cs = CGColorSpaceCreateDeviceRGB()

// 1. Squircle estilo macOS Sequoia (margen exterior limpio de 82px, radio ~22.5%)
let pad: CGFloat = 82
let cardRect = CGRect(x: pad, y: pad, width: CGFloat(size) - pad * 2, height: CGFloat(size) - pad * 2)
let radius: CGFloat = 196
let squircle = CGPath(roundedRect: cardRect, cornerWidth: radius, cornerHeight: radius, transform: nil)

// Sombra suave exterior
ctx.saveGState()
ctx.setShadow(offset: CGSize(width: 0, height: -18), blur: 36, color: CGColor(red: 0.04, green: 0.07, blue: 0.15, alpha: 0.42))
ctx.addPath(squircle)
ctx.setFillColor(CGColor(red: 0.086, green: 0.129, blue: 0.227, alpha: 1.0))
ctx.fillPath()
ctx.restoreGState()

// Recorte al squircle
ctx.saveGState()
ctx.addPath(squircle)
ctx.clip()

// Gradiente de fondo azul marino clínico
let bgColors = [
    CGColor(red: 0.13, green: 0.20, blue: 0.36, alpha: 1.0),
    CGColor(red: 0.07, green: 0.11, blue: 0.21, alpha: 1.0),
] as CFArray
let bgGrad = CGGradient(colorsSpace: cs, colors: bgColors, locations: [0.0, 1.0])!
ctx.drawLinearGradient(bgGrad, start: CGPoint(x: 512, y: 940), end: CGPoint(x: 512, y: 84), options: [])

// Resplandor radial cálido sutil en el centro
let glowColors = [
    CGColor(red: 1.0, green: 0.48, blue: 0.10, alpha: 0.24),
    CGColor(red: 0.18, green: 0.42, blue: 0.87, alpha: 0.10),
    CGColor(red: 0.07, green: 0.11, blue: 0.21, alpha: 0.0),
] as CFArray
let glowGrad = CGGradient(colorsSpace: cs, colors: glowColors, locations: [0.0, 0.55, 1.0])!
ctx.drawRadialGradient(
    glowGrad,
    startCenter: CGPoint(x: 512, y: 520),
    startRadius: 20,
    endCenter: CGPoint(x: 512, y: 520),
    endRadius: 390,
    options: []
)

// Retícula científica / anillos ópticos de biometría
ctx.setStrokeColor(CGColor(red: 0.55, green: 0.68, blue: 0.95, alpha: 0.16))
ctx.setLineWidth(3)
for r: CGFloat in [270, 330] {
    ctx.strokeEllipse(in: CGRect(x: 512 - r, y: 516 - r, width: r * 2, height: r * 2))
}

// Marcas cardinales de precisión óptica
ctx.setStrokeColor(CGColor(red: 0.68, green: 0.78, blue: 0.98, alpha: 0.32))
ctx.setLineWidth(4)
let cx: CGFloat = 512
let cy: CGFloat = 516
for angleDeg in stride(from: 0.0, to: 360.0, by: 45.0) {
    let rad = CGFloat(angleDeg * .pi / 180.0)
    let r1: CGFloat = (Int(angleDeg) % 90 == 0) ? 286 : 300
    let r2: CGFloat = 322
    ctx.move(to: CGPoint(x: cx + cos(rad) * r1, y: cy + sin(rad) * r1))
    ctx.addLine(to: CGPoint(x: cx + cos(rad) * r2, y: cy + sin(rad) * r2))
    ctx.strokePath()
}

// 2. Silueta anatómica limpia del Ojo / Lente de Investigación (contorno blanco marfil)
let eyePath = CGMutablePath()
eyePath.move(to: CGPoint(x: 232, y: cy))
eyePath.addQuadCurve(to: CGPoint(x: 792, y: cy), control: CGPoint(x: cx, y: cy + 215))
eyePath.addQuadCurve(to: CGPoint(x: 232, y: cy), control: CGPoint(x: cx, y: cy - 215))
eyePath.closeSubpath()

// Relleno translúcido del globo ocular
ctx.saveGState()
ctx.addPath(eyePath)
ctx.setFillColor(CGColor(red: 0.95, green: 0.97, blue: 1.0, alpha: 0.08))
ctx.fillPath()
ctx.addPath(eyePath)
ctx.setStrokeColor(CGColor(red: 0.96, green: 0.98, blue: 1.0, alpha: 0.92))
ctx.setLineWidth(18)
ctx.setLineJoin(.round)
ctx.strokePath()
ctx.restoreGState()

// 3. Iris Naranja-Ámbar (identidad visual de la Oficina Oftalmológica)
let irisR: CGFloat = 118
let irisRect = CGRect(x: cx - irisR, y: cy - irisR, width: irisR * 2, height: irisR * 2)
ctx.saveGState()
ctx.addEllipse(in: irisRect)
ctx.clip()
let irisColors = [
    CGColor(red: 1.0, green: 0.66, blue: 0.24, alpha: 1.0),
    CGColor(red: 1.0, green: 0.44, blue: 0.08, alpha: 1.0),
    CGColor(red: 0.78, green: 0.30, blue: 0.04, alpha: 1.0),
] as CFArray
let irisGrad = CGGradient(colorsSpace: cs, colors: irisColors, locations: [0.0, 0.6, 1.0])!
ctx.drawRadialGradient(
    irisGrad,
    startCenter: CGPoint(x: cx - 24, y: cy + 28),
    startRadius: 10,
    endCenter: CGPoint(x: cx, y: cy),
    endRadius: irisR,
    options: []
)
ctx.restoreGState()

// Anillo fino exterior del iris
ctx.setStrokeColor(CGColor(red: 1.0, green: 0.85, blue: 0.66, alpha: 0.85))
ctx.setLineWidth(6)
ctx.strokeEllipse(in: irisRect)

// 4. Pupila azul profundo + reflejo especular corneal + estrella IA de investigación
let pupilR: CGFloat = 54
ctx.setFillColor(CGColor(red: 0.06, green: 0.10, blue: 0.20, alpha: 1.0))
ctx.fillEllipse(in: CGRect(x: cx - pupilR, y: cy - pupilR, width: pupilR * 2, height: pupilR * 2))

// Reflejo corneal blanco superior izquierdo
ctx.setFillColor(CGColor(red: 1.0, green: 1.0, blue: 1.0, alpha: 0.95))
ctx.fillEllipse(in: CGRect(x: cx - 64, y: cy + 26, width: 34, height: 34))
ctx.setFillColor(CGColor(red: 1.0, green: 1.0, blue: 1.0, alpha: 0.65))
ctx.fillEllipse(in: CGRect(x: cx - 26, y: cy + 52, width: 14, height: 14))

// Destello de 4 puntas (IA / Ciencia verificada) en la esquina superior derecha
let sx: CGFloat = 730
let sy: CGFloat = 716
let sr: CGFloat = 46
let star = CGMutablePath()
star.move(to: CGPoint(x: sx, y: sy + sr))
star.addQuadCurve(to: CGPoint(x: sx + sr, y: sy), control: CGPoint(x: sx + 8, y: sy + 8))
star.addQuadCurve(to: CGPoint(x: sx, y: sy - sr), control: CGPoint(x: sx + 8, y: sy - 8))
star.addQuadCurve(to: CGPoint(x: sx - sr, y: sy), control: CGPoint(x: sx - 8, y: sy - 8))
star.addQuadCurve(to: CGPoint(x: sx, y: sy + sr), control: CGPoint(x: sx - 8, y: sy + 8))
star.closeSubpath()
ctx.addPath(star)
ctx.setFillColor(CGColor(red: 1.0, green: 0.76, blue: 0.36, alpha: 0.96))
ctx.fillPath()

// Borde interior sutil estilo cristal macOS
ctx.addPath(squircle)
ctx.setStrokeColor(CGColor(red: 1.0, green: 1.0, blue: 1.0, alpha: 0.18))
ctx.setLineWidth(6)
ctx.strokePath()

ctx.restoreGState()
NSGraphicsContext.restoreGraphicsState()

guard let pngData = rep.representation(using: .png, properties: [:]) else {
    fputs("Error generando PNG 1024\n", stderr)
    exit(1)
}
try pngData.write(to: URL(fileURLWithPath: png1024Path))

// Construir AppIcon.iconset con sips + iconutil
let fm = FileManager.default
try? fm.removeItem(atPath: iconsetDir)
try fm.createDirectory(atPath: iconsetDir, withIntermediateDirectories: true)

let specs: [(Int, String)] = [
    (16, "icon_16x16.png"),
    (32, "icon_16x16@2x.png"),
    (32, "icon_32x32.png"),
    (64, "icon_32x32@2x.png"),
    (128, "icon_128x128.png"),
    (256, "icon_128x128@2x.png"),
    (256, "icon_256x256.png"),
    (512, "icon_256x256@2x.png"),
    (512, "icon_512x512.png"),
    (1024, "icon_512x512@2x.png"),
]

for (px, name) in specs {
    let dest = (iconsetDir as NSString).appendingPathComponent(name)
    let p = Process()
    p.executableURL = URL(fileURLWithPath: "/usr/bin/sips")
    p.arguments = ["-z", "\(px)", "\(px)", png1024Path, "--out", dest]
    p.standardOutput = Pipe()
    p.standardError = Pipe()
    try p.run()
    p.waitUntilExit()
    if p.terminationStatus != 0 {
        fputs("Fallo sips para \(name)\n", stderr)
        exit(1)
    }
}

let ic = Process()
ic.executableURL = URL(fileURLWithPath: "/usr/bin/iconutil")
ic.arguments = ["-c", "icns", iconsetDir, "-o", icnsPath]
try ic.run()
ic.waitUntilExit()
if ic.terminationStatus != 0 {
    fputs("Fallo iconutil creando AppIcon.icns\n", stderr)
    exit(1)
}

try? fm.removeItem(atPath: iconsetDir)
try? fm.removeItem(atPath: png1024Path)
print("Icono generado: \(icnsPath)")
