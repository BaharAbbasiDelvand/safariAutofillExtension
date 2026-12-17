import AppKit
import PDFKit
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
        case "resume-text":
            reply = resumeText(message?["data"] as? String, name: message?["name"] as? String ?? "")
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

    private func resumeText(_ base64: String?, name: String) -> [String: Any] {
        guard let base64, let data = Data(base64Encoded: base64) else {
            return ["ok": false, "error": "The resume file couldn't be read"]
        }
        let lower = name.lowercased()
        if let pdf = PDFDocument(data: data) {
            let pages = (0..<pdf.pageCount).compactMap { pdf.page(at: $0) }
            let text = pages.compactMap { $0.string }.joined(separator: "\n")
            let links = pages.flatMap { page in
                page.annotations.compactMap { annotation in
                    (annotation.url ?? (annotation.action as? PDFActionURL)?.url)?.absoluteString
                }
            }
            return ["ok": true, "text": text, "links": Array(NSOrderedSet(array: links)) as? [String] ?? links]
        }
        let type: NSAttributedString.DocumentType
        if lower.hasSuffix(".docx") {
            type = .officeOpenXML
        } else if lower.hasSuffix(".doc") {
            type = .docFormat
        } else if lower.hasSuffix(".rtf") {
            type = .rtf
        } else {
            return ["ok": false, "error": "Only PDF and Word resumes can be read"]
        }
        do {
            let text = try NSAttributedString(data: data, options: [.documentType: type], documentAttributes: nil).string
            return ["ok": true, "text": text]
        } catch {
            os_log(.error, log: log, "Resume read failed: %{public}@", error.localizedDescription)
            return ["ok": false, "error": "The resume file couldn't be read"]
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
