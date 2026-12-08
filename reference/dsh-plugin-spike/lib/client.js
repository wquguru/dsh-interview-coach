window.__ModuleLoader__.load({
  id: 'dsh-iec-spike',
  factory: (require) => {
    const module = { exports: {} }
    const React = require('react')
    const h = React.createElement
    const PANEL = 'iec-spike'

    function encodeWav(samples, rate) {
      const buf = new ArrayBuffer(44 + samples.length * 2), v = new DataView(buf)
      const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) }
      w(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); w(8, 'WAVE'); w(12, 'fmt ')
      v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true)
      v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, samples.length * 2, true)
      for (let i = 0; i < samples.length; i++) { const s = Math.max(-1, Math.min(1, samples[i])); v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true) }
      let bin = ''; const bytes = new Uint8Array(buf); for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000))
      return btoa(bin)
    }
    async function record(ms) {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false } })
      const ac = new AudioContext({ sampleRate: 16000 })
      const src = ac.createMediaStreamSource(stream), proc = ac.createScriptProcessor(4096, 1, 1), chunks = []
      proc.onaudioprocess = (e) => chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)))
      src.connect(proc); proc.connect(ac.destination)
      await new Promise((r) => setTimeout(r, ms))
      proc.disconnect(); src.disconnect(); stream.getTracks().forEach((t) => t.stop()); await ac.close()
      const all = new Float32Array(chunks.reduce((n, c) => n + c.length, 0)); let o = 0; for (const c of chunks) { all.set(c, o); o += c.length }
      let peak = 0; for (const x of all) peak = Math.max(peak, Math.abs(x))
      return { b64: encodeWav(all, 16000), seconds: all.length / 16000, peak }
    }

    function Page(props) {
      const [log, setLog] = React.useState([])
      const add = (m) => setLog((l) => [...l, typeof m === 'string' ? m : JSON.stringify(m)])
      const run = async (fn, label) => { try { add(label + ' …'); add(await fn()) } catch (e) { add(label + ' ERROR ' + (e && e.message || e)) } }
      React.useEffect(() => { run(() => props.rpc('ping'), 'ping'); run(() => props.rpc('ask', {}), 'ask') }, [])
      const rec = () => run(async () => { const r = await record(6000); add({ recorded: r.seconds, peak: r.peak }); return props.rpc('transcribe', { wav: r.b64 }) }, 'record+transcribe')
      window.__iecSpikeRecord = rec
      return h('div', { style: { padding: 32, fontFamily: 'system-ui', color: '#eee', background: '#09090B', minHeight: '100%' } },
        h('h1', { style: { margin: '0 0 16px' } }, 'IEC spike'),
        h('button', { id: 'iec-rec', onClick: rec, style: { padding: '12px 20px', fontSize: 16 } }, '录音 6 秒并转写'),
        h('pre', { id: 'iec-log', style: { whiteSpace: 'pre-wrap', marginTop: 16 } }, log.join('\n')))
    }
    function Icon() { return h('span', { style: { fontWeight: 700 } }, 'EN') }

    const inject = ['slots', 'connection']
    function apply(ctx) {
      const connection = ctx.get('connection')
      const rpc = async (ep, payload) => {
        const r = await connection.rpc.call('/api', 'iec-spike/' + ep, payload || {})
        if (!r || r.ok !== true) throw new Error((r && r.error && r.error.message) || ep + ' failed')
        return r.value
      }
      window.__iecRpc = rpc
      ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: 'iec-spike', inject: () => ({ rpc }) }, Page)), 'iec main')
      ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: 'iec-spike', order: 50, label: () => '英文面试官' }, Icon)), 'iec panel')
    }
    module.exports.inject = inject
    module.exports.apply = apply
    return module.exports
  },
})
