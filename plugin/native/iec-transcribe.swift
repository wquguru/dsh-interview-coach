// iec-transcribe <wav> [hint words...]  -> JSON {text, seconds} on stdout. On-device (macOS 26 SpeechTranscriber).
// 编译：bash scripts/build-native.sh  （产物 bin/iec-transcribe）
// 说明：读一个 16k 单声道 wav 文件并输出识别文本；保留语法错误（便于纠错），
// 但专有名词可能听错（cache→cash），评分提示词里会要求模型按上下文还原。
import Speech
import AVFoundation
import Foundation
@main struct T { static func main() async {
  let args = CommandLine.arguments
  guard args.count >= 2 else { print("{\"error\":\"usage\"}"); exit(2) }
  let t0 = Date()
  do {
    let file = try AVAudioFile(forReading: URL(fileURLWithPath: args[1]))
    let tr = SpeechTranscriber(locale: Locale(identifier: "en-US"), preset: .transcription)
    let analyzer = SpeechAnalyzer(modules: [tr])
    if args.count > 2 {
      let c = AnalysisContext()
      c.contextualStrings[.general] = Array(args[2...])
      try await analyzer.setContext(c)
    }
    async let text: String = tr.results.reduce("") { $0 + String($1.text.characters) }
    if let last = try await analyzer.analyzeSequence(from: file) { try await analyzer.finalizeAndFinish(through: last) } else { await analyzer.cancelAndFinishNow() }
    let out: [String: Any] = ["text": try await text, "seconds": Date().timeIntervalSince(t0)]
    print(String(data: try JSONSerialization.data(withJSONObject: out), encoding: .utf8)!)
  } catch { print("{\"error\":\"\(error)\"}"); exit(1) }
}}
