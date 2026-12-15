import Cocoa
import WebKit
import AVFoundation
import Darwin

// ============================================================================
// Oficina Oftalmológica de Investigación — Aplicación Nativa macOS (Cocoa + WKWebView)
// Gestiona el servidor local embebido (Node runtime autónomo), conexión con
// cuenta de Google en el Llavero de macOS, subida nativa de archivos/carpetas y
// comunicación bidireccional por voz (Micrófono + TTS Neural).
// ============================================================================

final class AppDelegate: NSObject, NSApplicationDelegate, WKUIDelegate, WKNavigationDelegate, NSWindowDelegate {
    private var mainWindow: NSWindow!
    private var webView: WKWebView!
    private var splashView: NSView!
    private var statusLabel: NSTextField!
    private var serverProcess: Process?
    private var serverLogHandle: FileHandle?
    private var serverPort: Int = 4790
    private var appReady = false
    private var previewWindows: [NSWindow] = []

    // MARK: - Ciclo de vida de la aplicación

    func applicationDidFinishLaunching(_ notification: Notification) {
        buildMainMenu()
        buildMainWindow()
        startEmbeddedServer()
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        if !flag {
            mainWindow?.makeKeyAndOrderFront(nil)
        }
        return true
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        return false
    }

    func applicationWillTerminate(_ notification: Notification) {
        stopEmbeddedServer()
    }

    // MARK: - Menú nativo de macOS

