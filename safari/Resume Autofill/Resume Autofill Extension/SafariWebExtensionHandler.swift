import SafariServices
import os.log

class SafariWebExtensionHandler: NSObject, NSExtensionRequestHandling {

    private let log = OSLog(subsystem: "dev.resumeautofill.ResumeAutofill.Extension", category: "backup")

    private var backupURL: URL? {
        FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first?
            .appendingPathComponent("ResumeAutofill", isDirectory: true)
            .appendingPathComponent("backup.json")
    }

    func beginRequest(with context: NSExtensionContext) {
        let request = context.inputItems.first as? NSExtensionItem
        let message = request?.userInfo?[SFExtensionMessageKey] as? [String: Any]

        let reply: [String: Any]
        switch message?["type"] as? String {
        case "backup-save":
            reply = save(message?["data"] as? String)
        case "backup-load":
            reply = load()
        default:
            reply = ["ok": false, "error": "Unknown message"]
        }

        let response = NSExtensionItem()
        response.userInfo = [SFExtensionMessageKey: reply]
        context.completeRequest(returningItems: [response], completionHandler: nil)
    }

    private func save(_ data: String?) -> [String: Any] {
        guard let data, let url = backupURL else { return ["ok": false, "error": "Nothing to save"] }
        do {
            try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
            try data.write(to: url, atomically: true, encoding: .utf8)
            return ["ok": true]
        } catch {
            os_log(.error, log: log, "Backup save failed: %{public}@", error.localizedDescription)
            return ["ok": false, "error": error.localizedDescription]
        }
    }

    private func load() -> [String: Any] {
        guard let url = backupURL, FileManager.default.fileExists(atPath: url.path) else { return ["ok": true] }
        do {
            return ["ok": true, "data": try String(contentsOf: url, encoding: .utf8)]
        } catch {
            os_log(.error, log: log, "Backup load failed: %{public}@", error.localizedDescription)
            return ["ok": false, "error": error.localizedDescription]
        }
    }
}
