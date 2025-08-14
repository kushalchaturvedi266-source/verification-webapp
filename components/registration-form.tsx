"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { UserPlus, Upload } from "lucide-react"
import CameraCapture from "./camera-capture"
import { supabase } from "@/lib/client"

export default function RegistrationForm() {
  const [aadhaarNumber, setAadhaarNumber] = useState("")
  const [name, setName] = useState("")
  const [capturedImage, setCapturedImage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const handleImageCapture = (imageData: string) => {
    setCapturedImage(imageData)
    setMessage(null) // Clear any previous error messages
  }

  const uploadImageToSupabase = async (imageData: string): Promise<string> => {
    // Convert base64 to blob
    const response = await fetch(imageData)
    const blob = await response.blob()

    const fileName = `aadhaar_${aadhaarNumber}_${Date.now()}.jpg`

    const { data, error } = await supabase.storage.from("aadhaar-images").upload(fileName, blob, {
      contentType: "image/jpeg",
      upsert: false,
    })

    if (error) {
      throw new Error(`Upload failed: ${error.message}`)
    }

    // Get public URL
    const {
      data: { publicUrl },
    } = supabase.storage.from("aadhaar-images").getPublicUrl(fileName)

    return publicUrl
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const trimmedAadhaar = aadhaarNumber.trim()
    const trimmedName = name.trim()

    if (!trimmedAadhaar) {
      setMessage({ type: "error", text: "Please enter your Aadhaar number" })
      return
    }

    if (!trimmedName) {
      setMessage({ type: "error", text: "Please enter your full name" })
      return
    }

    if (!capturedImage) {
      setMessage({ type: "error", text: "Please capture a photo using the camera" })
      return
    }

    if (trimmedAadhaar.length !== 12 || !/^\d+$/.test(trimmedAadhaar)) {
      setMessage({ type: "error", text: "Aadhaar number must be exactly 12 digits" })
      return
    }

    setIsSubmitting(true)
    setMessage(null)

    try {
      // Upload image to Supabase storage
      const imageUrl = await uploadImageToSupabase(capturedImage)

      // Store user data in database
      const { error } = await supabase.from("aadhaar_users").insert([
        {
          aadhaar_number: trimmedAadhaar,
          name: trimmedName,
          image_url: imageUrl,
        },
      ])

      if (error) {
        if (error.code === "23505") {
          // Unique constraint violation
          throw new Error("This Aadhaar number is already registered")
        }
        throw new Error(error.message)
      }

      setMessage({ type: "success", text: "Registration successful!" })
      setAadhaarNumber("")
      setName("")
      setCapturedImage(null)
    } catch (error) {
      console.error("Registration error:", error)
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "Registration failed",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserPlus className="h-5 w-5" />
          Register New User
        </CardTitle>
        <CardDescription>Register your Aadhaar details with face verification</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="aadhaar">Aadhaar Number</Label>
            <Input
              id="aadhaar"
              type="text"
              placeholder="Enter 12-digit Aadhaar number"
              value={aadhaarNumber}
              onChange={(e) => setAadhaarNumber(e.target.value)}
              maxLength={12}
              pattern="\d{12}"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">Full Name</Label>
            <Input
              id="name"
              type="text"
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Capture Photo</Label>
            {!capturedImage ? (
              <CameraCapture onCapture={handleImageCapture} isCapturing={isSubmitting} />
            ) : (
              <div className="space-y-2">
                <img
                  src={capturedImage || "/placeholder.svg"}
                  alt="Captured"
                  className="w-full h-48 object-cover rounded-lg border"
                />
                <Button type="button" variant="outline" onClick={() => setCapturedImage(null)} className="w-full">
                  Retake Photo
                </Button>
              </div>
            )}
          </div>

          {message && (
            <div
              className={`p-3 rounded-lg text-sm ${
                message.type === "success"
                  ? "bg-green-100 text-green-800 border border-green-200"
                  : "bg-red-100 text-red-800 border border-red-200"
              }`}
            >
              {message.text}
            </div>
          )}

          <Button type="submit" disabled={isSubmitting} className="w-full">
            <Upload className="h-4 w-4 mr-2" />
            {isSubmitting ? "Registering..." : "Register"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