    private func buildMainMenu() {
        let mainMenu = NSMenu()

        // 1. Menú de la Aplicación
        let appMenuItem = NSMenuItem()
        mainMenu.addItem(appMenuItem)
        let appMenu = NSMenu()
        appMenuItem.submenu = appMenu

        appMenu.addItem(withTitle: "Acerca de Oficina de Investigación", action: #selector(showAbout), keyEquivalent: "")
        appMenu.addItem(.separator())
        let googleItem = NSMenuItem(title: "Conectar cuenta de Google…", action: #selector(openGoogleSettings), keyEquivalent: ",")
        appMenu.addItem(googleItem)
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "Ocultar Oficina de Investigación", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        let hideOthers = NSMenuItem(title: "Ocultar otros", action: #selector(NSApplication.hideOtherApplications(_:)), keyEquivalent: "h")
        hideOthers.keyEquivalentModifierMask = [.command, .option]
        appMenu.addItem(hideOthers)
        appMenu.addItem(withTitle: "Mostrar todo", action: #selector(NSApplication.unhideAllApplications(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "Salir de Oficina de Investigación", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")

        // 2. Menú Archivo (Adjuntos + Voz + Ventana)
        let fileMenuItem = NSMenuItem()
        mainMenu.addItem(fileMenuItem)
        let fileMenu = NSMenu(title: "Archivo")
        fileMenuItem.submenu = fileMenu

        fileMenu.addItem(withTitle: "Adjuntar archivo al chat…", action: #selector(triggerChatAttach), keyEquivalent: "o")
        let voiceItem = NSMenuItem(title: "Hablar por micrófono", action: #selector(triggerVoiceMic), keyEquivalent: "M")
        voiceItem.keyEquivalentModifierMask = [.command, .shift]
        fileMenu.addItem(voiceItem)
        fileMenu.addItem(.separator())
        fileMenu.addItem(withTitle: "Abrir en navegador externo", action: #selector(openInExternalBrowser), keyEquivalent: "B")
        fileMenu.addItem(withTitle: "Mostrar carpeta de datos en Finder", action: #selector(revealDataFolder), keyEquivalent: "")
        fileMenu.addItem(.separator())
        fileMenu.addItem(withTitle: "Cerrar ventana", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")

        // 3. Menú Edición (Crítico para Cmd+C / Cmd+V de claves Google e imágenes en chat)
        let editMenuItem = NSMenuItem()
        mainMenu.addItem(editMenuItem)
        let editMenu = NSMenu(title: "Edición")
        editMenuItem.submenu = editMenu

        editMenu.addItem(withTitle: "Deshacer", action: Selector(("undo:")), keyEquivalent: "z")
        editMenu.addItem(withTitle: "Rehacer", action: Selector(("redo:")), keyEquivalent: "Z")
        editMenu.addItem(.separator())
        editMenu.addItem(withTitle: "Cortar", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        editMenu.addItem(withTitle: "Copiar", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        editMenu.addItem(withTitle: "Pegar", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        editMenu.addItem(withTitle: "Seleccionar todo", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")

        // 4. Menú Visualización
        let viewMenuItem = NSMenuItem()
        mainMenu.addItem(viewMenuItem)
        let viewMenu = NSMenu(title: "Visualización")
        viewMenuItem.submenu = viewMenu

        viewMenu.addItem(withTitle: "Recargar Oficina", action: #selector(reloadOffice), keyEquivalent: "r")
        viewMenu.addItem(.separator())
        viewMenu.addItem(withTitle: "Tamaño real", action: #selector(resetZoom), keyEquivalent: "0")
        viewMenu.addItem(withTitle: "Acercar", action: #selector(zoomIn), keyEquivalent: "+")
        viewMenu.addItem(withTitle: "Alejar", action: #selector(zoomOut), keyEquivalent: "-")
        viewMenu.addItem(.separator())
        let fsItem = NSMenuItem(title: "Pantalla completa", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
        fsItem.keyEquivalentModifierMask = [.command, .control]
        viewMenu.addItem(fsItem)

        // 5. Menú Ventana
        let winMenuItem = NSMenuItem()
        mainMenu.addItem(winMenuItem)
        let winMenu = NSMenu(title: "Ventana")
        winMenuItem.submenu = winMenu
        winMenu.addItem(withTitle: "Minimizar", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        winMenu.addItem(withTitle: "Zoom", action: #selector(NSWindow.performZoom(_:)), keyEquivalent: "")
        NSApp.windowsMenu = winMenu

        NSApp.mainMenu = mainMenu
    }

    // MARK: - Ventana Principal + WKWebView

    private func buildMainWindow() {
        let screenRect = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)
        let w = min(max(screenRect.width * 0.92, 1200), 1560)
        let h = min(max(screenRect.height * 0.90, 780), 980)
        let rect = NSRect(
            x: screenRect.midX - w / 2,
            y: screenRect.midY - h / 2,
            width: w,
            height: h
        )

        mainWindow = NSWindow(
            contentRect: rect,
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )
        mainWindow.title = "Oficina Oftalmológica de Investigación"
        mainWindow.minSize = NSSize(width: 1024, height: 680)
        mainWindow.backgroundColor = NSColor(calibratedRed: 0.086, green: 0.129, blue: 0.227, alpha: 1.0)
        mainWindow.setFrameAutosaveName("OficinaInvestigacionMainWindow")
        mainWindow.delegate = self

        let container = NSView(frame: NSRect(x: 0, y: 0, width: w, height: h))
        container.autoresizingMask = [.width, .height]

        let cfg = WKWebViewConfiguration()
        cfg.preferences.javaScriptCanOpenWindowsAutomatically = true
        cfg.mediaTypesRequiringUserActionForPlayback = []

        webView = WKWebView(frame: container.bounds, configuration: cfg)
        webView.autoresizingMask = [.width, .height]
        webView.uiDelegate = self
        webView.navigationDelegate = self
        webView.setValue(false, forKey: "drawsBackground")
        container.addSubview(webView)

        // Pantalla nativa de arranque mientras inicia el servidor local (< 300 ms)
        splashView = NSView(frame: container.bounds)
        splashView.autoresizingMask = [.width, .height]
        splashView.wantsLayer = true
        splashView.layer?.backgroundColor = CGColor(red: 0.086, green: 0.129, blue: 0.227, alpha: 1.0)

        let titleField = NSTextField(labelWithString: "Oficina Oftalmológica de Investigación")
        titleField.font = NSFont.systemFont(ofSize: 24, weight: .bold)
        titleField.textColor = .white
        titleField.alignment = .center
        titleField.translatesAutoresizingMaskIntoConstraints = false

        statusLabel = NSTextField(labelWithString: "Iniciando motor local de investigación y modelos Gemini…")
        statusLabel.font = NSFont.systemFont(ofSize: 13.5, weight: .medium)
        statusLabel.textColor = NSColor(calibratedRed: 0.78, green: 0.84, blue: 0.96, alpha: 1.0)
        statusLabel.alignment = .center
        statusLabel.translatesAutoresizingMaskIntoConstraints = false

        let spinner = NSProgressIndicator()
        spinner.style = .spinning
        spinner.controlSize = .regular
        spinner.appearance = NSAppearance(named: .darkAqua)
        spinner.startAnimation(nil)
        spinner.translatesAutoresizingMaskIntoConstraints = false

        splashView.addSubview(titleField)
        splashView.addSubview(statusLabel)
        splashView.addSubview(spinner)

        NSLayoutConstraint.activate([
            titleField.centerXAnchor.constraint(equalTo: splashView.centerXAnchor),
            titleField.centerYAnchor.constraint(equalTo: splashView.centerYAnchor, constant: -24),
            statusLabel.centerXAnchor.constraint(equalTo: splashView.centerXAnchor),
            statusLabel.topAnchor.constraint(equalTo: titleField.bottomAnchor, constant: 10),
            spinner.centerXAnchor.constraint(equalTo: splashView.centerXAnchor),
            spinner.topAnchor.constraint(equalTo: statusLabel.bottomAnchor, constant: 18),
        ])

        container.addSubview(splashView)
        mainWindow.contentView = container
        mainWindow.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    // MARK: - Selección de Puerto Local Libre + Arranque del Servidor Node Embebido

    private func canBindLoopback(port: UInt16) -> Bool {
        let fd = Darwin.socket(AF_INET, SOCK_STREAM, 0)
        if fd < 0 { return false }
        defer { Darwin.close(fd) }

        var addr = sockaddr_in()
        addr.sin_len = UInt8(MemoryLayout<sockaddr_in>.size)
        addr.sin_family = sa_family_t(AF_INET)
        addr.sin_port = port.bigEndian
        addr.sin_addr.s_addr = inet_addr("127.0.0.1")

        let bindRes = withUnsafePointer(to: &addr) {
            $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
                Darwin.bind(fd, $0, socklen_t(MemoryLayout<sockaddr_in>.size))
            }
        }
        return bindRes == 0
    }

    private func pickFreeLoopbackPort(preferred: UInt16 = 4790) -> Int {
        if canBindLoopback(port: preferred) {
            return Int(preferred)
        }
        let fd = Darwin.socket(AF_INET, SOCK_STREAM, 0)
        if fd < 0 { return Int(preferred) }
        defer { Darwin.close(fd) }

        var addr = sockaddr_in()
        addr.sin_len = UInt8(MemoryLayout<sockaddr_in>.size)
        addr.sin_family = sa_family_t(AF_INET)
        addr.sin_port = 0
        addr.sin_addr.s_addr = inet_addr("127.0.0.1")

        let ok = withUnsafePointer(to: &addr) {
            $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
                Darwin.bind(fd, $0, socklen_t(MemoryLayout<sockaddr_in>.size))
            }
        }
        if ok != 0 { return 4791 }

        var len = socklen_t(MemoryLayout<sockaddr_in>.size)
        let gs = withUnsafeMutablePointer(to: &addr) {
            $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
                Darwin.getsockname(fd, $0, &len)
            }
        }
        if gs == 0 {
            return Int(UInt16(bigEndian: addr.sin_port))
        }
        return 4791
    }

    private func appSupportDirectory() -> URL {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first!
        return base.appendingPathComponent("OficinaInvestigacion", isDirectory: true)
    }

    private func startEmbeddedServer() {
        let fm = FileManager.default
        guard let resURL = Bundle.main.resourceURL else {
            showFatalError("No se encontró el paquete de recursos de la aplicación.")
            return
        }

        let bundledNode = resURL.appendingPathComponent("runtime/node").path
        let serverScript = resURL.appendingPathComponent("app/server.js").path

        let nodeExec: String
        if fm.isExecutableFile(atPath: bundledNode) {
            nodeExec = bundledNode
        } else if fm.isExecutableFile(atPath: "/opt/homebrew/bin/node") {
            nodeExec = "/opt/homebrew/bin/node"
        } else if fm.isExecutableFile(atPath: "/usr/local/bin/node") {
            nodeExec = "/usr/local/bin/node"
        } else {
            showFatalError("No se encontró el motor Node.js embebido dentro de la aplicación.")
            return
        }

        guard fm.fileExists(atPath: serverScript) else {
            showFatalError("No se encontró server.js dentro del paquete de la aplicación.")
            return
        }

        let supportDir = appSupportDirectory()
        let dataDir = supportDir.appendingPathComponent("data", isDirectory: true)
        let logsDir = supportDir.appendingPathComponent("logs", isDirectory: true)
        try? fm.createDirectory(at: dataDir, withIntermediateDirectories: true)
        try? fm.createDirectory(at: logsDir, withIntermediateDirectories: true)

        let logFile = logsDir.appendingPathComponent("server.log")
        if !fm.fileExists(atPath: logFile.path) {
            fm.createFile(atPath: logFile.path, contents: nil)
        }
        serverLogHandle = try? FileHandle(forWritingTo: logFile)
        _ = try? serverLogHandle?.seekToEnd()

        serverPort = pickFreeLoopbackPort(preferred: 4790)

        let proc = Process()
        proc.executableURL = URL(fileURLWithPath: nodeExec)
        proc.arguments = [serverScript]
        proc.currentDirectoryURL = resURL.appendingPathComponent("app", isDirectory: true)

        var env = ProcessInfo.processInfo.environment
        env["PORT"] = String(serverPort)
        env["OFICINA_DATA_DIR"] = dataDir.path
        env["OFICINA_DESKTOP_APP"] = "1"
        env["OFICINA_IGNORE_BUNDLED_ENV"] = "1"
        let defaultPath = "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
        if let existing = env["PATH"], !existing.isEmpty {
            env["PATH"] = defaultPath + ":" + existing
        } else {
            env["PATH"] = defaultPath
        }
        proc.environment = env

        if let lh = serverLogHandle {
            proc.standardOutput = lh
            proc.standardError = lh
        }

        do {
            try proc.run()
            serverProcess = proc
            waitForServerReady(attempt: 0)
        } catch {
            showFatalError("No se pudo iniciar el servidor interno: \(error.localizedDescription)")
        }
    }

    private func waitForServerReady(attempt: Int) {
        let healthURL = URL(string: "http://127.0.0.1:\(serverPort)/api/health")!
        var req = URLRequest(url: healthURL)
        req.timeoutInterval = 0.8

        URLSession.shared.dataTask(with: req) { [weak self] _, resp, _ in
            guard let self = self else { return }
            if let http = resp as? HTTPURLResponse, http.statusCode == 200 {
                DispatchQueue.main.async {
                    self.appReady = true
                    let home = URL(string: "http://127.0.0.1:\(self.serverPort)/")!
                    self.webView.load(URLRequest(url: home))
                }
                return
            }

            if attempt >= 90 {
                DispatchQueue.main.async {
                    self.showFatalError("El servidor interno de la Oficina tardó demasiado en responder. Revisa ~/Library/Application Support/OficinaInvestigacion/logs/server.log.")
                }
                return
            }

            DispatchQueue.main.asyncAfter(deadline: .now() + 0.14) {
                self.waitForServerReady(attempt: attempt + 1)
            }
        }.resume()
    }

    private func stopEmbeddedServer() {
        if let proc = serverProcess, proc.isRunning {
            proc.terminate()
            proc.waitUntilExit()
        }
        serverProcess = nil
        try? serverLogHandle?.close()
        serverLogHandle = nil
    }

    private func showFatalError(_ msg: String) {
        statusLabel?.stringValue = msg
        let alert = NSAlert()
        alert.alertStyle = .critical
        alert.messageText = "Error al iniciar la Oficina de Investigación"
        alert.informativeText = msg
        alert.addButton(withTitle: "Salir")
        alert.runModal()
        NSApp.terminate(nil)
    }

    // MARK: - Acciones del Menú

    @objc private func showAbout() {
        let alert = NSAlert()
        alert.alertStyle = .informational
        alert.messageText = "Oficina Oftalmológica de Investigación v2.0"
        alert.informativeText = "Estación de investigación biomédica 3D con 8 especialistas de IA, PubMed en tiempo real, conexión segura con cuenta de Google en el Llavero de macOS, adjuntos multimodales y comunicación bidireccional por voz.\n\nDesarrollado por Pepinillo Labs."
        alert.addButton(withTitle: "Aceptar")
        alert.runModal()
    }

    @objc private func openGoogleSettings() {
        webView?.evaluateJavaScript("window.OficinaFeatures && window.OficinaFeatures.openGoogleModal();", completionHandler: nil)
        mainWindow?.makeKeyAndOrderFront(nil)
    }

    @objc private func triggerChatAttach() {
        webView?.evaluateJavaScript("document.getElementById('chat-files-input')?.click();", completionHandler: nil)
    }

    @objc private func triggerVoiceMic() {
        webView?.evaluateJavaScript("document.getElementById('btn-mic')?.click();", completionHandler: nil)
    }

    @objc private func openInExternalBrowser() {
        guard appReady, let url = URL(string: "http://127.0.0.1:\(serverPort)/") else { return }
        NSWorkspace.shared.open(url)
    }

    @objc private func revealDataFolder() {
        let dir = appSupportDirectory()
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        NSWorkspace.shared.activateFileViewerSelecting([dir])
    }

    @objc private func reloadOffice() {
        webView?.reload()
    }

    @objc private func zoomIn() {
        guard let wv = webView else { return }
        wv.pageZoom = min(wv.pageZoom + 0.1, 2.0)
    }

    @objc private func zoomOut() {
        guard let wv = webView else { return }
        wv.pageZoom = max(wv.pageZoom - 0.1, 0.65)
    }

    @objc private func resetZoom() {
        webView?.pageZoom = 1.0
    }

    // MARK: - WKNavigationDelegate (Navegación, OAuth externo y Descargas nativas)

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        if webView == self.webView && !splashView.isHidden {
            NSAnimationContext.runAnimationGroup({ ctx in
                ctx.duration = 0.22
                self.splashView.animator().alphaValue = 0.0
            }, completionHandler: {
                self.splashView.isHidden = true
            })
        }
    }

    private func isLocalHost(_ host: String?) -> Bool {
        guard let h = host?.lowercased() else { return true }
        return h == "127.0.0.1" || h == "localhost"
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else {
            decisionHandler(.allow)
            return
        }

        let scheme = (url.scheme ?? "").lowercased()
        if scheme == "mailto" || scheme == "tel" {
            NSWorkspace.shared.open(url)
            decisionHandler(.cancel)
            return
        }

        if (scheme == "http" || scheme == "https"), navigationAction.targetFrame?.isMainFrame == true, !isLocalHost(url.host) {
            NSWorkspace.shared.open(url)
            decisionHandler(.cancel)
            return
        }

        // Descargas explícitas locales (?dl=1) -> diálogo nativo NSSavePanel
        if isLocalHost(url.host), let comps = URLComponents(url: url, resolvingAgainstBaseURL: false),
           comps.queryItems?.contains(where: { $0.name == "dl" && $0.value == "1" }) == true {
            downloadLocalURL(url)
            decisionHandler(.cancel)
            return
        }

        decisionHandler(.allow)
    }

    private func downloadLocalURL(_ url: URL) {
        URLSession.shared.dataTask(with: url) { [weak self] data, resp, err in
            guard let self = self, let data = data, err == nil else { return }
            let suggestedName = resp?.suggestedFilename ?? url.lastPathComponent
            DispatchQueue.main.async {
                let save = NSSavePanel()
                save.nameFieldStringValue = suggestedName.isEmpty ? "documento_oficina" : suggestedName
                save.canCreateDirectories = true
                guard let win = self.mainWindow else { return }
                save.beginSheetModal(for: win) { result in
                    if result == .OK, let dest = save.url {
                        try? data.write(to: dest)
                        NSWorkspace.shared.activateFileViewerSelecting([dest])
                    }
                }
            }
        }.resume()
    }

    // MARK: - WKUIDelegate (Selector de archivos/carpetas, Micrófono, Ventanas emergentes y Alertas)

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        guard let url = navigationAction.request.url else { return nil }
        if !isLocalHost(url.host) {
            // Enlaces a Google AI Studio, Google OAuth, PubMed, etc. se abren en el navegador del sistema
            NSWorkspace.shared.open(url)
            return nil
        }
        if let comps = URLComponents(url: url, resolvingAgainstBaseURL: false),
           comps.queryItems?.contains(where: { $0.name == "dl" && $0.value == "1" }) == true {
            downloadLocalURL(url)
            return nil
        }
        openPreviewWindow(url: url)
        return nil
    }

    private func openPreviewWindow(url: URL) {
        let win = NSWindow(
            contentRect: NSRect(x: 0, y: 0, width: 980, height: 740),
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )
        win.center()
        win.title = url.lastPathComponent
        win.isReleasedWhenClosed = false
        win.delegate = self

        let wv = WKWebView(frame: win.contentView!.bounds)
        wv.autoresizingMask = [.width, .height]
        wv.navigationDelegate = self
        wv.uiDelegate = self
        win.contentView?.addSubview(wv)
        wv.load(URLRequest(url: url))

        previewWindows.append(win)
        win.makeKeyAndOrderFront(nil)
    }

    func windowWillClose(_ notification: Notification) {
        if let closed = notification.object as? NSWindow, closed != mainWindow {
            previewWindows.removeAll { $0 == closed }
        }
    }

    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.canChooseDirectories = parameters.allowsDirectories
        panel.canChooseFiles = !parameters.allowsDirectories
        panel.resolvesAliases = true
        panel.prompt = "Adjuntar"

        guard let win = webView.window ?? mainWindow else {
            completionHandler(panel.runModal() == .OK ? panel.urls : nil)
            return
        }
        panel.beginSheetModal(for: win) { response in
            completionHandler(response == .OK ? panel.urls : nil)
        }
    }

    @available(macOS 12.0, *)
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        // Autoriza el micrófono nativamente para el servidor loopback local de la Oficina
        guard isLocalHost(origin.host) else {
            decisionHandler(.deny)
            return
        }
        switch AVCaptureDevice.authorizationStatus(for: .audio) {
        case .authorized:
            decisionHandler(.grant)
        case .notDetermined:
            AVCaptureDevice.requestAccess(for: .audio) { granted in
                DispatchQueue.main.async {
                    decisionHandler(granted ? .grant : .deny)
                }
            }
        default:
            decisionHandler(.deny)
        }
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = NSAlert()
        alert.alertStyle = .informational
        alert.messageText = "Oficina de Investigación"
        alert.informativeText = message
        alert.addButton(withTitle: "Aceptar")
        if let win = webView.window ?? mainWindow {
            alert.beginSheetModal(for: win) { _ in completionHandler() }
        } else {
            alert.runModal()
            completionHandler()
        }
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = NSAlert()
        alert.alertStyle = .warning
        alert.messageText = "Confirmar acción"
        alert.informativeText = message
        alert.addButton(withTitle: "Aceptar")
        alert.addButton(withTitle: "Cancelar")
        if let win = webView.window ?? mainWindow {
            alert.beginSheetModal(for: win) { resp in
                completionHandler(resp == .alertFirstButtonReturn)
            }
        } else {
            completionHandler(alert.runModal() == .alertFirstButtonReturn)
        }
    }
}

let app = NSApplication.shared
app.setActivationPolicy(.regular)
let delegate = AppDelegate()
app.delegate = delegate
app.run()
