"use client"

import { useState, useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Shield, Camera, Square, CheckCircle, XCircle } from "lucide-react"
import { supabase } from "@/lib/client"

export default function VerificationForm() {
  const [aadhaarNumber, setAadhaarNumber] = useState("")
  const [isVerifying, setIsVerifying] = useState(false)
  const [isStreaming, setIsStreaming] = useState(false)
  const [verificationResult, setVerificationResult] = useState<{
    success: boolean
    message: string
    userData?: any
    confidence?: number
  } | null>(null)

  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [stream, setStream] = useState<MediaStream | null>(null)

  const startCamera = useCallback(async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user",
        },
      })

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream
        setStream(mediaStream)
        setIsStreaming(true)

        videoRef.current.onloadedmetadata = async () => {
          try {
            await videoRef.current?.play()
          } catch (playError) {
            console.error("Error playing video:", playError)
          }
        }
      }
    } catch (error) {
      console.error("Error accessing camera:", error)
      alert("Unable to access camera. Please ensure camera permissions are granted.")
    }
  }, [])

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop())
      if (videoRef.current) {
        videoRef.current.srcObject = null
      }
      setStream(null)
      setIsStreaming(false)
    }
  }, [stream])

  const compareImages = async (
    referenceImageUrl: string,
    liveImageData: string,
  ): Promise<{ isMatch: boolean; confidence: number }> => {
    try {
      // Create canvas elements for comparison
      const canvas1 = document.createElement("canvas")
      const canvas2 = document.createElement("canvas")
      const ctx1 = canvas1.getContext("2d")
      const ctx2 = canvas2.getContext("2d")

      if (!ctx1 || !ctx2) {
        return { isMatch: false, confidence: 0 }
      }

      // Load reference image
      const referenceImg = new Image()
      referenceImg.crossOrigin = "anonymous"

      await new Promise((resolve, reject) => {
        referenceImg.onload = resolve
        referenceImg.onerror = reject
        referenceImg.src = referenceImageUrl
      })

      // Load live image
      const liveImg = new Image()
      await new Promise((resolve, reject) => {
        liveImg.onload = resolve
        liveImg.onerror = reject
        liveImg.src = liveImageData
      })

      const size = 100
      canvas1.width = canvas2.width = size
      canvas1.height = canvas2.height = size

      ctx1.drawImage(referenceImg, 0, 0, size, size)
      ctx2.drawImage(liveImg, 0, 0, size, size)

      // Get image data
      const imageData1 = ctx1.getImageData(0, 0, size, size)
      const imageData2 = ctx2.getImageData(0, 0, size, size)

      const similarity = compareImagesWithMultipleMetrics(imageData1, imageData2)

      const threshold = 78
      const isMatch = similarity > threshold

      return { isMatch, confidence: similarity }
    } catch (error) {
      console.error("Image comparison error:", error)
      return { isMatch: false, confidence: 0 }
    }
  }

  const compareImagesWithMultipleMetrics = (imageData1: ImageData, imageData2: ImageData): number => {
    const data1 = imageData1.data
    const data2 = imageData2.data

    let grayscaleDiff = 0
    let validPixels = 0
    let colorDiff = 0
    let structuralDiff = 0
    let totalPixels = 0

    // Focus on center region where face is likely to be
    const width = 100
    const height = 100
    const centerX = width / 2
    const centerY = height / 2

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4
        const r1 = data1[i],
          g1 = data1[i + 1],
          b1 = data1[i + 2]
        const r2 = data2[i],
          g2 = data2[i + 1],
          b2 = data2[i + 2]

        // Distance from center (prioritize facial center)
        const distFromCenter = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2)
        const weight = Math.max(0.1, 1 - distFromCenter / 50)

        // Grayscale comparison with stricter range for skin tones
        const gray1 = (r1 + g1 + b1) / 3
        const gray2 = (r2 + g2 + b2) / 3

        // More restrictive range for facial features (skin tones)
        if (gray1 > 60 && gray1 < 180 && gray2 > 60 && gray2 < 180) {
          const diff = Math.abs(gray1 - gray2) * weight
          grayscaleDiff += diff
          validPixels += weight
        }

        // Color distribution with weighted importance
        const colorDist1 = Math.sqrt(r1 * r1 + g1 * g1 + b1 * b1)
        const colorDist2 = Math.sqrt(r2 * r2 + g2 * g2 + b2 * b2)
        colorDiff += Math.abs(colorDist1 - colorDist2) * weight

        // Structural comparison (RGB ratios)
        const ratio1 = r1 > 0 ? g1 / r1 : 0
        const ratio2 = r2 > 0 ? g2 / r2 : 0
        structuralDiff += Math.abs(ratio1 - ratio2) * weight

        totalPixels += weight
      }
    }

    if (validPixels === 0 || totalPixels === 0) return 0

    // Calculate similarities with more strict thresholds
    const grayscaleSimilarity = Math.max(0, 100 - (grayscaleDiff / validPixels / 255) * 150)
    const colorSimilarity = Math.max(0, 100 - (colorDiff / totalPixels / 441) * 120)
    const structuralSimilarity = Math.max(0, 100 - (structuralDiff / totalPixels) * 200)

    // Weighted combination with structural analysis
    const finalSimilarity = grayscaleSimilarity * 0.5 + colorSimilarity * 0.3 + structuralSimilarity * 0.2

    return finalSimilarity
  }

  const handleVerification = async () => {
    if (!aadhaarNumber || aadhaarNumber.length !== 12) {
      setVerificationResult({
        success: false,
        message: "Please enter a valid 12-digit Aadhaar number",
      })
      return
    }

    setIsVerifying(true)
    setVerificationResult(null)

    try {
      // Fetch user data from database
      const { data: userData, error } = await supabase
        .from("aadhaar_users")
        .select("*")
        .eq("aadhaar_number", aadhaarNumber)
        .single()

      if (error || !userData) {
        setVerificationResult({
          success: false,
          message: "Aadhaar number not found in database. Please register first.",
        })
        return
      }

      // Capture current frame from video
      if (videoRef.current && canvasRef.current) {
        const canvas = canvasRef.current
        const video = videoRef.current
        const context = canvas.getContext("2d")

        if (context) {
          canvas.width = video.videoWidth
          canvas.height = video.videoHeight
          context.drawImage(video, 0, 0)

          // Get live image data
          const liveImageData = canvas.toDataURL("image/jpeg", 0.8)

          const { isMatch, confidence } = await compareImages(userData.image_url, liveImageData)

          setVerificationResult({
            success: isMatch,
            message: isMatch
              ? `Verification successful! Welcome, ${userData.name}`
              : `Face verification failed. Confidence: ${confidence.toFixed(1)}%. Please try again.`,
            userData: isMatch ? userData : undefined,
            confidence: confidence,
          })
        }
      }
    } catch (error) {
      console.error("Verification error:", error)
      setVerificationResult({
        success: false,
        message: "Verification failed. Please try again.",
      })
    } finally {
      setIsVerifying(false)
      stopCamera()
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Verify Identity
        </CardTitle>
        <CardDescription>Enter your Aadhaar number and verify with face recognition</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="verify-aadhaar">Aadhaar Number</Label>
            <Input
              id="verify-aadhaar"
              type="text"
              placeholder="Enter 12-digit Aadhaar number"
              value={aadhaarNumber}
              onChange={(e) => setAadhaarNumber(e.target.value)}
              maxLength={12}
              pattern="\d{12}"
            />
          </div>

          <div className="space-y-2">
            <Label>Live Camera Feed</Label>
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
                  <Camera className="h-16 w-16 text-gray-400" />
                </div>
              )}
              <canvas ref={canvasRef} className="hidden" />
            </div>
          </div>

          <div className="flex gap-2 justify-center">
            {!isStreaming ? (
              <Button onClick={startCamera} className="bg-blue-600 hover:bg-blue-700">
                <Camera className="h-4 w-4 mr-2" />
                Start Camera
              </Button>
            ) : (
              <>
                <Button onClick={handleVerification} disabled={isVerifying} className="bg-green-600 hover:bg-green-700">
                  <Shield className="h-4 w-4 mr-2" />
                  {isVerifying ? "Verifying..." : "Verify Face"}
                </Button>
                <Button onClick={stopCamera} variant="outline">
                  <Square className="h-4 w-4 mr-2" />
                  Stop Camera
                </Button>
              </>
            )}
          </div>

          {verificationResult && (
            <div
              className={`p-4 rounded-lg border ${
                verificationResult.success
                  ? "bg-green-50 border-green-200 text-green-800"
                  : "bg-red-50 border-red-200 text-red-800"
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                {verificationResult.success ? <CheckCircle className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
                <span className="font-medium">
                  {verificationResult.success ? "Verification Successful" : "Verification Failed"}
                </span>
              </div>
              <p className="text-sm">{verificationResult.message}</p>
              {verificationResult.confidence !== undefined && (
                <p className="text-xs mt-1 opacity-75">Match confidence: {verificationResult.confidence.toFixed(1)}%</p>
              )}
              {verificationResult.userData && (
                <div className="mt-2 pt-2 border-t border-green-200">
                  <p className="text-sm">
                    <strong>Name:</strong> {verificationResult.userData.name}
                  </p>
                  <p className="text-sm">
                    <strong>Aadhaar:</strong> {verificationResult.userData.aadhaar_number}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
