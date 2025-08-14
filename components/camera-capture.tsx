"use client"

import { useRef, useCallback, useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Camera, Square, AlertCircle } from "lucide-react"

interface CameraCaptureProps {
  onCapture: (imageData: string) => void
  isCapturing: boolean
}

export default function CameraCapture({ onCapture, isCapturing }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isStreaming, setIsStreaming] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop())
      }
    }
  }, [stream])

  const startCamera = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Camera access is not supported in this browser")
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user",
        },
      })

      if (videoRef.current) {
        const video = videoRef.current
        video.srcObject = mediaStream
        setStream(mediaStream)

        try {
          await video.play()
          setIsStreaming(true)
          setIsLoading(false)
        } catch (playError) {
          console.error("Video play error:", playError)
          setError("Failed to start video playback")
          setIsLoading(false)
        }
      }
    } catch (error) {
      console.error("Error accessing camera:", error)
      setIsLoading(false)

      if (error instanceof Error) {
        if (error.name === "NotAllowedError") {
          setError("Camera permission denied. Please allow camera access and try again.")
        } else if (error.name === "NotFoundError") {
          setError("No camera found. Please ensure a camera is connected.")
        } else if (error.name === "NotReadableError") {
          setError("Camera is already in use by another application.")
        } else {
          setError(`Camera error: ${error.message}`)
        }
      } else {
        setError("Unable to access camera. Please check your browser settings.")
      }
    }
  }, [])

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop())
      setStream(null)
      setIsStreaming(false)
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setError(null)
  }, [stream])

  const capturePhoto = useCallback(() => {
    if (videoRef.current && canvasRef.current && isStreaming) {
      const canvas = canvasRef.current
      const video = videoRef.current
      const context = canvas.getContext("2d")

      if (context && video.videoWidth > 0 && video.videoHeight > 0) {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight

        context.drawImage(video, 0, 0, canvas.width, canvas.height)

        const imageData = canvas.toDataURL("image/jpeg", 0.8)
        onCapture(imageData)
        stopCamera()
      } else {
        setError("Unable to capture photo. Please try again.")
      }
    }
  }, [onCapture, stopCamera, isStreaming])

  return (
    <div className="space-y-4">
      <div className="relative bg-gray-900 rounded-lg overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-64 object-cover ${isStreaming ? "block" : "hidden"}`}
        />
        {!isStreaming && (
          <div className="w-full h-64 flex items-center justify-center bg-gray-800">
            {isLoading ? (
              <div className="text-center text-white">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-2"></div>
                <p>Starting camera...</p>
              </div>
            ) : (
              <Camera className="h-16 w-16 text-gray-400" />
            )}
          </div>
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      <div className="flex gap-2 justify-center">
        {!isStreaming ? (
          <Button onClick={startCamera} disabled={isLoading} className="bg-blue-600 hover:bg-blue-700">
            <Camera className="h-4 w-4 mr-2" />
            {isLoading ? "Starting..." : "Start Camera"}
          </Button>
        ) : (
          <>
            <Button onClick={capturePhoto} disabled={isCapturing} className="bg-green-600 hover:bg-green-700">
              <Camera className="h-4 w-4 mr-2" />
              {isCapturing ? "Processing..." : "Capture Photo"}
            </Button>
            <Button onClick={stopCamera} variant="outline">
              <Square className="h-4 w-4 mr-2" />
              Stop Camera
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
