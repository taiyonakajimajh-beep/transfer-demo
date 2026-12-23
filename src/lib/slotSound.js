// ボタンを押した時だけ音声を準備する。音が使えない環境でも抽選を続ける。
export function startSlotSound() {
  let ctx
  try {
    ctx = new AudioContext()
    ctx.resume().catch(() => {})
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.08), ctx.sampleRate)
    const wave = buffer.getChannelData(0)
    for (let i = 0; i < wave.length; i++) wave[i] = Math.random() * 2 - 1

    // 回転は軽い摩擦音、停止時は太いラッチ音、最後は短いベル音。
    return {
      play(kind) {
        if (ctx.state !== 'running') return
        const now = ctx.currentTime
        const bell = kind === 'bell'
        const stop = kind === 'stop'
        const duration = bell ? 0.42 : stop ? 0.075 : 0.023
        const gain = ctx.createGain()
        const source = bell ? ctx.createOscillator() : ctx.createBufferSource()
        if (bell) {
          source.frequency.value = 1420
          source.connect(gain)
        } else {
          source.buffer = buffer
          const filter = ctx.createBiquadFilter()
          filter.type = 'bandpass'
          filter.frequency.value = stop ? 820 : 2450
          filter.Q.value = stop ? 2 : 1
          source.connect(filter).connect(gain)
        }
        gain.gain.setValueAtTime(0, now)
        gain.gain.linearRampToValueAtTime(bell ? 0.065 : stop ? 0.44 : 0.13, now + 0.002)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
        gain.connect(ctx.destination)
        source.start(now)
        source.stop(now + duration)
      },
      close() { ctx.close().catch(() => {}) },
    }
  } catch {
    ctx?.close().catch(() => {})
    return null
  }
}
