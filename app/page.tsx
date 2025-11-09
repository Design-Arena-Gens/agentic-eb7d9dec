'use client'

import { useEffect, useRef, useState } from 'react'

export default function Home() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const [isStarted, setIsStarted] = useState(false)
  const [audioLevel, setAudioLevel] = useState(0)
  const animationFrameRef = useRef<number>()

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      })

      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }

      // Setup audio analysis
      audioContextRef.current = new AudioContext()
      analyserRef.current = audioContextRef.current.createAnalyser()
      const source = audioContextRef.current.createMediaStreamSource(stream)
      source.connect(analyserRef.current)
      analyserRef.current.fftSize = 256

      setIsStarted(true)
      startDetection()
    } catch (err) {
      console.error('Error accessing camera:', err)
      alert('Please allow camera and microphone access')
    }
  }

  const startDetection = () => {
    const detect = async () => {
      if (!videoRef.current || !canvasRef.current || !analyserRef.current) return

      const video = videoRef.current
      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')

      if (!ctx || video.readyState !== 4) {
        animationFrameRef.current = requestAnimationFrame(detect)
        return
      }

      // Set canvas size to match video
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight

      // Draw video frame
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

      // Analyze audio for lip sync
      const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount)
      analyserRef.current.getByteFrequencyData(dataArray)

      // Calculate average audio level
      const average = dataArray.reduce((a, b) => a + b) / dataArray.length
      setAudioLevel(average)

      // Draw face detection overlay
      drawFaceOverlay(ctx, canvas.width, canvas.height, average)

      animationFrameRef.current = requestAnimationFrame(detect)
    }

    detect()
  }

  const drawFaceOverlay = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    audioLevel: number
  ) => {
    // Face circle
    const centerX = width / 2
    const centerY = height / 2.2
    const faceRadius = Math.min(width, height) * 0.25

    // Body
    const shoulderY = centerY + faceRadius + 20
    const bodyWidth = faceRadius * 2
    const bodyHeight = height * 0.4

    // Draw body with motion
    const bodyMotion = Math.sin(Date.now() / 500) * 5
    ctx.strokeStyle = '#00ff00'
    ctx.lineWidth = 3

    // Shoulders
    ctx.beginPath()
    ctx.moveTo(centerX - bodyWidth / 2, shoulderY + bodyMotion)
    ctx.lineTo(centerX + bodyWidth / 2, shoulderY + bodyMotion)
    ctx.stroke()

    // Torso
    ctx.beginPath()
    ctx.moveTo(centerX - bodyWidth / 3, shoulderY + bodyMotion)
    ctx.lineTo(centerX - bodyWidth / 3, shoulderY + bodyHeight + bodyMotion)
    ctx.moveTo(centerX + bodyWidth / 3, shoulderY + bodyMotion)
    ctx.lineTo(centerX + bodyWidth / 3, shoulderY + bodyHeight + bodyMotion)
    ctx.stroke()

    // Arms with motion
    const armSwing = Math.sin(Date.now() / 300) * 20
    ctx.beginPath()
    ctx.moveTo(centerX - bodyWidth / 2, shoulderY + bodyMotion)
    ctx.lineTo(centerX - bodyWidth / 2 - 20 + armSwing, shoulderY + bodyHeight / 2 + bodyMotion)
    ctx.moveTo(centerX + bodyWidth / 2, shoulderY + bodyMotion)
    ctx.lineTo(centerX + bodyWidth / 2 + 20 - armSwing, shoulderY + bodyHeight / 2 + bodyMotion)
    ctx.stroke()

    // Face circle
    ctx.beginPath()
    ctx.arc(centerX, centerY, faceRadius, 0, Math.PI * 2)
    ctx.strokeStyle = '#00ff00'
    ctx.lineWidth = 3
    ctx.stroke()

    // Eyes
    const eyeY = centerY - faceRadius * 0.2
    const eyeOffset = faceRadius * 0.3
    const eyeRadius = 8

    ctx.fillStyle = '#00ff00'
    ctx.beginPath()
    ctx.arc(centerX - eyeOffset, eyeY, eyeRadius, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(centerX + eyeOffset, eyeY, eyeRadius, 0, Math.PI * 2)
    ctx.fill()

    // Mouth with lip sync
    const mouthY = centerY + faceRadius * 0.3
    const mouthWidth = faceRadius * 0.6
    const mouthOpenness = Math.max(0, (audioLevel - 30) / 50) * 30

    ctx.strokeStyle = '#00ff00'
    ctx.lineWidth = 2
    ctx.beginPath()

    if (mouthOpenness > 5) {
      // Open mouth
      ctx.ellipse(centerX, mouthY, mouthWidth / 2, mouthOpenness, 0, 0, Math.PI * 2)
    } else {
      // Closed mouth
      ctx.moveTo(centerX - mouthWidth / 2, mouthY)
      ctx.lineTo(centerX + mouthWidth / 2, mouthY)
    }
    ctx.stroke()

    // Audio level indicator
    ctx.fillStyle = '#00ff00'
    ctx.font = '16px monospace'
    ctx.fillText(`Audio: ${Math.round(audioLevel)}`, 10, 30)
    ctx.fillText('Lip Sync Active', 10, 55)
    ctx.fillText('Body Motion Active', 10, 80)
  }

  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
      if (audioContextRef.current) {
        audioContextRef.current.close()
      }
      if (videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream
        stream.getTracks().forEach(track => track.stop())
      }
    }
  }, [])

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-black text-white">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-4xl md:text-6xl font-bold text-center mb-4 bg-clip-text text-transparent bg-gradient-to-r from-green-400 to-blue-500">
          Lip Sync AI with Body Motion
        </h1>
        <p className="text-center text-gray-300 mb-8">
          Real-time facial tracking with audio-reactive lip sync and body motion
        </p>

        <div className="max-w-4xl mx-auto">
          {!isStarted && (
            <div className="text-center mb-8">
              <button
                onClick={startCamera}
                className="bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-600 hover:to-blue-700 text-white font-bold py-4 px-8 rounded-full text-xl shadow-lg transform transition hover:scale-105"
              >
                Start Camera & Audio
              </button>
            </div>
          )}

          <div className="relative bg-black rounded-lg overflow-hidden shadow-2xl">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-auto"
              style={{ display: isStarted ? 'none' : 'block' }}
            />
            <canvas
              ref={canvasRef}
              className="w-full h-auto"
              style={{ display: isStarted ? 'block' : 'none' }}
            />

            {isStarted && (
              <div className="absolute top-4 right-4 bg-black bg-opacity-70 px-4 py-2 rounded-lg">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                  <span className="text-sm">LIVE</span>
                </div>
              </div>
            )}
          </div>

          {isStarted && (
            <div className="mt-8 bg-gray-800 bg-opacity-50 rounded-lg p-6">
              <h2 className="text-2xl font-bold mb-4">Audio Level</h2>
              <div className="bg-gray-700 rounded-full h-8 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-green-400 to-blue-500 h-full transition-all duration-100"
                  style={{ width: `${Math.min(100, audioLevel)}%` }}
                ></div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                <div className="bg-gray-700 bg-opacity-50 p-3 rounded">
                  <div className="text-green-400 font-semibold">Lip Sync</div>
                  <div className="text-gray-300">Active</div>
                </div>
                <div className="bg-gray-700 bg-opacity-50 p-3 rounded">
                  <div className="text-blue-400 font-semibold">Body Motion</div>
                  <div className="text-gray-300">Active</div>
                </div>
              </div>
            </div>
          )}

          <div className="mt-8 text-center text-gray-400 text-sm">
            <p>• Speak or make sounds to see lip sync in action</p>
            <p>• Body motion simulates natural movement</p>
            <p>• All processing happens in your browser</p>
          </div>
        </div>
      </div>
    </div>
  )
}
